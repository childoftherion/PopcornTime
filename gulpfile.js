'use strict';

/********
 * setup *
 ********/
const defaultNwVersion = '0.86.0',
  availablePlatforms = ['linux32', 'linux64', 'win32', 'win64', 'osx64', 'osxarm64'],
  releasesDir = 'build',
  nwFlavor = 'sdk';

/***************
 * dependencies *
 ***************/
const gulp = require('gulp'),
  glp = require('gulp-load-plugins')(),
  del = require('del'),
  gulpRename = require('gulp-rename'),
  nwBuilder = require('nw-builder'),
  yargs = require('yargs'),
  nib = require('nib'),
  git = require('git-describe'),
  zip = require('gulp-zip'),
  fs = require('fs'),
  path = require('path'),
  exec = require('child_process').exec,
  spawn = require('child_process').spawn,
  pkJson = require('./package.json');

const { detectCurrentPlatform } = require('nw-builder/dist/index.cjs');
const os = require('os');

const nwVersion = yargs.argv.nwVersion || defaultNwVersion;

/***********
 *  custom  *
 ***********/
// returns an array of platforms that should be built
const parsePlatforms = () => {
  let detectedPlatform = detectCurrentPlatform(process);
  
  // Detect ARM architecture on macOS
  const isArmMac = process.platform === 'darwin' && (os.arch() === 'arm64' || process.arch === 'arm64');
  
  // Map detected platform names to available platform names
  const platformMap = {
    'osx32': isArmMac ? 'osxarm64' : 'osx64',  // macOS 32-bit detection should use 64-bit build
    'osx64': isArmMac ? 'osxarm64' : 'osx64',
    'osxarm64': 'osxarm64',
    'darwin': isArmMac ? 'osxarm64' : 'osx64',  // Alternative macOS detection name
    'darwin64': isArmMac ? 'osxarm64' : 'osx64',
    'darwin-arm64': 'osxarm64',
    'win32': 'win32',
    'win64': 'win64',
    'linux32': 'linux32',
    'linux64': 'linux64'
  };
  
  // Use mapped platform if detected platform needs mapping
  if (platformMap[detectedPlatform] && detectedPlatform !== platformMap[detectedPlatform]) {
    detectedPlatform = platformMap[detectedPlatform];
  }
  
  // Override for ARM Macs if detected platform is osx64
  if (isArmMac && detectedPlatform === 'osx64') {
    detectedPlatform = 'osxarm64';
  }
  
  const requestedPlatforms = (yargs.argv.platforms || detectedPlatform).split(','),
    validPlatforms = [];

  for (let i in requestedPlatforms) {
    // Apply platform mapping to requested platforms
    let platform = requestedPlatforms[i];
    if (platformMap[platform]) {
      platform = platformMap[platform];
    }
    
    if (availablePlatforms.indexOf(platform) !== -1) {
      validPlatforms.push(platform);
    }
  }

  // for osx and win, 32-bits works on 64, if needed
  if (
    availablePlatforms.indexOf('win64') === -1 &&
    requestedPlatforms.indexOf('win64') !== -1
  ) {
    validPlatforms.push('win32');
  }
  if (
    availablePlatforms.indexOf('osx64') === -1 &&
    requestedPlatforms.indexOf('osx64') !== -1
  ) {
    validPlatforms.push('osx32');
  }

  // remove duplicates
  validPlatforms.filter((item, pos) => {
    return validPlatforms.indexOf(item) === pos;
  });

  // Ensure at least one platform is selected
  if (validPlatforms.length === 0) {
    // Default to current platform, use osxarm64 for ARM Macs
    const isArmMac = process.platform === 'darwin' && (os.arch() === 'arm64' || process.arch === 'arm64');
    const defaultPlatform = process.platform === 'darwin' ? (isArmMac ? 'osxarm64' : 'osx64') : 
                           process.platform === 'win32' ? 'win64' : 
                           process.platform === 'linux' ? 'linux64' : 'osx64';
    validPlatforms.push(defaultPlatform);
  }

  return requestedPlatforms[0] === 'all' ? availablePlatforms : validPlatforms;
};

