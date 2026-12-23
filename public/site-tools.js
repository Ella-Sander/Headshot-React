(() => {
  const property = 'G-QH65H3GZ2N';
  const preferenceKey = 'headshot-analytics-enabled';
  let enabled = false;
  try { enabled = localStorage.getItem(preferenceKey) === 'yes'; } catch {}
  window['ga-disable-' + property] = !enabled;
  const loadAnalytics = () => {
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', property, {
      page_referrer: document.referrer ? new URL(document.referrer).origin + '/' : '',
      page_location: location.origin + location.pathname,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const engine = document.referrer && new URL(document.referrer).hostname;
    if (/^(www\.)?(google\.(com|co\.uk|ca|com\.au)|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(engine) &&
        !/[?&](gclid|msclkid|utm_medium)=/i.test(location.search)) {
      window.gtag('event', 'search_landing', { engine });
    }
    const script = document.createElement('script');
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + property;
    script.async = true;
    document.head.append(script);
  };
  if (enabled) loadAnalytics();
  window.scoutTrack = (event, fields) => {
    if (enabled) window.gtag?.('event', event, fields);
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('a.listing-website,a.official,a.seo-action,#price-data table a[href^="http"]');
    if (link && link.origin !== location.origin) window.scoutTrack('photographer_referral', { provider_host: link.hostname });
  });
  const preference = document.getElementById('analytics-preference');
  if (preference) {
    const refresh = () => { preference.textContent = enabled ? 'Disable optional Google Analytics' : 'Enable optional Google Analytics'; };
    refresh();
    preference.addEventListener('click', () => {
      const output = document.getElementById('analytics-status');
      try {
        localStorage.setItem(preferenceKey, enabled ? 'no' : 'yes');
        enabled = !enabled;
        window['ga-disable-' + property] = !enabled;
        if (enabled) loadAnalytics();
        else {
          for (const cookie of document.cookie.split(';')) {
            const name = cookie.split('=')[0].trim();
            if (/^_ga(?:_|$)/.test(name)) {
              document.cookie = name + '=; Max-Age=0; path=/';
              document.cookie = name + '=; Max-Age=0; path=/; domain=' + location.hostname;
            }
          }
        }
        output.textContent = enabled ? 'Enabled on this browser.' : 'Disabled on this browser.';
        refresh();
      } catch { output.textContent = 'Your browser did not save this preference.'; }
    });
  }
  const calculator = document.getElementById('budget-calculator');
  calculator?.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(calculator);
    const value = key => Number(data.get(key));
    const extras = Math.max(0, value('needed') - value('included'));
    const amount = Math.round(value('session') * 100) + extras * Math.round(value('extra') * 100) + Math.round(value('other') * 100);
    const total = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 100);
    document.getElementById('budget-result').textContent = total + ' estimated total · ' + extras + ' additional images';
    if (enabled) window.gtag?.('event', 'budget_calculated');
  });
})();

(async () => {
  const panels = document.querySelectorAll('[data-preview-source]');
  if (!panels.length) return;
  let cache = {};
  try {
    const response = await fetch('/api/website-previews', { signal: AbortSignal.timeout(5000) });
    if (response.ok) cache = await response.json();
  } catch {}
  for (const panel of panels) {
    const { previewSource, previewFallback, providerLogo } = panel.dataset;
    if (!URL.canParse(previewSource)) continue;
    const page = new URL(previewSource);
    page.hash = '';
    const sources = [...new Set([cache?.[page.href], previewFallback, providerLogo])]
      .filter(url => url && URL.canParse(url) && new URL(url).protocol === 'https:');
    const initials = panel.textContent;
    const next = () => {
      const source = sources.shift();
      if (!source) {
        panel.textContent = initials;
        return;
      }
      const image = new Image();
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.referrerPolicy = 'no-referrer';
      image.style.cssText = 'width:100%;height:100%;border-radius:8px;object-fit:' +
        (source === providerLogo ? 'scale-down' : 'cover');
      image.onerror = next;
      image.src = source;
      panel.replaceChildren(image);
    };
    next();
  }
})();
