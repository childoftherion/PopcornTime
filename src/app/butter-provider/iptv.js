'use strict';

const Generic = require('./generic');
const sanitize = require('butter-sanitize');
const i18n = require('i18n');

class IPTVApi extends Generic {
  constructor(args) {
    super(args);

    this.language = args.language || 'en';
    this.contentLanguage = args.contentLanguage || this.language;
    this.contentLangOnly = args.contentLangOnly || false;
  }

  _formatForPopcorn(channels) {
    const results = [];

    channels.forEach(channel => {
      if (channel.url && channel.name) {
        results.push({
          type: 'iptv',
          id: channel.id || channel.name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase(),
          title1: channel.name,
          title: channel.name,
          url: channel.url,
          logo: channel.logo || false,
          group: channel.group || 'General',
          country: channel.country || 'Unknown',
          language: channel.language || 'en',
          quality: channel.quality || 'SD',
          category: channel.category || 'Entertainment',
          images: {
            poster: channel.logo || false,
            backdrop: channel.logo || false
          },
          image: channel.logo || false,
          cover: channel.logo || false,
          poster: channel.logo || false
        });
      }
    });

    return {
      results: sanitize(results),
      hasMore: false // IPTV playlists are typically complete
    };
  }

  _parseM3U(content) {
    const channels = [];
    const lines = content.split('\n');
    let currentChannel = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Skip empty lines and comments (except EXTINF)
      if (!line || (line.startsWith('#') && !line.startsWith('#EXTINF:'))) {
        continue;
      }

      if (line.startsWith('#EXTINF:')) {
        // Parse EXTINF line - format: #EXTINF:-1 tvg-id="..." tvg-name="..." ...,Channel Name
        // Duration can be -1 for live streams
        const extinfMatch = line.match(/#EXTINF:(-?\d+)(.*),(.+)/);
        if (extinfMatch) {
          const duration = extinfMatch[1];
          const attributes = extinfMatch[2];
          const name = extinfMatch[3].trim();

          // Parse all common iptv-org attributes
          // Helper function to extract quoted attribute values
          const getAttr = (attrName) => {
            const regex = new RegExp(`${attrName}="([^"]*)"`);
            const match = attributes.match(regex);
            return match ? match[1] : null;
          };

          // Extract all available attributes from iptv-org format
          const tvgId = getAttr('tvg-id');
          const tvgName = getAttr('tvg-name');
          const tvgLogo = getAttr('tvg-logo');
          const groupTitle = getAttr('group-title');
          const tvgCountry = getAttr('tvg-country');
          const tvgLanguage = getAttr('tvg-language');
          const tvgChno = getAttr('tvg-chno');
          const tvgShift = getAttr('tvg-shift');
          const radio = getAttr('radio');
          const audioTrack = getAttr('audio-track');

          // Use tvg-name if available, otherwise use the name after the comma
          const displayName = tvgName || name;

          // Determine quality from name or attributes
          let quality = 'SD';
          const nameLower = displayName.toLowerCase();
          if (nameLower.includes('1080p') || nameLower.includes('1080')) {
            quality = '1080p';
          } else if (nameLower.includes('720p') || nameLower.includes('720')) {
            quality = '720p';
          } else if (nameLower.includes('480p') || nameLower.includes('480')) {
            quality = '480p';
          } else if (nameLower.includes('360p') || nameLower.includes('360')) {
            quality = '360p';
          }

          // Determine category from group-title
          let category = 'Entertainment';
          if (groupTitle) {
            const groupLower = groupTitle.toLowerCase();
            if (groupLower.includes('news')) category = 'News';
            else if (groupLower.includes('sport')) category = 'Sports';
            else if (groupLower.includes('movie')) category = 'Movies';
            else if (groupLower.includes('series') || groupLower.includes('tv')) category = 'Series';
            else if (groupLower.includes('music')) category = 'Music';
            else if (groupLower.includes('kid')) category = 'Kids';
            else if (groupLower.includes('documentary')) category = 'Documentary';
            else if (groupLower.includes('religious')) category = 'Religious';
            else if (groupLower.includes('shop')) category = 'Shop';
          }

          currentChannel = {
            id: tvgId || name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase(),
            name: displayName,
            tvgId: tvgId,
            tvgName: tvgName,
            logo: tvgLogo || null,
            group: groupTitle || 'General',
            country: tvgCountry || 'Unknown',
            language: tvgLanguage || 'en',
            quality: quality,
            category: category,
            duration: duration,
            radio: radio === 'true',
            audioTrack: audioTrack
          };
        }
      } else if (line && !line.startsWith('#') && currentChannel) {
        // This is the stream URL (can be http, https, rtmp, rtsp, or relative)
        // Handle both absolute URLs and relative URLs
        if (line.startsWith('http://') || 
            line.startsWith('https://') || 
            line.startsWith('rtmp://') || 
            line.startsWith('rtsp://') ||
            line.startsWith('udp://') ||
            line.startsWith('tcp://')) {
          currentChannel.url = line;
          channels.push(currentChannel);
          currentChannel = null;
        } else if (line.length > 0) {
          // Some playlists might have relative URLs or other formats
          // Try to construct absolute URL if we have a base URL
          // For now, just use the line as-is if it's not empty
          currentChannel.url = line;
          channels.push(currentChannel);
          currentChannel = null;
        }
      }
    }

    // Handle case where last channel doesn't have a URL line
    if (currentChannel && !currentChannel.url) {
      console.warn('IPTV: Found channel without URL:', currentChannel.name);
    }

    return channels;
  }