// returns an array of paths with the node_modules to include in builds
const parseReqDeps = () => {
  return new Promise((resolve, reject) => {
    exec(
      'yarn list --prod --json',
      {maxBuffer: 1024 * 500},
      (error, stdout, stderr) => {
        try {
          // yarn list --json outputs multiple JSON objects (one per line)
          // We need to parse each line and find the one with dependency tree data
          const lines = stdout.split('\n').filter(line => line.trim());
          let npmList = null;
          
          // Find the line with the dependency tree
          for (const line of lines) {
            try {
              const parsed = JSON.parse(line);
              // Look for the data structure with trees array
              if (parsed.data && parsed.data.trees) {
                npmList = parsed.data.trees;
                break;
              }
              // Also check if it's a direct tree structure
              if (parsed.trees) {
                npmList = parsed.trees;
                break;
              }
            } catch (e) {
              // Skip invalid JSON lines
              continue;
            }
          }
          
          // Fallback: if we can't parse yarn output, use package.json dependencies
          if (!npmList || !Array.isArray(npmList)) {
            console.warn('Could not parse yarn list output, using package.json dependencies');
            const pkgJson = require('./package.json');
            const deps = Object.keys(pkgJson.dependencies || {});
            npmList = deps.map(name => {
              // Remove version specifiers
              name = name.replace(/@[\d.]+$/, '');
              return './node_modules/' + name + '/**';
            });
          } else {
            // format for nw-builder
            npmList = npmList.map((obj) => {
              let name = obj.name;
              name = name.replace(/@[\d.]+$/, '');
              return './node_modules/' + name + '/**';
            });
          }

          // not know why it not add
          npmList.push('./node_modules/cheerio/**');

          // return
          resolve(npmList);
        } catch (parseError) {
          console.error('Error parsing dependencies:', parseError);
          // Fallback to package.json
          const pkgJson = require('./package.json');
          const deps = Object.keys(pkgJson.dependencies || {});
          const npmList = deps.map(name => {
            name = name.replace(/@[\d.]+$/, '');
            return './node_modules/' + name + '/**';
          });
          npmList.push('./node_modules/cheerio/**');
          resolve(npmList);
        }
        
        if (error || stderr) {
          console.log('yarn list warnings:', error || stderr);
        }
      }
    );
  });
};

const curVersion = () => {
    if (fs.existsSync('./git.json')) {
        const gitData = require('./git.json');
        return gitData.semver;
    } else {
        return pkJson.version;
    }
};

const nwSuffix = () => {
    if (nwVersion === defaultNwVersion) {
        return '';
    }
    return '-' + nwVersion;
};

const waitProcess = function(process) {
    return new Promise((resolve, reject) => {
        // display log only on failed build
        const logs = [];
        process.stdout.on('data', (buf) => {
            logs.push(buf.toString());
        });
        process.stderr.on('data', (buf) => {
            logs.push(buf.toString());
        });

        process.on('close', (exitCode) => {
            if (!exitCode) {
                resolve();
            } else {
                if (logs.length) {
                    console.log(logs.join('\n'));
                }
                reject();
            }
        });

        process.on('error', (error) => {
            console.log(error);
            reject();
        });
    });
};

// console.log for thenable promises
const log = () => {
  console.log.apply(console, arguments);
};

// del wrapper for `clean` tasks
const deleteAndLog = (path, what) => () =>
  del(path).then((paths) => {
    paths.length
      ? console.log('Deleted', what, ':\n', paths.join('\n'))
      : console.log('Nothing to delete');
  });

const renameFile = (dir, src, dest) => {
    return new Promise((resolve, reject) => {
        return gulp
            .src(path.join(dir, src))
            .pipe(gulpRename(dest))
            .pipe(gulp.dest(dir))
            .on('end', () => resolve());
    }).then(() => del(path.join(dir, src)));
};

// clean for dist
gulp.task('cleanForDist', (done) => {
  del([path.join(releasesDir, pkJson.name)]).then((paths) => {
    paths.length
      ? console.log('Deleted: \n', paths.join('\n'))
      : console.log('Nothing to delete');
    done();
  });
});

