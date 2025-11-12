(function (App) {
    'use strict';

    var IPTVBrowser = App.View.PCTBrowser.extend({
        collectionModel: App.Model.IPTVCollection,
        providerType: 'iptv',
    });

    App.View.IPTVBrowser = IPTVBrowser;
})(window.App);