  extractIds(items) {
    return items.results.map(item => item.id);
  }

  fetch(filters) {
    // Set up IPTV API URLs if not already set
    // Use raw.githubusercontent.com as primary source (more reliable)
    // GitHub Pages URL as fallback
    if (!this.apiURL || this.apiURL.length === 0) {
      this.setApiUrls([
        'https://raw.githubusercontent.com/iptv-org/iptv/master/',
        'https://iptv-org.github.io/iptv/'
      ]);
    }

    const params = {
      limit: '100' // Limit results for performance
    };

    // Build the URI based on filters
    // Default to main index.m3u playlist
    let uri = 'index.m3u';

    // If country filter is specified, try to use country-specific playlist
    if (filters.country && filters.country !== 'All') {
      // Country codes should be lowercase (e.g., 'us', 'uk', 'ca')
      const countryCode = filters.country.toLowerCase();
      uri = `streams/${countryCode}.m3u`;
    }

    // If category filter is specified, try category-specific playlist
    if (filters.category && filters.category !== 'All' && !filters.country) {
      // Map common categories to playlist names
      const categoryMap = {
        'News': 'news.m3u',
        'Sports': 'sports.m3u',
        'Entertainment': 'entertainment.m3u',
        'Kids': 'kids.m3u',
        'Music': 'music.m3u',
        'Documentary': 'documentary.m3u'
      };

      if (categoryMap[filters.category]) {
        uri = `streams/${categoryMap[filters.category]}`;
      }
    }

    console.info(`IPTV: Fetching playlist from URI: ${uri}`);

    // Primary source: iptv-org (built from apiURL + uri)
    const iptvOrgPromise = this.getBin(0, uri)
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return response.text();
      })
      .catch(err => {
        console.warn('IPTV: iptv-org source failed:', err && err.message ? err.message : err);
        return '';
      });

    // Optional source: abusaeeidx combined playlist (absolute URL)
    // Source: https://raw.githubusercontent.com/abusaeeidx/IPTV-Scraper-Zilla/main/combined-playlist.m3u
    const useAbu = (typeof Settings !== 'undefined') ? (Settings.iptvUseAbuSource !== false) : true;
    let abuPromise = Promise.resolve('');
    if (useAbu) {
      const abuReq = this.buildRequest(
        'https://raw.githubusercontent.com/abusaeeidx/IPTV-Scraper-Zilla/main/',
        'combined-playlist.m3u'
      );
      abuPromise = fetch(abuReq.url, abuReq.options)
        .then(r => (r.ok ? r.text() : ''))
        .catch(() => '');
    }

    // Custom M3U URLs from Settings (comma-separated)
    const customUrls = [];
    if (typeof Settings !== 'undefined' && Settings.iptvCustomM3U) {
      Settings.iptvCustomM3U.split(',')
        .map(s => s.trim())
        .filter(s => /^https?:\/\//i.test(s))
        .forEach(u => customUrls.push(u));
    }
    const customPromises = customUrls.map((url) => {
      try {
        const u = new URL(url);
        const base = `${u.origin}/`;
        const path = url.substring(base.length);
        const req = this.buildRequest(base, path);
        return fetch(req.url, req.options)
          .then(r => (r.ok ? r.text() : ''))
          .catch(() => '');
      } catch (e) {
        return Promise.resolve('');
      }
    });

    return Promise.all([iptvOrgPromise, abuPromise, ...customPromises])
      .then(([iptvOrgContent, abuContent, ...customContents]) => {
        const allChannels = [];

        if (iptvOrgContent && iptvOrgContent.trim().length > 0) {
          const ch = this._parseM3U(iptvOrgContent);
          console.info(`IPTV: Parsed ${ch.length} channels from iptv-org`);
          allChannels.push(...ch);
        } else {
          console.warn('IPTV: iptv-org content empty');
        }

        if (abuContent && abuContent.trim().length > 0) {
          const ch2 = this._parseM3U(abuContent);
          console.info(`IPTV: Parsed ${ch2.length} channels from abusaeeidx combined playlist`);
          allChannels.push(...ch2);
        } else {
          if (useAbu) {
            console.warn('IPTV: abusaeeidx content empty or fetch failed');
          }
        }

        if (customContents.length) {
          customContents.forEach((content, idx) => {
            if (content && content.trim().length > 0) {
              const chX = this._parseM3U(content);
              console.info(`IPTV: Parsed ${chX.length} channels from custom M3U [${idx + 1}]`);
              allChannels.push(...chX);
            }
          });
        }

        // De-duplicate channels by URL (primary) then by id+name
        const seen = new Set();
        const deduped = [];
        for (const c of allChannels) {
          const key = (c.url ? c.url.toLowerCase() : '') || `${c.id || ''}:${c.name || ''}`.toLowerCase();
          if (!seen.has(key) && c.url) {
            seen.add(key);
            deduped.push(c);
          }
        }

        // English-only filter (Settings)
        const englishOnly = (typeof Settings !== 'undefined') ? !!Settings.iptvEnglishOnly : false;
        let langFiltered = deduped;
        if (englishOnly) {
          const isEnglish = (lang) => {
            if (!lang) return false;
            const l = (Array.isArray(lang) ? lang.join(',') : String(lang)).toLowerCase();
            return l.includes('en') || l.includes('eng') || l.includes('english');
          };
          langFiltered = deduped.filter(ch => isEnglish(ch.language) || isEnglish(ch.tvgLanguage));
          console.info(`IPTV: English-only filter enabled. Kept ${langFiltered.length}/${deduped.length} channels`);
        }

        // Apply keyword filtering
        let filteredChannels = langFiltered;
        if (filters.keywords) {
          const keywords = filters.keywords.toLowerCase();
          filteredChannels = filteredChannels.filter(channel =>
            (channel.name && channel.name.toLowerCase().includes(keywords)) ||
            (channel.group && channel.group.toLowerCase().includes(keywords)) ||
            (channel.country && channel.country.toLowerCase().includes(keywords))
          );
          console.info(`IPTV: Filtered to ${filteredChannels.length} channels by keywords: ${keywords}`);
        }

        // Apply sorting
        const sorter = (filters.sorter || 'name').toLowerCase();
        const order = Number(filters.order) || 1; // 1 asc, -1 desc
        const qualityRank = { '360p': 1, '480p': 2, '720p': 3, '1080p': 4 };
        const getValue = (ch) => {
          switch (sorter) {
            case 'country': return (ch.country || '').toString();
            case 'category': return (ch.category || '').toString();
            case 'quality': return qualityRank[(ch.quality || 'SD').toLowerCase()] || 0;
            case 'name':
            default: return (ch.name || '').toString();
          }
        };
        filteredChannels.sort((a, b) => {
          const av = getValue(a);
          const bv = getValue(b);
          if (typeof av === 'number' || typeof bv === 'number') {
            return (av - bv) * order;
          }
          return (av.localeCompare ? av.localeCompare(bv) : (av > bv) - (av < bv)) * order;
        });

        // Apply pagination
        const page = filters.page || 1;
        const limit = parseInt(params.limit) || 50;
        const start = (page - 1) * limit;
        const end = start + limit;
        const pageItems = filteredChannels.slice(start, end);

        console.info(`IPTV: Returning ${pageItems.length} channels (page ${page}, limit ${limit}) from ${filteredChannels.length} filtered, ${deduped.length} deduped total`);
        return this._formatForPopcorn(pageItems);
      })
      .catch((error) => {
        // Better error logging
        console.error('IPTV: Failed to fetch playlists:', error);
        console.error('IPTV: URI was:', uri);
        console.error('IPTV: API URLs:', this.apiURL);
        // Fallback to basic structure if all fetches fail
        console.warn('IPTV: Returning empty results due to fetch failure');
        return this._formatForPopcorn([]);
      });
  }

  detail(channel_id, old_data, debug) {
    // For IPTV, detail is the same as the channel data
    return new Promise((resolve, reject) => resolve(old_data));
  }

  feature(name) {
    return name === 'iptv' || name === 'live';
  }

  filters() {
    // Return predefined filters for IPTV
    const data = {
      categories: [
        'All',
        'News',
        'Sports',
        'Entertainment',
        'Kids',
        'Music',
        'Documentary',
        'Movies',
        'Series',
        'Religious',
        'Shop',
        'XXX'
      ],
      countries: [
        'All',
        'US',
        'UK',
        'CA',
        'AU',
        'DE',
        'FR',
        'IT',
        'ES',
        'NL',
        'BR',
        'MX',
        'AR',
        'CL',
        'CO',
        'PE',
        'VE',
        'RU',
        'IN',
        'CN',
        'JP',
        'KR',
        'TH',
        'MY',
        'SG',
        'ID',
        'PH',
        'VN',
        'TR',
        'PL',
        'CZ',
        'HU',
        'RO',
        'BG',
        'GR',
        'PT',
        'CH',
        'AT',
        'BE',
        'DK',
        'FI',
        'NO',
        'SE',
        'IE',
        'NZ',
        'ZA',
        'EG',
        'NG',
        'KE',
        'MA',
        'TN',
        'IL',
        'AE',
        'SA',
        'QA',
        'KW',
        'BH',
        'OM'
      ],
      sorters: ['name', 'country', 'category', 'quality']
    };

    let filters = {
      categories: {},
      countries: {},
      sorters: {}
    };

    // Add categories
    for (const category of data.categories) {
      filters.categories[category] = i18n.__(category.capitalizeEach());
    }

    // Add countries
    for (const country of data.countries) {
      filters.countries[country] = country;
    }

    // Add sorters
    for (const sorter of data.sorters) {
      filters.sorters[sorter] = i18n.__(sorter.capitalizeEach());
    }

    return Promise.resolve(filters);
  }
}

IPTVApi.prototype.config = {
  name: 'IPTVApi',
  uniqueId: 'id',
  tabName: 'Live TV',
  type: 'iptv',
  metadata: 'iptv:channel-metadata'
};

module.exports = IPTVApi;
