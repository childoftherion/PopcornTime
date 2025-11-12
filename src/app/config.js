(function(App) {
  'use strict';

  var Config = {
    title: Settings.projectName,
    platform: process.platform,

    // TODO: remote api usage - need rewrite
    genres: [
      'All',
      'Action',
      'Adventure',
      'Animation',
      'Biography',
      'Comedy',
      'Crime',
      'Documentary',
      'Drama',
      'Family',
      'Fantasy',
      'Film-Noir',
      'History',
      'Horror',
      'Music',
      'Musical',
      'Mystery',
      'Romance',
      'Sci-Fi',
      'Short',
      'Sport',
      'Thriller',
      'War',
      'Western'
    ],

    sorters: [
      'trending',
      'popularity',
      'last added',
      'year',
      'title',
      'rating'
    ],

    sorters_tv: ['trending', 'popularity', 'updated', 'year', 'name', 'rating'],

    sorters_fav: ['watched items', 'year', 'title', 'rating'],

    sorters_anime: ['popularity', 'name', 'year'],

    types_anime: ['All', 'Movies', 'TV', 'OVA', 'ONA'],

    types_fav: ['All', 'Movies', 'Series', 'Anime'],

    types_yts: ['All', '720p', '1080p', '2160p', '3D'],

    ratings_yts: ['All', '9', '8', '7', '6', '5', '4', '3', '2', '1'],

    genres_anime: [
      'All',
      'Action',
      'Adventure',
      'Cars',
      'Comedy',
      'Dementia',
      'Demons',
      'Drama',
      'Ecchi',
      'Fantasy',
      'Game',
      'Harem',
      'Historical',
      'Horror',
      'Josei',
      'Kids',
      'Magic',
      'Martial Arts',
      'Mecha',
      'Military',
      'Music',
      'Mystery',
      'Parody',
      'Police',
      'Psychological',
      'Romance',
      'Samurai',
      'School',
      'Sci-Fi',
      'Seinen',
      'Shoujo',
      'Shoujo Ai',
      'Shounen',
      'Shounen Ai',
      'Slice of Life',
      'Space',
      'Sports',
      'Super Power',
      'Supernatural',
      'Thriller',
      'Vampire'
    ],

    genres_tv: [
      'All',
      'Action',
      'Adventure',
      'Animation',
      'Children',
      'Comedy',
      'Crime',
      'Documentary',
      'Drama',
      'Family',
      'Fantasy',
      'Game Show',
      'Home and Garden',
      'Horror',
      'Mini Series',
      'Mystery',
      'News',
      'Reality',
      'Romance',
      'Science Fiction',
      'Soap',
      'Special Interest',
      'Sport',
      'Suspense',
      'Talk Show',
      'Thriller',
      'Western'
    ],

    getTabTypes: function() {
      win.info('getTabTypes called, Settings.providers:', Settings.providers);
      var tabs = _.sortBy(
        _.filter(
          _.map(Settings.providers, function(p, t) {
            win.info('Processing provider:', t, p, 'type:', typeof p);
            // Skip string providers (subtitle, metadata, torrentCache)
            if (typeof p === 'string') {
              win.info('Skipping string provider:', t);
              return null;
            }
            // Skip providers without a name property
            if (!p || !p.name) {
              win.info('Skipping provider without name:', t, p);
              return null;
            }
            return {
              name: p.name,
              order: p.order || 1,
              type: t
            };
          }).filter(function(p) { return p !== null; }),
          function(p) {
            if (
              (p.name === 'Movies' && !Settings.moviesTabEnable) ||
              (p.name === 'Series' && !Settings.seriesTabEnable) ||
              (p.name === 'Anime' && !Settings.animeTabEnable) ||
              (p.name === 'Live TV' && !Settings.iptvTabEnable)
            ) {
              win.info('Filtering out tab:', p.name, 'because it is disabled');
              return false;
            }

            var result = p.name;
            win.info('Including tab:', p.name, 'type:', p.type, 'result:', result);
            return result;
          }
        ),
        'order'
      );
      win.info('getTabTypes returning:', tabs);
      return tabs;
    },

    getProviderForType: function(type) {
      var provider = Settings.providers[type];
      win.info('getProviderForType called for:', type, 'provider config:', provider);
      if (typeof provider !== 'string') {
        if (provider && provider.uri) {
          provider = provider.uri;
        }
      }

      if (!provider) {
        win.warn(
          'Provider type: "%s" isn\'t defined in App.Config.providers',
          type
        );
        return;
      } else if (provider instanceof Array || typeof provider === 'object') {
        var result = _.map(provider, function(t) {
          win.info('Getting provider for:', t);
          var p = App.Providers.get(t);
          if (!p) {
            win.warn('Provider not found for:', t, 'type:', type);
          }
          return p;
        }).filter(function(p) { return p !== null && p !== undefined; });
        win.info('getProviderForType returning array for', type, ':', result, 'length:', result.length);
        return result.length > 0 ? result : undefined;
      } else {
        var result = App.Providers.get(provider);
        win.info('getProviderForType returning provider for', type, ':', result);
        return result;
      }
    },

    getProviderNameForType: function(type) {
      return this.getProviderForType(type).map(function(p) {
        return p.config.tabName;
      });
    },

    getFiltredProviderNames: function(type) {
      var ret = {};
      this.getProviderNameForType(type).map(function(n) {
        ret[n] = ret[n] ? ret[n] + 1 : 1;
      });

      return _.map(ret, function(v, k) {
        return k.concat(v > 1 ? ':' + v : '');
      });
    }
  };

  App.Config = Config;
})(window.App);
