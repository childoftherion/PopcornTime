/**
 * Codec Detection and Capability Utility
 * 
 * Provides comprehensive codec detection and capability checking
 * for PopcornTime's video player to ensure proper codec support.
 */

(function (App) {
    'use strict';

    var CodecSupport = {
        // Cache for codec support checks
        _cache: {},
        
        // Codec support matrix based on NW.js 0.86.0 (Chromium ~120)
        _codecSupport: {
            // Video codecs
            video: {
                // AVC1 (H.264/MPEG-4 AVC) - Comprehensive support
                // The generic 'avc1' entry provides fallback support for ANY AVC1 variant
                // This ensures all H.264 profiles (Baseline, Main, High, Extended, etc.)
                // and all levels (1.0 through 6.2) are supported
                'avc1': true,  // Generic AVC1 (fallback for any AVC1 variant - COMPREHENSIVE MPEG-4 AVC SUPPORT)
                'h264': true,  // Alternative naming for H.264
                'h.264': true, // Alternative naming for H.264
                'avc1.42E01E': true,  // H.264 Baseline Profile Level 3.0
                'avc1.4D001E': true,  // H.264 Main Profile Level 3.0
                'avc1.64001E': true,  // H.264 High Profile Level 3.0
                'avc1.64001F': true,  // H.264 High Profile Level 3.1 (lowercase variant)
                'avc1.64001f': true,  // H.264 High Profile Level 3.1 (lowercase)
                'avc1.640020': true,  // H.264 High Profile Level 4.0 (alternative encoding)
                'avc1.640028': true,  // H.264 High Profile Level 4.0
                'avc1.640029': true,  // H.264 High Profile Level 4.1
                'avc1.64002A': true,  // H.264 High Profile Level 4.2
                'avc1.640032': true,  // H.264 High Profile Level 5.0
                'avc1.640033': true,  // H.264 High Profile Level 5.1
                'avc1.640034': true,  // H.264 High Profile Level 5.2
                'avc1.42C01E': true,  // H.264 Baseline Profile Level 3.0 (alternative)
                'avc1.4D401E': true,  // H.264 Main Profile Level 3.0 (alternative)
                'avc1.4D401F': true,  // H.264 Main Profile Level 3.1
                'avc1.4D4028': true,  // H.264 Main Profile Level 4.0
                'avc1.4D4029': true,  // H.264 Main Profile Level 4.1
                'avc1.4D402A': true,  // H.264 Main Profile Level 4.2
                // HEVC/H.265
                'hev1.1.6.L93.B0': false,  // HEVC Main Profile (limited support)
                'hev1.2.4.L93.B0': false,  // HEVC Main 10 Profile (limited support)
                // VP8/VP9
                'vp8': true,
                'vp9': true,
                'vp09.00.10.08': true,  // VP9 Profile 0
                'vp09.00.20.08': true,  // VP9 Profile 2
                // AV1 - Enabled for Chromium 120+ (NW.js 0.86.0)
                'av01': true,  // Generic AV1 (fallback for any AV1 variant)
                'av01.0.04M.08': true,  // AV1 Main Profile Level 4.0 (8-bit)
                'av01.0.05M.08': true,  // AV1 Main Profile Level 5.0 (8-bit)
                'av01.0.08M.08': true,  // AV1 Main Profile Level 8.0 (8-bit)
                'av01.0.04M.10': true,  // AV1 Main Profile Level 4.0 (10-bit)
                'av01.0.05M.10': true,  // AV1 Main Profile Level 5.0 (10-bit)
                'av01.0.08M.10': true,  // AV1 Main Profile Level 8.0 (10-bit)
                'av01.0.12M.08': true,  // AV1 High Profile Level 4.0 (8-bit)
                'av01.0.13M.08': true,  // AV1 High Profile Level 5.0 (8-bit)
                'av01.0.12M.10': true,  // AV1 High Profile Level 4.0 (10-bit)
                'av01.0.13M.10': true   // AV1 High Profile Level 5.0 (10-bit)
            },
            // Audio codecs
            audio: {
                'mp4a.40.2': true,   // AAC-LC
                'mp4a.40.5': true,   // AAC-HE (SBR)
                'mp4a.40.29': true,  // AAC-HEv2 (SBR+PS)
                'mp4a.67': true,     // MPEG-4 AAC-LC
                'mp3': true,
                'opus': true,
                'vorbis': true,
                'flac': true,
                'pcm': true
            }
        },

        /**
         * Check if a specific codec is supported
         * @param {string} codec - Codec string (e.g., 'avc1.42E01E', 'mp4a.40.2')
         * @param {string} type - 'video' or 'audio'
         * @returns {boolean|string} - 'probably', 'maybe', or '' (not supported)
         */
        canPlayCodec: function(codec, type) {
            if (!codec || !type) {
                return false;
            }

            var cacheKey = type + ':' + codec;
            if (this._cache[cacheKey] !== undefined) {
                return this._cache[cacheKey];
            }

            // Normalize codec string
            codec = codec.toLowerCase().trim();

            // Check against known codec support matrix
            if (this._codecSupport[type] && this._codecSupport[type][codec] !== undefined) {
                var supported = this._codecSupport[type][codec];
                if (!supported) {
                    this._cache[cacheKey] = '';
                    return '';
                }
            }
            
            // Handle generic codec prefixes (e.g., "avc1" matches any "avc1.xxxxx")
            if (type === 'video') {
                // H.264/AVC1 - comprehensive support via generic fallback
                if (codec.startsWith('avc1.') && this._codecSupport.video['avc1'] === true) {
                    // AVC1 is supported, check browser capability
                    // The generic 'avc1' entry ensures any AVC1 variant is supported
                } else if (codec.startsWith('av01.') && this._codecSupport.video['av01'] === true) {
                    // AV1 is supported, check browser capability
                } else if (codec === 'h264' || codec === 'h.264') {
                    // Alternative H.264 naming - treat as AVC1
                    codec = 'avc1';
                }
            }

            // Use browser API to check codec support
            var video = document.createElement('video');
            var audio = document.createElement('audio');
            var element = type === 'video' ? video : audio;

            // Build MIME type string
            var mimeType = '';
            if (type === 'video') {
                // Try common containers - prioritize MP4 for AVC1/AV1, WebM for VP8/VP9
                var containers = [];
                
                // Determine best container based on codec
                // Comprehensive H.264/MPEG-4 AVC support - all variants use MP4 container
                if (codec.startsWith('avc1') || codec.startsWith('h264') || codec.startsWith('h.264') || 
                    codec === 'h264' || codec === 'h.264' || codec.startsWith('av01') || codec.startsWith('hev1')) {
                    // MP4 container for H.264/AVC, AV1, HEVC
                    containers = ['video/mp4', 'video/webm', 'video/ogg'];
                } else if (codec.startsWith('vp8') || codec.startsWith('vp9')) {
                    // WebM container for VP8/VP9
                    containers = ['video/webm', 'video/mp4', 'video/ogg'];
                } else {
                    // Default order
                    containers = ['video/mp4', 'video/webm', 'video/ogg'];
                }
                
                for (var i = 0; i < containers.length; i++) {
                    var testMime = containers[i] + '; codecs="' + codec + '"';
                    var result = element.canPlayType(testMime);
                    if (result === 'probably' || result === 'maybe') {
                        this._cache[cacheKey] = result;
                        return result;
                    }
                }
                
                // For MPEG-TS files, check video/mp2t container
                // Comprehensive H.264/MPEG-4 AVC support in TS container
                if (codec.startsWith('avc1') || codec.startsWith('h264') || codec.startsWith('h.264') || 
                    codec === 'h264' || codec === 'h.264' || codec.startsWith('mp4a')) {
                    var tsMime = 'video/mp2t; codecs="' + codec + '"';
                    var tsResult = element.canPlayType(tsMime);
                    if (tsResult === 'probably' || tsResult === 'maybe') {
                        this._cache[cacheKey] = tsResult;
                        return tsResult;
                    }
                }
            } else {
                // Audio codecs
                var audioContainers = ['audio/mp4', 'audio/webm', 'audio/ogg', 'audio/mpeg'];
                for (var j = 0; j < audioContainers.length; j++) {
                    var testAudioMime = audioContainers[j] + '; codecs="' + codec + '"';
                    var audioResult = element.canPlayType(testAudioMime);
                    if (audioResult === 'probably' || audioResult === 'maybe') {
                        this._cache[cacheKey] = audioResult;
                        return audioResult;
                    }
                }
            }

            this._cache[cacheKey] = '';
            return '';
        },

        /**
         * Check if MediaSource API is supported
         * @returns {boolean}
         */
        isMediaSourceSupported: function() {
            return typeof MediaSource !== 'undefined' && 
                   typeof MediaSource.isTypeSupported === 'function';
        },

        /**
         * Check if a specific codec is supported via MediaSource API
         * @param {string} codec - Codec string
         * @param {string} type - 'video' or 'audio'
         * @returns {boolean}
         */
        isMediaSourceCodecSupported: function(codec, type) {
            if (!this.isMediaSourceSupported()) {
                return false;
            }

            var cacheKey = 'mediasource:' + type + ':' + codec;
            if (this._cache[cacheKey] !== undefined) {
                return this._cache[cacheKey];
            }

            // Normalize codec string
            codec = codec.trim();
            
            // Build MIME type string for MediaSource
            // Try different containers based on codec type
            var containers = [];
            if (type === 'video') {
                // Comprehensive H.264/MPEG-4 AVC support
                if (codec.startsWith('avc1') || codec.startsWith('h264') || codec.startsWith('h.264') || 
                    codec === 'h264' || codec === 'h.264' || codec.startsWith('av01') || codec.startsWith('hev1')) {
                    containers = ['video/mp4', 'video/webm'];
                } else if (codec.startsWith('vp8') || codec.startsWith('vp9')) {
                    containers = ['video/webm', 'video/mp4'];
                } else {
                    containers = ['video/mp4', 'video/webm'];
                }
            } else {
                containers = ['audio/mp4', 'audio/webm'];
            }
            
            // Try each container
            for (var i = 0; i < containers.length; i++) {
                var mimeType = containers[i] + '; codecs="' + codec + '"';
                var supported = MediaSource.isTypeSupported(mimeType);
                if (supported) {
                    this._cache[cacheKey] = true;
                    return true;
                }
            }
            
            // For MPEG-TS, also check video/mp2t (though MediaSource typically doesn't support TS directly)
            // HLS.js transmuxes TS to MP4, so this is mainly for reference
            // Comprehensive H.264/MPEG-4 AVC support in MediaSource API
            if (type === 'video' && (codec.startsWith('avc1') || codec.startsWith('h264') || codec.startsWith('h.264') || 
                codec === 'h264' || codec === 'h.264' || codec.startsWith('mp4a'))) {
                var tsMime = 'video/mp2t; codecs="' + codec + '"';
                var tsSupported = MediaSource.isTypeSupported(tsMime);
                if (tsSupported) {
                    this._cache[cacheKey] = true;
                    return true;
                }
            }
            
            this._cache[cacheKey] = false;
            return false;
        },

        /**
         * Parse codec string from HLS manifest or M3U playlist
         * @param {string} codecString - Codec string from CODECS attribute
         * @returns {Object} - {video: string, audio: string}
         */
        parseCodecString: function(codecString) {
            if (!codecString) {
                return { video: null, audio: null };
            }

            var codecs = codecString.split(',');
            var result = { video: null, audio: null };

            for (var i = 0; i < codecs.length; i++) {
                var codec = codecs[i].trim();
                
                // Video codecs - Comprehensive H.264/MPEG-4 AVC support
                if (codec.startsWith('avc') || 
                    codec.startsWith('h264') ||
                    codec.startsWith('h.264') ||
                    codec === 'h264' ||
                    codec === 'h.264' ||
                    codec.startsWith('hev') || 
                    codec.startsWith('vp8') || 
                    codec.startsWith('vp9') ||
                    codec.startsWith('av01')) {
                    result.video = codec;
                }
                // Audio codecs
                else if (codec.startsWith('mp4a') || 
                         codec === 'mp3' || 
                         codec === 'opus' || 
                         codec === 'vorbis' ||
                         codec === 'flac' ||
                         codec === 'pcm') {
                    result.audio = codec;
                }
            }

            return result;
        },

        /**
         * Detect container format from URL or MIME type
         * @param {string} url - Stream URL
         * @param {string} mimeType - Optional MIME type
         * @returns {string} - Container format ('mp4', 'ts', 'hls', 'webm', 'ogg', 'unknown')
         */
        detectContainerFormat: function(url, mimeType) {
            if (!url) {
                return 'unknown';
            }
            
            var urlLower = url.toLowerCase();
            
            // Check MIME type first
            if (mimeType) {
                if (mimeType.indexOf('video/mp4') !== -1 || mimeType.indexOf('audio/mp4') !== -1) {
                    return 'mp4';
                }
                if (mimeType.indexOf('video/mp2t') !== -1 || mimeType.indexOf('video/mpeg') !== -1) {
                    return 'ts';
                }
                if (mimeType.indexOf('application/vnd.apple.mpegurl') !== -1 || 
                    mimeType.indexOf('application/x-mpegURL') !== -1) {
                    return 'hls';
                }
                if (mimeType.indexOf('video/webm') !== -1) {
                    return 'webm';
                }
                if (mimeType.indexOf('video/ogg') !== -1 || mimeType.indexOf('audio/ogg') !== -1) {
                    return 'ogg';
                }
            }
            
            // Check file extension
            if (urlLower.indexOf('.mp4') !== -1 || urlLower.indexOf('.m4v') !== -1) {
                return 'mp4';
            }
            if (urlLower.indexOf('.ts') !== -1 || urlLower.indexOf('/ts/') !== -1) {
                return 'ts';
            }
            if (urlLower.indexOf('.m3u8') !== -1 || urlLower.indexOf('.m3u') !== -1 || 
                urlLower.indexOf('/hls/') !== -1) {
                return 'hls';
            }
            if (urlLower.indexOf('.webm') !== -1) {
                return 'webm';
            }
            if (urlLower.indexOf('.ogv') !== -1 || urlLower.indexOf('.ogg') !== -1) {
                return 'ogg';
            }
            
            return 'unknown';
        },

        /**
         * Check if container format is supported
         * @param {string} container - Container format ('mp4', 'ts', 'hls', etc.)
         * @returns {boolean}
         */
        isContainerSupported: function(container) {
            var video = document.createElement('video');
            var containers = {
                'mp4': ['video/mp4', 'audio/mp4'],
                'ts': ['video/mp2t', 'video/mpeg'],
                'hls': ['application/vnd.apple.mpegurl', 'application/x-mpegURL'],
                'webm': ['video/webm', 'audio/webm'],
                'ogg': ['video/ogg', 'audio/ogg']
            };
            
            if (!containers[container]) {
                return false;
            }
            
            var mimeTypes = containers[container];
            for (var i = 0; i < mimeTypes.length; i++) {
                var result = video.canPlayType(mimeTypes[i]);
                if (result === 'probably' || result === 'maybe') {
                    return true;
                }
            }
            
            return false;
        },

        /**
         * Check if codecs from a stream are supported
         * @param {string} codecString - Codec string from stream (e.g., "avc1.640029,mp4a.40.2")
         * @returns {Object} - {supported: boolean, video: boolean, audio: boolean, details: Object}
         */
        checkStreamCodecs: function(codecString) {
            var codecs = this.parseCodecString(codecString);
            var result = {
                supported: true,
                video: true,
                audio: true,
                details: {
                    video: null,
                    audio: null
                }
            };

            // For HLS.js, we need to check if MediaSource supports the combined codec string
            // HLS.js transmuxes TS segments and appends them as MP4 fragments
            // MediaSource needs to support the full codec string together
            if (this.isMediaSourceSupported() && codecs.video && codecs.audio) {
                // Normalize codec strings - remove extra parameters, whitespace, etc.
                var normalizedVideo = codecs.video.trim().split(',')[0].split(';')[0];
                var normalizedAudio = codecs.audio.trim().split(',')[0].split(';')[0];
                var normalizedCombined = normalizedVideo + ',' + normalizedAudio;
                
                // Check combined codec string for MediaSource (required for HLS.js)
                // Try different MIME type formats and codec string variations
                var mimeTypes = [
                    'video/mp4; codecs="' + normalizedCombined + '"',
                    'video/mp4; codecs=' + normalizedCombined,
                    'video/mp4;codecs="' + normalizedCombined + '"',
                    'video/mp4; codecs="' + codecString + '"',
                    'video/mp4; codecs=' + codecString,
                    'video/mp4;codecs="' + codecString + '"'
                ];
                
                for (var i = 0; i < mimeTypes.length; i++) {
                    var combinedSupported = MediaSource.isTypeSupported(mimeTypes[i]);
                    if (combinedSupported) {
                        // MediaSource supports the combined codecs - this is what HLS.js needs
                        result.video = true;
                        result.audio = true;
                        result.supported = true;
                        result.details.video = {
                            codec: codecs.video,
                            supported: true,
                            mediaSource: true,
                            native: this.canPlayCodec(codecs.video, 'video')
                        };
                        result.details.audio = {
                            codec: codecs.audio,
                            supported: true,
                            mediaSource: true,
                            native: this.canPlayCodec(codecs.audio, 'audio')
                        };
                        this._cache['stream:' + codecString] = result;
                        this._cache['stream:' + normalizedCombined] = result; // Cache normalized version too
                        return result;
                    }
                }
                
                // If combined check failed, try with generic codec fallbacks
                // Some streams may have specific codec variants that aren't recognized
                var genericVideo = normalizedVideo;
                var genericAudio = normalizedAudio;
                
                // Try generic avc1 if specific variant fails
                if (normalizedVideo && normalizedVideo.startsWith('avc1') && normalizedVideo !== 'avc1') {
                    genericVideo = 'avc1';
                    var genericCombined = genericVideo + ',' + normalizedAudio;
                    var genericMime = 'video/mp4; codecs="' + genericCombined + '"';
                    if (MediaSource.isTypeSupported(genericMime)) {
                        result.supported = true;
                        result.video = true;
                        result.audio = true;
                        result.details.video = {
                            codec: genericVideo,
                            supported: true,
                            mediaSource: true,
                            native: this.canPlayCodec(genericVideo, 'video')
                        };
                        result.details.audio = {
                            codec: codecs.audio,
                            supported: true,
                            mediaSource: true,
                            native: this.canPlayCodec(codecs.audio, 'audio')
                        };
                        this._cache['stream:' + codecString] = result;
                        return result;
                    }
                }
                
                // Try generic mp4a.40.2 if specific AAC variant fails
                if (normalizedAudio && normalizedAudio.startsWith('mp4a') && normalizedAudio !== 'mp4a.40.2') {
                    genericAudio = 'mp4a.40.2';
                    var genericCombined2 = normalizedVideo + ',' + genericAudio;
                    var genericMime2 = 'video/mp4; codecs="' + genericCombined2 + '"';
                    if (MediaSource.isTypeSupported(genericMime2)) {
                        result.supported = true;
                        result.video = true;
                        result.audio = true;
                        result.details.video = {
                            codec: codecs.video,
                            supported: true,
                            mediaSource: true,
                            native: this.canPlayCodec(codecs.video, 'video')
                        };
                        result.details.audio = {
                            codec: genericAudio,
                            supported: true,
                            mediaSource: true,
                            native: this.canPlayCodec(genericAudio, 'audio')
                        };
                        this._cache['stream:' + codecString] = result;
                        return result;
                    }
                }
                
                // If combined check failed, check individual codecs with fallbacks
                // This is less ideal but may work in some cases
                var videoSupported = this.isMediaSourceCodecSupported(normalizedVideo, 'video') || 
                                    (normalizedVideo.startsWith('avc1') && this.isMediaSourceCodecSupported('avc1', 'video'));
                var audioSupported = this.isMediaSourceCodecSupported(normalizedAudio, 'audio') ||
                                    (normalizedAudio.startsWith('mp4a') && this.isMediaSourceCodecSupported('mp4a.40.2', 'audio'));
                
                if (videoSupported && audioSupported) {
                    // Both codecs are supported individually - likely will work
                    result.video = true;
                    result.audio = true;
                    result.supported = true;
                    result.details.video = {
                        codec: codecs.video,
                        supported: true,
                        mediaSource: true,
                        native: this.canPlayCodec(codecs.video, 'video')
                    };
                    result.details.audio = {
                        codec: codecs.audio,
                        supported: true,
                        mediaSource: true,
                        native: this.canPlayCodec(codecs.audio, 'audio')
                    };
                    return result;
                }
            }

            // Fallback to individual codec checking
            if (codecs.video) {
                // Check both MediaSource and native support
                // MediaSource is more strict, so check it first
                var videoSupported = this.isMediaSourceCodecSupported(codecs.video, 'video');
                
                // If MediaSource doesn't support it, check native support
                // But for HLS.js, MediaSource support is required
                if (!videoSupported) {
                    videoSupported = this.canPlayCodec(codecs.video, 'video');
                    // For HLS.js, we need MediaSource support, so mark as unsupported
                    if (videoSupported && !this.isMediaSourceSupported()) {
                        videoSupported = false;
                    }
                }
                
                result.video = !!videoSupported;
                result.details.video = {
                    codec: codecs.video,
                    supported: videoSupported,
                    mediaSource: this.isMediaSourceCodecSupported(codecs.video, 'video'),
                    native: this.canPlayCodec(codecs.video, 'video')
                };
            }

            if (codecs.audio) {
                var audioSupported = this.isMediaSourceCodecSupported(codecs.audio, 'audio');
                if (!audioSupported) {
                    audioSupported = this.canPlayCodec(codecs.audio, 'audio');
                    // For HLS.js, we need MediaSource support
                    if (audioSupported && !this.isMediaSourceSupported()) {
                        audioSupported = false;
                    }
                }
                
                result.audio = !!audioSupported;
                result.details.audio = {
                    codec: codecs.audio,
                    supported: audioSupported,
                    mediaSource: this.isMediaSourceCodecSupported(codecs.audio, 'audio'),
                    native: this.canPlayCodec(codecs.audio, 'audio')
                };
            }

            result.supported = result.video && result.audio;
            return result;
        },

        /**
         * Get best supported codec from a list of codecs
         * @param {Array<string>} codecList - List of codec strings
         * @param {string} type - 'video' or 'audio'
         * @returns {string|null} - Best supported codec or null
         */
        getBestSupportedCodec: function(codecList, type) {
            if (!codecList || !Array.isArray(codecList) || codecList.length === 0) {
                return null;
            }

            // Priority order for codecs (most compatible first)
            var priority = type === 'video' ? 
                ['avc1.42E01E', 'avc1.4D001E', 'avc1.64001E', 'avc1.640028', 'avc1', 'av01.0.04M.08', 'av01.0.05M.08', 'av01', 'vp8', 'vp9'] :
                ['mp4a.40.2', 'mp4a.40.5', 'mp3', 'opus'];

            // Check priority codecs first
            for (var i = 0; i < priority.length; i++) {
                if (codecList.indexOf(priority[i]) !== -1) {
                    var supported = this.isMediaSourceCodecSupported(priority[i], type) ||
                                   this.canPlayCodec(priority[i], type);
                    if (supported) {
                        return priority[i];
                    }
                }
            }

            // Check all codecs
            for (var j = 0; j < codecList.length; j++) {
                var codec = codecList[j].trim();
                var isSupported = this.isMediaSourceCodecSupported(codec, type) ||
                                 this.canPlayCodec(codec, type);
                if (isSupported) {
                    return codec;
                }
            }

            return null;
        },

        /**
         * Get codec support information for debugging
         * @returns {Object} - Codec support information
         */
        getSupportInfo: function() {
            var info = {
                mediaSource: this.isMediaSourceSupported(),
                hlsNative: false,
                dashNative: false,
                codecs: {
                    video: {},
                    audio: {}
                }
            };

            // Check native HLS support
            // canPlayType returns 'probably', 'maybe', or '' (empty string)
            // Empty string means not supported, anything else means supported
            var video = document.createElement('video');
            var hlsMimeTypes = [
                'application/vnd.apple.mpegurl',
                'application/x-mpegURL',
                'video/mp2t' // MPEG-TS (used in HLS)
            ];
            
            for (var hlsIdx = 0; hlsIdx < hlsMimeTypes.length; hlsIdx++) {
                var hlsResult = video.canPlayType(hlsMimeTypes[hlsIdx]);
                if (hlsResult && hlsResult !== '') {
                    info.hlsNative = true;
                    break;
                }
            }

            // Check native DASH support
            info.dashNative = !!(video.canPlayType('application/dash+xml'));

            // Test common codecs including AV1 and AVC1
            var testVideoCodecs = [
                'avc1.42E01E', 'avc1.4D001E', 'avc1.64001E', 
                'avc1', 'av01.0.04M.08', 'av01.0.05M.08', 'av01',
                'hev1.1.6.L93.B0', 'vp8', 'vp9'
            ];
            var testAudioCodecs = [
                'mp4a.40.2', 'mp4a.40.5', 'mp3', 'opus'
            ];

            for (var i = 0; i < testVideoCodecs.length; i++) {
                info.codecs.video[testVideoCodecs[i]] = {
                    native: this.canPlayCodec(testVideoCodecs[i], 'video'),
                    mediaSource: this.isMediaSourceCodecSupported(testVideoCodecs[i], 'video')
                };
            }

            for (var j = 0; j < testAudioCodecs.length; j++) {
                info.codecs.audio[testAudioCodecs[j]] = {
                    native: this.canPlayCodec(testAudioCodecs[j], 'audio'),
                    mediaSource: this.isMediaSourceCodecSupported(testAudioCodecs[j], 'audio')
                };
            }

            return info;
        },

        /**
         * Clear codec support cache
         */
        clearCache: function() {
            this._cache = {};
        }
    };

    // Export to global App namespace - wait for App to be available
    if (typeof window !== 'undefined') {
        // Wait for App to be initialized
        var initCodecSupport = function() {
            if (window.App) {
                window.App.CodecSupport = CodecSupport;
                
                // Log codec support info on initialization (for debugging)
                if (typeof win !== 'undefined' && win.info) {
                    win.info('Codec Support Utility initialized');
                    try {
                        var supportInfo = CodecSupport.getSupportInfo();
                        win.info('MediaSource supported:', supportInfo.mediaSource);
                        win.info('Native HLS supported:', supportInfo.hlsNative);
                        win.info('Native DASH supported:', supportInfo.dashNative);
                    } catch (e) {
                        win.warn('Error getting codec support info:', e);
                    }
                }
            } else {
                // Retry after a short delay
                setTimeout(initCodecSupport, 100);
            }
        };
        
        // Start initialization
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initCodecSupport);
        } else {
            initCodecSupport();
        }
    }

})(window.App || {});