// nw-builder configuration
// Using official NW.js source: https://dl.nwjs.io/ (default when URLs not specified)
// Official manifest: https://nwjs.io/versions.json (default)

// Extend Platforms to support osxarm64 (nw-builder 3.7.4 doesn't support it natively)
const { Platforms } = require('nw-builder/dist/index.cjs');
if (!Platforms.osxarm64) {
  // Add osxarm64 platform based on osx64 configuration
  Platforms.osxarm64 = {
    needsZip: false,
    getRunnable: function(version) {
      const semverLib = require('semver');
      return semverLib.satisfies(version, '>=0.12.0 || ~0.12.0-alpha') 
        ? 'nwjs.app/Contents/MacOS/nwjs' 
        : 'node-webkit.app/Contents/MacOS/node-webkit';
    },
    files: {
      '<0.12.0-alpha': ['node-webkit.app'],
      '>=0.12.0 || ~0.12.0-alpha': ['nwjs.app']
    },
    versionNameTemplate: 'v${ version }/${ name }-v${ version }-osx-arm64.zip'
  };
}

// Patch nw-builder to map osxarm64 to osx-arm64 in version manifest
// NW.js uses 'osx-arm64' in their manifest, but we use 'osxarm64' as platform name
// We need to patch both resolveLatestVersion and checkVersion methods
const semver = require('semver');
const originalResolveLatestVersion = nwBuilder.prototype.resolveLatestVersion;
const originalCheckVersion = nwBuilder.prototype.checkVersion;

function mapOsxArm64Platform(version, flavor) {
  if (version && version.platforms) {
    const osxarm64Keys = [`osxarm64-${flavor}`, `osxarm64-${flavor === 'normal' ? 'sdk' : 'normal'}`];
    const osxArm64Keys = [`osx-arm64-${flavor}`, `osx-arm64-${flavor === 'normal' ? 'sdk' : 'normal'}`];
    
    osxarm64Keys.forEach((key, index) => {
      const sourceKey = osxArm64Keys[index];
      if (!version.platforms[key] && version.platforms[sourceKey]) {
        // Copy the URL from osx-arm64-* to osxarm64-*
        version.platforms[key] = version.platforms[sourceKey];
        console.log(`[ARM64 Mapping] Mapped ${sourceKey} -> ${key}: ${version.platforms[key]}`);
      }
    });
  }
  return version;
}

if (originalResolveLatestVersion) {
  nwBuilder.prototype.resolveLatestVersion = function() {
    const self = this;
    return originalResolveLatestVersion.call(this).then((version) => {
      return mapOsxArm64Platform(version, self.options.flavor || 'normal');
    });
  };
}

if (originalCheckVersion) {
  nwBuilder.prototype.checkVersion = function() {
    const self = this;
    const result = originalCheckVersion.call(this);
    // checkVersion stores version in self._version and returns a promise
    // We need to intercept after _version is set to apply the mapping
    if (result && typeof result.then === 'function') {
      return result.then(() => {
        // After checkVersion sets self._version, apply the mapping
        if (self._version && self._version.platforms) {
          const flavor = self._version.flavor || self.options.flavor || 'normal';
          self._version = mapOsxArm64Platform(self._version, flavor);
        }
      });
    }
    return result;
  };
}

// Also patch platformFilesForVersion to handle osxarm64 -> osx-arm64 mapping
const originalPlatformFilesForVersion = nwBuilder.prototype.platformFilesForVersion;
if (originalPlatformFilesForVersion) {
  nwBuilder.prototype.platformFilesForVersion = function() {
    const self = this;
    // Ensure platform mapping is applied before checking
    if (self._version && self._version.platforms) {
      const flavor = self._version.flavor || self.options.flavor || 'normal';
      self._version = mapOsxArm64Platform(self._version, flavor);
    }
    return originalPlatformFilesForVersion.call(this);
  };
}

