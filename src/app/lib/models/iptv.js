(function (App) {
    'use strict';

    var IPTVChannel = Backbone.Model.extend({
        idAttribute: 'id',

        initialize: function () {
            // IPTV channels don't need health calculations like torrents
            // They are live streams, so they're either available or not
        }
    });

    App.Model.IPTVChannel = IPTVChannel;
})(window.App);
