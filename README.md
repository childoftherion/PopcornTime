<h1 align="center">
  <br>
  <a href="https://github.com/childoftherion/PopcornTime"><img src="https://avatars2.githubusercontent.com/u/7267937?s=200" alt="Popcorn Time" width="200"></a>
  <br>
  Popcorn Time
  <br>
  <br>
</h1>

<h4 align="center">A multi-platform, free software BitTorrent client that includes an integrated media player.</h4>

<div align="center">

> **⚠️ This is a maintained fork of Popcorn Time**  
> The original Popcorn Time project is no longer maintained, and the official website ([popcorn-time.site](https://popcorn-time.site)) is offline. This fork continues development and maintenance to keep Popcorn Time alive and functional.

</div>

<div align="center">

⚠️ **Important Note for IPTV Users**: The integrated PopcornTime player does not yet support Live IPTV streams. For Live TV streaming, you must use **VLC Media Player** as an external player. Please ensure VLC is installed on your system before attempting to play IPTV channels.

</div>

<p align="center">
  <a href="https://github.com/childoftherion/PopcornTime/commit/development"><img src="https://img.shields.io/github/last-commit/childoftherion/PopcornTime?label=latest%20commit"></a>
  <a href="https://github.com/childoftherion/PopcornTime/actions"><img src="https://img.shields.io/github/actions/workflow/status/childoftherion/PopcornTime/build.yml?branch=development&label=build%20status"></a><br>
  <a href="https://github.com/childoftherion"><img src="https://img.shields.io/website?down_color=red&down_message=offline&label=github&up_color=brightgreen&up_message=online&url=https%3A%2F%2Fgithub.com%2Fchildoftherion"></a>
  <a href="https://www.reddit.com/r/PopCornTimeApp"><img src="https://img.shields.io/website?down_color=red&down_message=offline&label=reddit&up_color=brightgreen&up_message=online&url=https%3A%2F%2Fwww.reddit.com%2Fr%2Fpopcorntimeapp%2F"></a>
  <a href="https://github.com/childoftherion/PopcornTime/wiki/"><img src="https://img.shields.io/website?down_color=red&down_message=offline&label=wiki&up_color=brightgreen&up_message=online&url=https%3A%2F%2Fgithub.com%2Fchildoftherion%2FPopcornTime%2Fwiki%2F"></a>
  <a href="https://github.com/childoftherion/PopcornTime/wiki/FAQ"><img src="https://img.shields.io/website?down_color=red&down_message=offline&label=faq&up_color=brightgreen&up_message=online&url=https%3A%2F%2Fgithub.com%2Fchildoftherion%2FPopcornTime%2Fwiki%2FFAQ"></a>

<h4 align="center">🔨 This project requires building from source - see <a href="#getting-started">Getting Started</a> below</h4>

***

## About This Fork

This is a **maintained fork** of the original Popcorn Time project. The original project is no longer actively maintained, and the official website ([popcorn-time.site](https://popcorn-time.site)) has been offline. This fork continues development to:

- ✅ Keep Popcorn Time functional and up-to-date
- ✅ Fix bugs and security issues
- ✅ Add new features and improvements
- ✅ Maintain compatibility with modern systems
- ✅ Provide ongoing support for the community

**⚠️ Important: This project does not provide pre-built releases. Users must build from source code. See the [Getting Started](#getting-started) section below for build instructions.**

***

<a name="getting-started"></a>
## Getting Started

**⚠️ This project requires building from source. Pre-built binaries are not provided.**

You must build Popcorn Time from source code to use it. Follow the instructions below for your platform.

### Prerequisites

Before building, ensure you have the following installed:
- **Node.js** (v14 or higher recommended)
- **Yarn** package manager
- **Git**
- Platform-specific build tools (see below)

### Clone the Repository

```bash
git clone https://github.com/childoftherion/PopcornTime.git
cd PopcornTime
```

The [development](https://github.com/childoftherion/PopcornTime/tree/development) branch contains the latest changes.  
The [master](https://github.com/childoftherion/PopcornTime/tree/master) branch contains the stable codebase.

### Quickstart:

1. `yarn start`

If you encounter trouble with the above method, you can try:

1. `yarn config set yarn-offline-mirror ./node_modules/`
2. `yarn install --ignore-engines`
3. `yarn build`
4. `yarn start`

Optionally, you may simply run `./make_popcorn.sh` if you are on a linux or mac based operating system.

Full instructions & troubleshooting tips can be found in the [Contributing Guide](docs/Contributing.md#contributing-to-popcorn-time).

### Platform-Specific Build Requirements

#### Windows:
- Install [Node.js](https://nodejs.org/) and [Yarn](https://yarnpkg.com/)
- Install [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022) or Visual Studio with C++ build tools
- Run the build commands from PowerShell or Command Prompt

#### macOS:
- Install [Node.js](https://nodejs.org/) and [Yarn](https://yarnpkg.com/)
- Install [Xcode Command Line Tools](https://developer.apple.com/xcode/): `xcode-select --install`
- For Apple Silicon (M-series), ensure you're using the correct Node.js architecture

#### Linux (Debian/Ubuntu):
- Install Node.js and Yarn
- Install build dependencies:
  ```bash
  sudo apt update
  sudo apt install build-essential libnss3-dev libatk-bridge2.0-dev libdrm2 libxkbcommon-dev libgbm-dev libasound2-dev
  ```
- Some users may also need: `libatomic1 libgconf-2-4 libcanberra-gtk-module`

### Building Redistributable Packages/Installers:

1. `yarn config set yarn-offline-mirror ./node_modules/`
2. `yarn install --ignore-engines`
3. `yarn dist --platforms=<platform>`

`<platform>` can be one or more of the folowing values (separated by a comma `,`):
* `win64`, `win32`, `linux64`, `linux32`, `osx64`, `all`

Redistributable packages are saved into `build/` subfolder.


## Important Notes

### IPTV/Live TV Streaming

**The integrated PopcornTime player does not yet support Live IPTV streams.**

For Live TV streaming functionality:
- **You must use VLC Media Player** as an external player
- Ensure VLC is installed on your system before attempting to play IPTV channels
- IPTV streams will automatically route to VLC when available
- If VLC is not detected, you will receive a notification prompting you to install it

The integrated player works perfectly for:
- ✅ Torrent-based movies and TV shows
- ✅ YouTube videos
- ✅ Downloaded media files

For Live IPTV streams, VLC provides the best compatibility and playback experience.


## Getting Involved

Want to report a bug, request a feature, contribute to or translate Popcorn Time?  
Check out our in-depth guide to [Contributing to Popcorn Time](docs/Contributing.md#contributing-to-popcorn-time). We need all the help we can get!  
You can also join our [community](README.md#community) to keep up-to-date and meet other developers.


<a name="community"></a>
## Community

Keep track of Popcorn Time development and community activity.
  * Read and contribute to the official [Popcorn Time Wiki](https://github.com/childoftherion/PopcornTime/wiki/).
  * Join in discussions on [r/PopCornTimeApp](https://www.reddit.com/r/PopcornTimeApp).


## Screenshots
![Popcorn Time](https://cloud.githubusercontent.com/assets/8317250/10714437/b1e1dc8c-7b32-11e5-9c25-d9fbd5b2f3bd.png)


## Versioning

For transparency and insight into our development cycle, and for striving to maintain backward compatibility, Popcorn Time follows [Semantic Versioning](http://semver.org/) guidelines for version tracking in the codebase.

Version numbers follow the format:

`<major>.<minor>.<patch>-<build>`

Guidelines:

* A new *major* version indicates a large change where backward compatibility is broken.
* A new *minor* version indicates a normal change that maintains backward compatibility.
* A new *patch* version indicates a bugfix or small change which does not affect compatibility.
* A *build* suffix indicates development/pre-release builds.

**Note**: Since this project does not provide pre-built releases, version numbers are used for code organization and tracking development progress. Users build from the latest source code.


***

If you distribute a copy or make a fork of the project, you have to credit this project as the source.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU General Public License for more details.

You should have received a copy of the GNU General Public License along with this program.  If not, see http://www.gnu.org/licenses/.

***

Copyright © 2025 Popcorn Time Project (Maintained Fork) - Released under the [GPL v3 license](LICENSE.txt).

**Note**: This is a maintained fork. The original Popcorn Time project is no longer actively maintained.