// Patch downloadNwjs to ensure platform mapping is applied before downloading
const originalDownloadNwjs = nwBuilder.prototype.downloadNwjs;
if (originalDownloadNwjs) {
  nwBuilder.prototype.downloadNwjs = function() {
    const self = this;
    // Ensure platform mapping is applied before downloading
    if (self._version && self._version.platforms) {
      const flavor = self._version.flavor || self.options.flavor || 'normal';
      self._version = mapOsxArm64Platform(self._version, flavor);
    }
    return originalDownloadNwjs.call(this);
  };
}

// Simple fix: patch the platforms object after version creation to correct URLs
// This is simpler than trying to patch the Version constructor
function mapOsxArm64Platform(version, flavor) {
  if (version && version.platforms) {
    const osxarm64Keys = [`osxarm64-${flavor}`, `osxarm64-${flavor === 'normal' ? 'sdk' : 'normal'}`];
    const osxArm64Keys = [`osx-arm64-${flavor}`, `osx-arm64-${flavor === 'normal' ? 'sdk' : 'normal'}`];

    osxarm64Keys.forEach((key, index) => {
      const sourceKey = osxArm64Keys[index];
      if (!version.platforms[key] && version.platforms[sourceKey]) {
        // Copy the URL from osx-arm64-* to osxarm64-*
        let url = version.platforms[sourceKey];
        // Fix URLs that have been mangled by fixPlatformName
        url = url.replace('osx-arm-x64', 'osx-arm64');
        // Fix the domain redirect issue - nwjs.io redirects to node-webkit.org
        url = url.replace('https://dl.nwjs.io/', 'https://dl.node-webkit.org/');
        version.platforms[key] = url;
        console.log(`[ARM64 Mapping] Mapped ${sourceKey} -> ${key}: ${url}`);
      }
    });
  }
  return version;
}

const nw = new nwBuilder({
  files: [],
  buildDir: releasesDir,
  zip: false,
  macIcns: './src/app/images/butter.icns',
  version: nwVersion,
  flavor: nwFlavor,
  // Removed custom URLs - nw-builder defaults to official source:
  // downloadUrl: 'https://dl.nwjs.io/' (default)
  // manifestUrl: 'https://nwjs.io/versions.json' (default)
  platforms: parsePlatforms()
}).on('log', console.log);

/*************
 * gulp tasks *
 *************/
