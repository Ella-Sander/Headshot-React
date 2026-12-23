export const config = {
  placements: {
    '/guides/actor-headshots/': { id: 'actor', network: 'infolinks', frequency: 1 },
    '/guides/nyc-headshot-prices/': { id: 'pricing', network: 'mediaNet', frequency: 1 },
  },
  networks: {
    adsense: { enabled: false, client: '', slots: {} },
    infolinks: { enabled: true, pid: 3450977, wsid: 0 },
    mediaNet: { enabled: false, cid: '', units: {}, render: null },
  },
  affiliates: { enabled: false, offers: [] },
};

export function choose(settings, path, random = Math.random()) {
  const placement = settings.placements[path];
  if (!placement || !(random < placement.frequency && placement.frequency <= 1)) return;
  const { network, id } = placement;
  const provider = settings.networks[network];
  const affiliate = settings.affiliates.enabled && settings.affiliates.offers.find(item =>
    item.placements.includes(id) && item.label?.trim() && item.category &&
    URL.canParse(item.url) && new URL(item.url).protocol === 'https:');
  const ready = provider?.enabled && (
    network === 'adsense' ? /^ca-pub-\d{16}$/.test(provider.client) && /^\d+$/.test(provider.slots[id]) :
    network === 'infolinks' ? Number.isSafeInteger(provider.pid) && provider.pid > 0 &&
      Number.isSafeInteger(provider.wsid) && provider.wsid >= 0 :
    network === 'mediaNet' ? provider.cid && provider.units[id] && typeof provider.render === 'function' :
    typeof provider.render === 'function');
  if (affiliate || ready) return { id, network, provider: ready ? provider : null, affiliate };
}

function loadScript(src, failed, crossOrigin = false) {
  const script = document.createElement('script');
  if (crossOrigin) script.crossOrigin = 'anonymous';
  script.async = true;
  script.onerror = failed;
  script.src = src;
  document.head.append(script);
}

function renderNetwork({ network, id, provider: p }, box, done) {
  if (network === 'adsense') {
    const unit = document.createElement('ins');
    unit.className = 'adsbygoogle';
    unit.style.cssText = 'display:inline-block;width:300px;height:250px';
    unit.dataset.adClient = p.client;
    unit.dataset.adSlot = p.slots[id];
    const observer = new MutationObserver(() => {
      if (unit.dataset.adStatus) {
        observer.disconnect();
        done(unit.dataset.adStatus === 'filled');
      }
    });
    observer.observe(unit, { attributes: true, attributeFilter: ['data-ad-status'] });
    box.append(unit);
    loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + p.client, () => done(false), true);
    (window.adsbygoogle ||= []).push({});
    return;
  }
  // Account-specific inline tags must report fill or no-fill explicitly.
  return p.render(box, done, id, p);
}

export function mount(choice, consent = {}) {
  const { id, network, provider, affiliate } = choice;
  const panel = document.getElementById('guide-resource');
  if (!panel) return;
  const original = [...panel.childNodes];
  const track = (event, extra) => window.scoutTrack?.(event, { placement: id, ...extra });
  function fallback() {
    if (!affiliate) return panel.replaceChildren(...original);
    const link = document.createElement('a');
    link.textContent = affiliate.label;
    link.href = affiliate.url;
    link.rel = 'sponsored nofollow noreferrer';
    link.onclick = () => track('affiliate_click', { category: affiliate.category });
    panel.replaceChildren('Affiliate link · We may earn a commission if you buy. ', link);
    track('affiliate_render', { category: affiliate.category });
  }
  const allowed = () => provider && consent[network] === true &&
    (network === 'infolinks' || panel.clientWidth >= 324);
  if (!allowed()) return affiliate ? fallback() : undefined;

  // Infolinks manages the page. Script delivery does not confirm an ad fill.
  if (network === 'infolinks') {
    const src = 'https://resources.infolinks.com/js/infolinks_main.js';
    if (document.querySelector('script[src*="resources.infolinks.com/js/infolinks_main.js"]')) return;
    window.infolinks_pid = provider.pid;
    window.infolinks_wsid = provider.wsid;
    track('ad_request', { network });
    loadScript(src, () => {
      track('ad_script_error', { network });
      fallback();
    });
    return;
  }

  const box = document.createElement('div');
  box.id = 'scout-' + id;
  box.style.cssText = 'width:300px;height:250px;margin:auto';
  panel.replaceChildren('Advertisement', box);
  let settled = false;
  const done = filled => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    track(filled ? 'ad_filled' : 'ad_unfilled', { network });
    if (!filled) fallback();
  };
  const timer = setTimeout(() => done(false), 10000);
  track('ad_request', { network });
  try {
    Promise.resolve(renderNetwork(choice, box, done)).catch(() => done(false));
  } catch { done(false); }
}

