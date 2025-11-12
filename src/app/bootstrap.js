(function(App) {
  'use strict';
  App.start();

  /* load all the things ! */
  var fs = require('fs');

  function loadLocalProviders() {
    var providerPath = './src/app/lib/providers/';

    var files = fs.readdirSync(providerPath);

    var head = document.getElementsByTagName('head')[0];
    return files
      .map(function(file) {
        if (!file.match(/\.js$/) || file.match(/generic.js$/)) {
          return null;
        }

        return new Promise((resolve, reject) => {
          var script = document.createElement('script');

          script.type = 'text/javascript';
          script.src = 'lib/providers/' + file;

          script.onload = function() {
            script.onload = null;
            win.info('Loaded local provider:', file);
            resolve(file);
          };

          head.appendChild(script);
        });
      })
      .filter(function(q) {
        return q;
      });
  }

  function loadFromNPM(name, fn) {
    win.info('Requiring module:', name);
    const P = require(name);
    win.info('Module loaded:', name, 'type:', typeof P);
    return Promise.resolve(fn(P));
  }

  function loadProvidersJSON(fn) {
    return pkJson.providers.map(function(providerPath) {
      win.info('Loading provider:', providerPath);
      try {
        var result = loadFromNPM(`./${providerPath}`, fn);
        win.info('Successfully loaded provider:', providerPath, 'result:', result);
        return result;
      } catch (error) {
        win.error('Failed to load provider:', providerPath, 'error:', error.message, error.stack);
        return null;
      }
    }).filter(function(result) { return result !== null; });
  }

  function loadFromPackageJSON(regex, fn) {
    var packages = Object.keys(pkJson.dependencies).filter(function(p) {
      return p.match(regex);
    });

    return packages.map(function(name) {
      win.info('Loaded npm', regex, name);
      return loadFromNPM(name, fn);
    });
  }

  function loadNpmProviders() {
    return loadProvidersJSON(App.Providers.install);
  }

  function loadLegacyNpmProviders() {
    return loadFromPackageJSON(/butter-provider-/, App.Providers.install);
  }

  function loadNpmSettings() {
    return Promise.all(
      loadFromPackageJSON(/butter-settings-/, function(settings) {
        // Preserve existing providers (especially iptv) when merging settings
        var existingProviders = Settings.providers;
        var iptvProvider = existingProviders && existingProviders.iptv;
        win.info('Before settings merge, existing providers:', existingProviders);
        win.info('IPTV provider to preserve:', iptvProvider);
        
        Settings = _.extend(Settings, settings);
        
        // Always merge providers to preserve iptv
        if (settings.providers && existingProviders) {
          Settings.providers = _.extend({}, existingProviders, settings.providers);
          win.info('Merged providers:', Settings.providers);
        } else if (existingProviders) {
          Settings.providers = existingProviders;
          win.info('Preserved existing providers:', Settings.providers);
        }
        
        // Ensure iptv is always present if it was there before
        if (iptvProvider && !Settings.providers.iptv) {
          Settings.providers.iptv = iptvProvider;
          win.info('Restored iptv provider:', Settings.providers.iptv);
        }
        
        win.info('Final Settings.providers after merge:', Settings.providers);
      })
    );
  }

  function loadProviders() {
    return Promise.all(
      loadLocalProviders()
    );
  }

  function loadProvidersDelayed() {
    return Promise.all(
      loadNpmProviders().concat(loadLegacyNpmProviders())
    );
  }

  App.bootstrapPromise = loadNpmSettings()
    .then(loadProviders)
    .then(loadProvidersDelayed)
    .then(function(values) {
      win.info('About to process Settings.providers keys:', _.keys(Settings.providers));
      win.info('Settings.providers.iptv exists:', !!Settings.providers.iptv);
      if (Settings.providers.iptv) {
        win.info('Settings.providers.iptv:', Settings.providers.iptv);
      }
      return _.filter(
        _.keys(Settings.providers).map(function(type) {
          win.info('Bootstrap processing provider type:', type);
          // Skip string providers (subtitle, metadata, torrentCache)
          if (typeof Settings.providers[type] === 'string') {
            win.info('Skipping string provider in bootstrap:', type);
            return { provider: null, type: type };
          }
          var provider = App.Config.getProviderForType(type);
          win.info('Got provider for type', type, ':', provider);
          return {
            provider: provider,
            type: type
          };
        }),
        function(p) {
          win.info('Filtering provider:', p.type, 'has provider:', !!p.provider, 'provider type:', typeof p.provider);
          // Allow providers that are arrays (even if empty) or objects
          if (Array.isArray(p.provider)) {
            win.info('Provider is array, length:', p.provider.length, 'first element:', p.provider[0]);
            return p.provider.length > 0 && p.provider[0] !== null && p.provider[0] !== undefined;
          }
          return p.provider;
        }
      );
    })
    .then(function(providers) {
      win.info('Bootstrap providers after filtering:', providers);
      win.info('Settings.providers at bootstrap time:', Settings.providers);
      App.TabTypes = {};

      _.each(providers, function(provider) {
        var p = Settings.providers[provider.type];
        if (!p.name) {
          win.info('Skipping provider', provider.type, 'because no name');
          return;
        }

        App.TabTypes[provider.type] = p.name;
        win.info('Added tab type:', provider.type, '=', p.name);
      });

      win.info('Final App.TabTypes:', App.TabTypes);
      return providers;
    });
})(window.App);