// start app in development
// default is help, because we can!
gulp.task('default', (done) => {
  console.log(
    [
      '\nBasic usage:',
      ' gulp run\tStart the application in dev mode',
      ' gulp build\tBuild the application',
      ' gulp dist\tCreate a redistribuable package',
      '\nAvailable options:',
      ' --platforms=<platform>',
      '\tArguments: ' + availablePlatforms + ',all',
      '\tExample 1:   `gulp dist --platforms=all`',
      '\tExample 2:   `gulp dist --platforms=win64,linux64`',
      '\nUse `gulp --tasks` to show the task dependency tree of gulpfile.js\n'
    ].join('\n')
  );
  done();
});
gulp.task('run', () => {
  return new Promise((resolve, reject) => {
    let platform = parsePlatforms()[0];
    const projectRoot = process.cwd();
    
    // Check if built app exists first
    let builtAppPath;
    switch (platform.slice(0, 3)) {
      case 'osx':
        builtAppPath = path.join(projectRoot, releasesDir, pkJson.name, platform, pkJson.name + '.app');
        break;
      case 'lin':
        builtAppPath = path.join(projectRoot, releasesDir, pkJson.name, platform, pkJson.name);
        break;
      case 'win':
        builtAppPath = path.join(projectRoot, releasesDir, pkJson.name, platform, pkJson.name + '.exe');
        break;
      default:
        reject(new Error('Unsupported %s platform', platform));
    }

    // If built app exists, launch it
    if (fs.existsSync(builtAppPath)) {
      console.log('Launching built app from: %s', builtAppPath);
      
      let launchCommand, launchArgs;
      switch (platform.slice(0, 3)) {
        case 'osx':
          // Use 'open' command to launch .app bundle on macOS
          launchCommand = 'open';
          launchArgs = [builtAppPath];
          break;
        case 'lin':
          launchCommand = builtAppPath;
          launchArgs = [];
          break;
        case 'win':
          launchCommand = builtAppPath;
          launchArgs = [];
          break;
        default:
          reject(new Error('Unsupported %s platform', platform));
      }

      const child = spawn(launchCommand, launchArgs, {
        cwd: projectRoot,
        stdio: 'inherit',
        detached: true
      });

      // For macOS 'open' command, it returns immediately
      if (platform.slice(0, 3) === 'osx') {
        child.unref(); // Allow parent process to exit
        console.log('Built app launched successfully');
        resolve();
      } else {
        child.on('close', (exitCode) => {
          console.log('%s exited with code %d', pkJson.name, exitCode);
          resolve();
        });

        child.on('error', (error) => {
          console.error('Failed to launch built app:', error);
          reject(error);
        });
      }
    } else {
      // Fall back to development mode with nwjs from cache
      console.log('Built app not found, running in development mode');
      console.log('To build the app first, run: gulp build');
      
      let bin = path.join(projectRoot, 'cache', nwVersion + '-' + nwFlavor, platform);

      // path to nw binary
      switch (platform.slice(0, 3)) {
        case 'osx':
          bin = path.join(bin, 'nwjs.app', 'Contents', 'MacOS', 'nwjs');
          break;
        case 'lin':
          bin = path.join(bin, 'nw');
          break;
        case 'win':
          bin = path.join(bin, 'nw.exe');
          break;
        default:
          reject(new Error('Unsupported %s platform', platform));
      }

      console.log('Running %s from cache', platform);
      console.log('Binary path: %s', bin);

      // spawn cached binary with package.json, toggle dev flag
      const child = spawn(bin, [projectRoot, '--development'], {
        cwd: projectRoot,
        stdio: 'inherit'
      });

      child.on('close', (exitCode) => {
        console.log('%s exited with code %d', pkJson.name, exitCode);
        resolve();
      });

      child.on('error', (error) => {
        // nw binary most probably missing
        if (error.code === 'ENOENT') {
          console.log(
            '%s is not available in cache. Try running `gulp build` beforehand',
            platform
          );
        }
        reject(error);
      });
    }
  });
});

// check entire sources for potential coding issues (tweak in .jshintrc)
gulp.task('jshint', () => {
  return gulp
    .src([
      'gulpfile.js',
      'src/app/lib/*.js',
      'src/app/lib/**/*.js',
      'src/app/vendor/videojshooks.js',
      'src/app/vendor/videojsplugins.js',
      'src/app/*.js'
    ])
    .pipe(glp.jshint('.jshintrc'))
    .pipe(glp.jshint.reporter('jshint-stylish'))
    .pipe(glp.jshint.reporter('fail'));
});
// zip compress all
gulp.task('compresszip', () => {
  return Promise.all(
    nw.options.platforms.map((platform) => {
      return new Promise((resolve, reject) => {
        console.log('Packaging zip for: %s', platform);
        var sources = path.join('build', pkJson.name, platform);
        if (platform.match(/^osx/) !== null) {
          sources = path.join('build', pkJson.name, platform, '/**.app');
        }
        return gulp
          .src(sources + '/**')
          .pipe(
            zip(pkJson.name + '-' + curVersion() + '-' + platform + nwSuffix() + '.zip')
          )
          .pipe(gulp.dest(releasesDir))
          .on('end', () => {
            console.log(
              '%s zip packaged in %s',
              platform,
              path.join(process.cwd(), releasesDir)
            );
            resolve();
          });
      });
    })
  ).catch(log);
});

// beautify entire code (tweak in .jsbeautifyrc)
gulp.task('jsbeautifier', () => {
  return gulp
    .src(
      [
        'src/app/lib/*.js',
        'src/app/lib/**/*.js',
        'src/app/*.js',
        'src/app/vendor/videojshooks.js',
        'src/app/vendor/videojsplugins.js',
        '*.js',
        '*.json'
      ],
      {
        base: './'
      }
    )
    .pipe(
      glp.jsbeautifier({
        config: '.jsbeautifyrc'
      })
    )
    .pipe(glp.jsbeautifier.reporter())
    .pipe(gulp.dest('./'));
});