const key = 'scout-infolinks-v1';
const lifetime = 180 * 86400000;

export function parsePreference(raw, now = Date.now()) {
  try {
    const { allowed, time } = JSON.parse(raw);
    if (typeof allowed === 'boolean' && Number.isSafeInteger(time) &&
        time <= now && now - time < lifetime) return { allowed, time };
  } catch {}
  return null;
}

function readPreference() {
  try { return parsePreference(localStorage.getItem(key)); }
  catch { return null; }
}

async function initialize() {
  const choice = choose(config, location.pathname);
  const panel = document.getElementById('ad-choices');
  if (!panel || !config.networks.infolinks.enabled) {
    if (choice) mount(choice);
    return;
  }
  panel.innerHTML = `<h2>Advertising choices</h2>
    <p>Allow Infolinks and its advertising partners to use cookies, device identifiers, your IP address and browsing activity to personalize and measure ads on the actor guide? You can use the whole site without ads.</p>
    <p>We remember your choice on this browser for 180 days. Change it here or in <a href="/privacy/#ad-choices">Privacy</a> at any time. <a href="https://www.infolinks.com/privacy-policy/" rel="noreferrer">Infolinks privacy policy</a></p>
    <div style="display:flex;gap:12px;flex-wrap:wrap">
      <button type="button" disabled>Allow Infolinks ads</button>
      <button type="button">Reject ads</button>
    </div><p role="status">Ads are off while we check availability.</p>`;
  const [accept, reject] = panel.querySelectorAll('button');
  const status = panel.querySelector('[role=status]');
  for (const button of [accept, reject]) {
    button.style.cssText = 'padding:12px 16px;border:1px solid #264b3b;background:white;color:#264b3b;border-radius:6px;font:inherit;cursor:pointer';
  }
  const reload = () => location.reload();
  let eligible = false;
  let changed = false;
  function save(allowed) {
    if (allowed && !eligible) return;
    changed = true;
    try {
      localStorage.setItem(key, JSON.stringify({ allowed, time: Date.now() }));
      if (readPreference()?.allowed !== allowed) throw Error();
      reload();
    } catch {
      status.textContent = 'Your browser could not save this choice. Clear site data to remove saved permissions.';
      if (!allowed && window.infolinks_pid) location.replace('/privacy/#ad-choices');
    }
  }
  accept.onclick = () => save(true);
  reject.onclick = () => save(false);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) reload();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) reload(); });
  try {
    const response = await fetch('/api/ad-eligibility', { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    eligible = response.ok && (await response.json()).eligible === true &&
      navigator.globalPrivacyControl !== true && navigator.doNotTrack !== '1';
  } catch {}
  if (changed) return;
  const preference = readPreference();
  const allowed = eligible && preference?.allowed === true;
  accept.disabled = !eligible;
  status.textContent = !eligible ? 'Ads are blocked by your privacy settings or region, or eligibility could not be verified.' :
    allowed ? 'Infolinks ads are allowed. Reject ads to withdraw permission.' :
    preference ? 'You rejected ads.' : 'Ads are off unless you allow them.';
  if (preference) {
    const expire = () => {
      const remaining = preference.time + lifetime - Date.now();
      if (remaining <= 0) reload();
      else setTimeout(expire, Math.min(remaining, 86400000));
    };
    expire();
  }
  if (choice) mount(choice, { infolinks: allowed });
}

if (typeof document !== 'undefined') initialize();
