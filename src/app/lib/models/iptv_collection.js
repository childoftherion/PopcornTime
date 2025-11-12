(function (App) {
    'use strict';

    var IPTVCollection = App.Model.Collection.extend({
        model: App.Model.IPTVChannel,
        popid: 'id',
        type: 'iptv',
        getProviders: function () {
            return {
                torrents: App.Config.getProviderForType('iptv'),
                metadata: App.Config.getProviderForType('metadata')
            };
        }
    });

    App.Model.IPTVCollection = IPTVCollection;
})(window.App);