// clean build files (nwjs)
gulp.task(
  'clean:build',
  deleteAndLog([path.join(releasesDir, pkJson.name)], 'build files')
);

// clean dist files (dist)
gulp.task(
  'clean:dist',
  deleteAndLog([path.join(releasesDir, '*.*')], 'distribuables')
);

// clean compiled css
gulp.task('clean:css', deleteAndLog(['src/app/themes'], 'css files'));

//TODO:
//setexecutable?
//bower_clean

//TODO: test and tweak
/*gulp.task('codesign', () => {
    exec('sh dist/mac/codesign.sh || echo "Codesign failed, likely caused by not being run on mac, continuing"', (error, stdout, stderr) => {
        console.log(stdout);
    });
});
*/
gulp.task('mac-pkg', () => {
  return Promise.all(
    nw.options.platforms.map((platform) => {
      if (detectCurrentPlatform(process).indexOf('osx') === -1) {
        console.log('Packaging deb is only possible on osx');
        return null;
      }

      return new Promise((resolve, reject) => {
        console.log('Packaging for: %s', platform);

        const child = spawn('bash', ['dist/mac/pkg-maker.sh']);

        waitProcess(child).then(() => {
            console.log('%s pkg packaged in', platform, path.join(process.cwd(), releasesDir));
            return renameFile(
                path.join(process.cwd(), releasesDir),
                pkJson.name + '-' + pkJson.version + '.pkg',
                pkJson.name + '-' + curVersion() + '-' + platform + nwSuffix() + '.pkg'
            ).then(() => resolve());
        }).catch(() => {
            console.log('%s failed to package pkg', platform);
            reject();
        });
      });
    })
  ).catch(log);
});

// download and compile nwjs
gulp.task('nwjs', () => {
  return parseReqDeps()
    .then((requiredDeps) => {
      // required files
      nw.options.files = [
        './src/**',
        '!./src/app/styl/**',
        './package.json',
        './README.md',
        './CHANGELOG.md',
        './LICENSE.txt',
        './git.json'
      ];
      // add node_modules
      nw.options.files = nw.options.files.concat(requiredDeps);
      // remove junk files
      nw.options.files = nw.options.files.concat([
        '!./node_modules/**/*.bin',
        '!./node_modules/**/*.c',
        '!./node_modules/**/*.h',
        '!./node_modules/**/Makefile',
        '!./node_modules/**/*.h',
        '!./**/test*/**',
        '!./**/doc*/**',
        '!./**/example*/**',
        '!./**/demo*/**',
        '!./*/bin/**',
        '!./**/.*/**'
      ]);

      return nw.build();
    })
    .then(() => {
      return Promise.all(
        nw.options.platforms.map((platform) => {
            if (platform.indexOf('linux') === -1) {
                return null;
            }
            const child = spawn('bash', [
                'dist/linux/copy-libatomic.sh',
                releasesDir,
                pkJson.name,
                platform
            ]);
            return waitProcess(child);
        })
      );
    })
    .catch(function(error) {
      console.error(error);
    });
});

// create git.json (used in 'About')
gulp.task('injectgit', () => {
  return git.gitDescribe()
    .then(
      (gitInfo) =>
        new Promise((resolve, reject) => {
          fs.writeFile(
            'git.json',
            JSON.stringify({
              commit: gitInfo.hash.substr(1),
              semver: gitInfo.semverString.includes(pkJson.version) ? gitInfo.semverString : gitInfo.semverString + '-' + pkJson.version.split('-').slice(1).join('-'),
            }),
            (error) => {
              return error ? reject(error) : resolve(gitInfo);
            }
          );
        })
    )
    .then((gitInfo) => {
      console.log('Hash:', gitInfo.hash.substr(1));
      console.log('Raw:', gitInfo.raw);
    })
    .catch((error) => {
      console.log(error);
      console.log('Injectgit task failed');
    });
});

