(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const defaults = {
    enabled: true,
    hideEmptySearchSuggestions: false, hideHomeFeed: false, hideVideoSidebar: false, hideRecommended: false,
    hideLiveChat: false, hidePlaylist: false, hideShorts: false,
    hideEndScreenVideos: false, hideEndScreenCards: false, hideComments: false,
    hideMixes: false, hideMerch: false, hideVideoInfo: false,
    hideButtonsBar: false, hideChannel: false, hideDescription: false,
    hideHeader: false, hideNotifications: false, hideInaptSearch: false,
    hideExploreTrending: false, hideMoreFromYouTube: false,
    hideSubscriptions: false, redirectHomeToSubscriptions: false, hideProfilePhotos: false, disableAutoplay: false, disableAnnotations: false
  };

  const guideEntry = ':is(ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer, yt-guide-entry-view-model, ytm-pivot-bar-item-renderer)';
  const subscriptionsLink = "a:is([href='/feed/subscriptions'], [href^='/feed/subscriptions?'], [href^='/feed/subscriptions/'], [href='https://www.youtube.com/feed/subscriptions'])";
  const guideChannel = "a:is([href^='/@'], [href^='/channel/'], [href^='/c/'], [href^='/user/'])";
  const otherGuideLink = "a[href^='/']:not([href^='/feed/subscriptions'], [href^='/feed/channels'], [href^='/@'], [href^='/channel/'], [href^='/c/'], [href^='/user/'])";
  const guideSection = ':is(ytd-guide-section-renderer, ytd-guide-collapsible-section-entry-renderer)';

  const shortLink = "a:is([href^='/shorts/'], [href^='https://www.youtube.com/shorts/'], [href^='https://m.youtube.com/shorts/'])";
  const shortTile = ':is(ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, yt-shorts-lockup-view-model, shorts-lockup-view-model, ytd-reel-item-renderer, ytm-reel-item-renderer)';
  const videoCard = ':is(ytd-video-renderer, ytd-grid-video-renderer, ytd-compact-video-renderer, ytd-rich-item-renderer, yt-lockup-view-model, ytm-video-with-context-renderer)';
  const otherResult = "a[href^='/watch'], a[href^='https://www.youtube.com/watch'], a[href^='https://m.youtube.com/watch'], a[href^='/playlist'], ytd-channel-renderer, ytd-playlist-renderer";
  const shelf = ':is(grid-shelf-view-model, yt-grid-shelf-view-model, ytd-shelf-renderer, ytm-shelf-renderer, ytd-horizontal-card-list-renderer, ytd-rich-section-renderer)';
  const rules = {
    hideHomeFeed: ["ytd-browse[page-subtype='home'] #contents.ytd-rich-grid-renderer", "ytd-browse[page-subtype='home'] ytd-rich-grid-renderer"],
    hideVideoSidebar: ["#secondary"],
    hideRecommended: ["#related", "ytd-watch-next-secondary-results-renderer"],
    hideLiveChat: ["ytd-live-chat-frame", "ytd-live-chat-renderer"],
    hidePlaylist: ["ytd-playlist-panel-renderer", "ytd-playlist-panel-video-renderer"],
    hideShorts: [
      'ytd-reel-shelf-renderer', 'ytm-reel-shelf-renderer', 'ytd-rich-shelf-renderer[is-shorts]',
      'ytd-rich-grid-renderer[is-shorts-grid]', shortTile,
      // A generic shelf can also contain ordinary results. Keep the shelf in that case.
      `${shelf}:has(${shortTile}, ${shortLink}):not(:has(${otherResult}))`,
      `${videoCard}:has(${shortLink}):not(:has(${otherResult}))`,
      `${guideEntry}:has(a[title="Shorts"], a[href="/shorts"], ${shortLink}, .pivot-shorts)`
    ],
    hideEndScreenVideos: [".ytp-endscreen-content", ".ytp-ce-element"],
    hideEndScreenCards: [".ytp-cards-button", ".ytp-cards-teaser", ".ytp-ce-element"],
    hideComments: ["ytd-comments", "#comments"],
    hideProfilePhotos: ["#comments yt-img-shadow", "ytd-comment-view-model #author-thumbnail", "ytd-comment-thread-renderer #author-thumbnail"],
    hideMixes: ["ytd-radio-renderer", "ytd-compact-radio-renderer", "ytd-rich-item-renderer:has(a[href*='list=RD'])"],
    hideMerch: ["ytd-merch-shelf-renderer", "ytd-ticket-shelf-renderer", "ytd-offer-module-renderer", "ytd-donation-shelf-renderer"],
    hideVideoInfo: ["#info-container", "#info-contents"],
    hideButtonsBar: ["#top-level-buttons-computed", "#menu-container #top-level-buttons-computed"],
    hideChannel: ["#owner", "ytd-video-owner-renderer"],
    hideDescription: ["#description", "ytd-text-inline-expander"],
    hideHeader: ["ytd-masthead"],
    hideNotifications: ["ytd-notification-topbar-button-renderer"],
    hideInaptSearch: [],
    hideExploreTrending: ["ytd-guide-entry-renderer a[href^='/feed/trending']", "ytd-guide-entry-renderer a[href^='/feed/explore']", "ytd-guide-entry-renderer a[href^='/gaming']", "ytd-guide-entry-renderer a[href^='/sports']"],
    hideMoreFromYouTube: ["ytd-guide-section-renderer #footer", "ytd-guide-entry-renderer a[href^='/premium']", "ytd-guide-entry-renderer a[href^='/music']", "ytd-guide-entry-renderer a[href^='/kids']", "ytd-guide-entry-renderer a[href^='/channel/UCqVDpXKLmKeBU_yyt_QkItQ']"],
    hideSubscriptions: [
      'ytd-guide-subscriptions-section-renderer',
      // The expanded guide puts channel rows and “Show more” alongside its heading.
      // A Subscriptions shortcut in the main navigation must only hide its own row.
      `${guideSection}:has(${subscriptionsLink}):has(${guideChannel}):not(:has(${otherGuideLink}))`,
      `${guideEntry}:has(${subscriptionsLink}, .pivot-subs)`
    ],
    disableAnnotations: [".ytp-ce-element", ".ytp-cards-teaser", ".annotation"]
  };

  const style = document.createElement('style');
  style.id = 'youtube-focus-controls-style';
  (document.head || document.documentElement).appendChild(style);
  let settings = { ...defaults };
  let busy = false;

  const searchField = 'yt-searchbox input, ytd-searchbox input, input[name="search_query"], ytm-searchbox input, input.searchbox-input';
  const emptySearch = 'data-yfc-empty-search';
  const suggestionPanels = [
    '.ytSearchboxComponentSuggestionsContainer', '.ytSearchboxComponentSuggestionsContainerFooter',
    'yt-searchbox-suggestions', 'ytd-searchbox-suggestions', 'ytm-searchbox .searchbox-dropdown',
    'ytm-search-suggestions-renderer', 'yt-searchbox [role="listbox"]',
    'ytd-searchbox [role="listbox"]', '.gstl_50', '.gssb_c'
  ];
  let lastSearchField;

  function syncSearchSuggestions(event) {
    const root = document.documentElement;
    if (!settings.enabled || !settings.hideEmptySearchSuggestions) {
      root.removeAttribute(emptySearch);
      lastSearchField = null;
      return;
    }
    const target = event?.target;
    if (target?.matches?.(searchField)) lastSearchField = target;
    else if (document.activeElement?.matches(searchField)) lastSearchField = document.activeElement;
    else if (!lastSearchField?.isConnected) {
      lastSearchField = document.querySelector('yt-searchbox input, ytd-searchbox input, ytm-searchbox input') || document.querySelector(searchField);
    }
    root.toggleAttribute(emptySearch, !!lastSearchField && !lastSearchField.value.trim());
  }

  for (const type of ['focusin', 'input', 'change', 'search', 'compositionend']) {
    document.addEventListener(type, syncSearchSuggestions, true);
  }

  function render() {
    const css = [];
    if (settings.enabled && settings.hideEmptySearchSuggestions) {
      css.push(`html[${emptySearch}] :is(${suggestionPanels.join(',')}) { display: none !important; }`);
    }
    css.push('[data-yfc-inapt-hidden="1"] { display: none !important; }');
    if (settings.enabled !== false) {
      for (const [key, selectors] of Object.entries(rules)) {
        if (settings[key]) css.push(`${selectors.join(',\n')} { display: none !important; }`);
      }
    }
    style.textContent = css.join('\n');
  }

  function applyInaptSearch() {
    const candidates = document.querySelectorAll('ytd-shelf-renderer, ytd-horizontal-card-list-renderer, ytd-item-section-renderer');
    for (const item of candidates) {
      item.removeAttribute('data-yfc-inapt-hidden');
      if (!settings.enabled || !settings.hideInaptSearch || !location.pathname.startsWith('/results')) continue;
      const heading = item.querySelector('#title, h2, h3, [id="title"]')?.textContent?.trim() || '';
      if (/related to your search|latest from|searches related to|people also search for|you might also like/i.test(heading)) {
        item.setAttribute('data-yfc-inapt-hidden', '1');
      }
    }
  }

  function stopAutoplay() {
    if (!settings.enabled || !settings.disableAutoplay || busy || !location.pathname.startsWith('/watch')) return;
    const toggle = document.querySelector('.ytp-autonav-toggle-button');
    if (!toggle || toggle.getAttribute('aria-checked') !== 'true') return;
    busy = true;
    toggle.click();
    setTimeout(() => { busy = false; }, 250);
  }

  function handleSubscriptions() {
    if (!settings.enabled) return;
    if (settings.hideSubscriptions && location.pathname === '/feed/subscriptions') {
      location.replace('https://www.youtube.com/');
    } else if (!settings.hideSubscriptions && settings.redirectHomeToSubscriptions && location.pathname === '/') {
      location.replace('https://www.youtube.com/feed/subscriptions');
    }
  }

  function refresh() {
    syncSearchSuggestions();
    render();
    applyInaptSearch();
    stopAutoplay();
    handleSubscriptions();
  }

  api.storage.local.get(defaults).then(value => { settings = { ...defaults, ...value }; refresh(); });
  if (api.storage?.onChanged) {
    api.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      for (const [key, change] of Object.entries(changes)) settings[key] = change.newValue;
      refresh();
    });
  }

  document.addEventListener('yt-navigate-finish', refresh);
  let mutationTimer;
  new MutationObserver(() => {
    if (settings.enabled && settings.hideEmptySearchSuggestions) syncSearchSuggestions();
    stopAutoplay();
    clearTimeout(mutationTimer);
    mutationTimer = setTimeout(applyInaptSearch, 120);
  }).observe(document.documentElement, { childList: true, subtree: true });
  refresh();
})();
