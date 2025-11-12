(function (App) {
  'use strict';

  var EPG = {
    _loaded: false,
    _maps: {}, // tvgId -> [{title, start, stop, desc}]
    _lastLoad: 0,
    _ttlMs: 30 * 60 * 1000, // 30 minutes cache

    isEnabled: function () {
      return !!Settings.iptvEpgEnable && !!Settings.iptvEpgUrls;
    },

    _parseXmlTime: function (str) {
      // XMLTV times like: 20251112080000 +0000
      try {
        var match = String(str).match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
        if (!match) return null;
        var y = parseInt(match[1], 10);
        var mo = parseInt(match[2], 10) - 1;
        var d = parseInt(match[3], 10);
        var h = parseInt(match[4], 10);
        var mi = parseInt(match[5], 10);
        var s = parseInt(match[6], 10);
        return new Date(Date.UTC(y, mo, d, h, mi, s));
      } catch (e) {
        return null;
      }
    },

    _parseXml: function (xmlText) {
      try {
        var parser = new DOMParser();
        var xml = parser.parseFromString(xmlText, 'text/xml');
        var programmes = xml.getElementsByTagName('programme');
        for (var i = 0; i < programmes.length; i++) {
          var p = programmes[i];
          var channelId = p.getAttribute('channel');
          if (!channelId) continue;
          var titleNode = p.getElementsByTagName('title')[0];
          var descNode = p.getElementsByTagName('desc')[0];
          var start = this._parseXmlTime(p.getAttribute('start'));
          var stop = this._parseXmlTime(p.getAttribute('stop'));
          var title = titleNode ? titleNode.textContent : '';
          var desc = descNode ? descNode.textContent : '';
          if (!this._maps[channelId]) this._maps[channelId] = [];
          this._maps[channelId].push({ title: title, desc: desc, start: start, stop: stop });
        }
        // sort per channel by start time
        for (var key in this._maps) {
          this._maps[key].sort(function (a, b) {
            return (a.start || 0) - (b.start || 0);
          });
        }
      } catch (e) {
        win.warn('EPG: parse failed', e);
      }
    },

    load: function () {
      if (!this.isEnabled()) {
        this._loaded = false;
        return Promise.resolve(false);
      }
      var now = Date.now();
      if (this._loaded && (now - this._lastLoad) < this._ttlMs) {
        return Promise.resolve(true);
      }
      this._maps = {};
      var urls = Settings.iptvEpgUrls.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var fetches = urls.map(function (url) {
        return fetch(url, { headers: { 'Accept': 'text/xml,application/xml,*/*' } })
          .then(function (r) { return r.ok ? r.text() : ''; })
          .catch(function () { return ''; });
      });
      var self = this;
      return Promise.all(fetches).then(function (xmls) {
        xmls.forEach(function (xml) { if (xml) self._parseXml(xml); });
        self._lastLoad = Date.now();
        self._loaded = true;
        win.info('EPG: loaded entries for', Object.keys(self._maps).length, 'channels');
        return true;
      });
    },

    getNowNext: function (tvgId) {
      if (!tvgId || !this._loaded) return null;
      var list = this._maps[tvgId];
      if (!list || !list.length) return null;
      var now = Date.now();
      var current = null, next = null;
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        var start = it.start ? it.start.getTime() : 0;
        var stop = it.stop ? it.stop.getTime() : 0;
        if (start <= now && now < stop) {
          current = it;
          next = list[i + 1] || null;
          break;
        }
        if (start > now) {
          next = it;
          break;
        }
      }
      return { now: current, next: next };
    }
  };

  App.EPG = EPG;
})(window.App);