// compile styl files
gulp.task('css', () => {
  const sources = 'src/app/styl/*.styl',
    dest = 'src/app/themes/';

  return gulp
    .src(sources)
    .pipe(
      glp.stylus({
        use: nib()
      })
    )
    .pipe(gulp.dest(dest))
    .on('end', () => {
      console.log(
        'Stylus files compiled in %s',
        path.join(process.cwd(), dest)
      );
    });
});

// compile nsis installer
gulp.task('nsis', () => {
  return Promise.all(
    nw.options.platforms.map((platform) => {
      // nsis is for win only
      if (platform.match(/osx|linux/) !== null) {
        console.log('No `nsis` task for', platform);
        return null;
      }

      return new Promise((resolve, reject) => {
        console.log('Packaging nsis for: %s', platform);

        const child = platform === 'win32' ? spawn('makensis.exe', ['./dist/windows/installer_makensis32.nsi', '-DOUTDIR=' + path.join(process.cwd(), releasesDir)]) : spawn('makensis', ['./dist/windows/installer_makensis64.nsi', '-DOUTDIR=' + path.join(process.cwd(), releasesDir)]);

        waitProcess(child).then(() => {
          console.log('%s nsis packaged in', platform, path.join(process.cwd(), releasesDir));
          if (pkJson.version === curVersion() && !nwSuffix()) {
            resolve();
            return;
          }
          return renameFile(
            path.join(process.cwd(), releasesDir),
            pkJson.name + '-' + pkJson.version + '-' + platform + '-Setup.exe',
            pkJson.name + '-' + curVersion() + '-' + platform + nwSuffix() + '-Setup.exe'
          ).then(() => resolve());
        }).catch(() => {
          console.log('%s failed to package nsis', platform);
          reject();
        });
      });
    })
  ).catch(log);
});

// compile debian packages
// TODO: https://www.npmjs.com/package/nobin-debian-installer
gulp.task('deb', () => {
  return Promise.all(
    nw.options.platforms.map((platform) => {
      // deb is for linux only
      if (platform.match(/osx|win/) !== null) {
        console.log('No `deb` task for:', platform);
        return null;
      }
      if (detectCurrentPlatform(process).indexOf('linux') === -1) {
        console.log('Packaging deb is only possible on linux');
        return null;
      }

      return new Promise((resolve, reject) => {
        console.log('Packaging deb for: %s', platform);

        const child = spawn('bash', [
          'dist/linux/deb-maker.sh',
          nwVersion,
          platform,
          pkJson.name,
          curVersion(),
          releasesDir
        ]);

        waitProcess(child).then(() => {
            console.log('%s deb packaged in', platform, path.join(process.cwd(), releasesDir));
            if (!nwSuffix()) {
                resolve();
                return;
            }
            const suffix = platform === 'linux64' ? 'amd64' : 'i386';
            return renameFile(
                path.join(process.cwd(), releasesDir),
                pkJson.name + '-' + curVersion() + '-' + suffix + '.deb',
                pkJson.name + '-' + curVersion() + '-' + suffix + nwSuffix() + '.deb'
            ).then(() => resolve());
        }).catch(() => {
            console.log('%s failed to package deb', platform);
            reject();
        });
      });
    })
  ).catch(log);
});

// prevent commiting if conditions aren't met and force beautify (bypass with `git commit -n`)
gulp.task(
  'pre-commit',
  gulp.series('jshint', function(done) {
    // default task code here
    done();
  })
);

// build app from sources
gulp.task(
  'build',
  gulp.series('injectgit', 'css', 'nwjs', function(done) {
    // default task code here
    done();
  })
);

// create redistribuable packages
gulp.task(
  'dist',
  gulp.series(
    'build',
    'compresszip',
    'deb',
   // 'mac-pkg',
    'nsis',
    'cleanForDist',
    function(done) {
      // default task code here
      done();
    }
  )
);

// clean gulp-created files
gulp.task(
  'clean',
  gulp.series('clean:dist', 'clean:build', 'clean:css', function(done) {
    // default task code here
    done();
  })
);
// travis tests
gulp.task(
  'test',
  gulp.series('jshint', 'injectgit', 'css', function(done) {
    // default task code here
    done();
  })
);
