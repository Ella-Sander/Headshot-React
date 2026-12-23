import { previewUrl } from './website-preview-url.js';
import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { photographers as staticPhotographers } from './data/photographers.js';
import { buildResearchIndex, comparePhotographerPopularity, hasVerifiedPopularityEvidence, listingImageSource, matchesPhotographerFilters, mergePhotographerUpdate, popularityScore, splitDirectoryResults, verifiedPopularityEvidence, websiteHost } from './directory-utils.js';
import { DIRECTORY_PATH, HOME_HEADING, SPECIALTY_LINKS, photographerInitials, photographerLocation, photographerProfilePath } from './seo.js';
import './research.css';

const PhotographerMap = lazy(() => import('./PhotographerMap.jsx'));

class MapErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Could not render the photographer map:', error);
  }

  render() {
    if (this.state.hasError) {
      return <div className="map-loading-placeholder" role="status">The map could not be loaded. You can still browse the photographer listings below. Reload the page to retry the map.</div>;
    }
    return this.props.children;
  }
}

const Icon = ({ name, size = 18 }) => {
  const paths = {
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    tune: <><path d="M4 7h16M7 12h10m-7 5h4"/><circle cx="8" cy="7" r="1.5"/><circle cx="15" cy="12" r="1.5"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7" fill="currentColor" stroke="none"/></>,
    arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};


const unique = values => [...new Set(values)].filter(Boolean).sort((a, b) => a.localeCompare(b));
const normalizeSetting = value => /^on-location$/i.test(value) ? 'On-location' : value;
const settingsOf = p => (p.settings || []).map(normalizeSetting);
const matchesSelected = (selected, available) => !selected.length || selected.some(value => available.includes(value));
const toggleValue = (values, value) => values.includes(value) ? values.filter(item => item !== value) : [...values, value];
const dollars = (value, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(value));
async function fileToBase64(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function FilterChecks({ title, values, selected, onChange, name }) {
  return <details className="filter-group filter-details">
    <summary className="filter-label">{title}<span className="filter-selected-count">{selected.length || 'All'}</span></summary>
    <fieldset className="filter-check-list"><legend className="sr-only">{title}</legend>{values.map(value => <label className="check-option" key={`${name}-${value}`}><input type="checkbox" checked={selected.includes(value)} onChange={() => onChange(toggleValue(selected, value))}/><span>{value}</span></label>)}</fieldset>
  </details>;
}

function ListingPanelImage({ source, isPreview, isPortfolio, onError }) {
  const imageRef = useRef(null);
  const [resolution, setResolution] = useState(null);
  const [canCover, setCanCover] = useState(false);

  useEffect(() => {
    if (!isPreview || !resolution || !imageRef.current) return;
    const panel = imageRef.current.parentElement;
    const update = () => {
      setCanCover(resolution.width >= panel.clientWidth && resolution.height >= panel.clientHeight);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [resolution, isPreview]);

  return <img ref={imageRef} className={`listing-panel-image${canCover || isPortfolio ? ' cover-preview' : ''}`} src={source} alt=""
    style={resolution ? { '--preview-width': `${resolution.width / resolution.density}px`, '--preview-height': `${resolution.height / resolution.density}px` } : undefined}
    loading="lazy" decoding="async" referrerPolicy="no-referrer"
    onLoad={event => setResolution({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight, density: window.devicePixelRatio || 1 })}
    onError={onError}/>;
}

function PhotographerPreview({ photographer, lens, failedImages, onImageError }) {
  const source = listingImageSource(photographer, failedImages);
  const isPortfolio = photographer.portfolioImages?.some(photo => photo.url === source);
  const isPreview = Boolean(source && !isPortfolio && source === photographer.websitePreviewUrl);
  const isLogo = source && !isPortfolio && !isPreview;
  const monogram = photographerInitials(photographer.name);
  const image = source && <ListingPanelImage key={source} source={source} isPreview={isPreview} isPortfolio={isPortfolio}
    onError={() => onImageError(source)}/>;
  return <div className={`card-image ${source ? (isLogo ? 'fallback-logo-card' : 'website-preview-card') : 'neutral-profile'}`}>
    {lens ? <div className={`lens-aperture${isLogo ? ' lens-aperture-logo' : ''}`}>
      {image || <span className="lens-monogram" aria-hidden="true">{monogram}</span>}
    </div> : image || <span className="neutral-monogram" aria-hidden="true">{monogram}</span>}
    <div className="image-caption"><Icon name="pin" size={12}/>{photographerLocation(photographer.neighborhood, photographer.city)}</div>
  </div>;
}

function lensScrollMetrics(strip) {
  const [first, second] = strip.children;
  const stride = second ? second.offsetLeft - first.offsetLeft : 0;
  const maximum = stride ? Math.max(0, Math.round((strip.scrollWidth - strip.clientWidth) / stride)) : 0;
  return { stride, maximum, position: stride ? Math.min(maximum, Math.max(0, Math.round(strip.scrollLeft / stride))) : 0 };
}

function LensStrip({ children, count }) {
  const stripRef = useRef(null);
  const [focus, setFocus] = useState({ position: 0, maximum: 0 });

  const updateFocus = useCallback(() => {
    const { position, maximum } = lensScrollMetrics(stripRef.current);
    setFocus(current => current.position === position && current.maximum === maximum ? current : { position, maximum });
  }, []);

  useEffect(() => {
    updateFocus();
    const observer = new ResizeObserver(updateFocus);
    observer.observe(stripRef.current);
    return () => observer.disconnect();
  }, [count, updateFocus]);

  const moveFocus = (position, behavior = 'auto') => {
    const strip = stripRef.current;
    const { stride, maximum } = lensScrollMetrics(strip);
    strip.scrollTo({ left: Math.max(0, Math.min(maximum, position)) * stride, behavior });
  };
  const visible = count - focus.maximum;
  const focusLabel = `${focus.position + 1}–${Math.min(count, focus.position + visible)} of ${count}`;

  return <div className="lens-browser">
    {focus.maximum > 0 && <div className="lens-focus-controls">
      <button type="button" aria-label="Focus previous listing" aria-controls="lens-listings" disabled={focus.position === 0}
        onClick={() => moveFocus(focus.position - 1)}><span aria-hidden="true">‹</span></button>
      <label className="lens-focus-ring">
        <span>Focus</span>
        <input type="range" min="0" max={focus.maximum} value={focus.position} aria-valuetext={focusLabel}
          aria-controls="lens-listings" onChange={event => moveFocus(Number(event.target.value), 'instant')}/>
        <span className="lens-focus-position" aria-hidden="true">{focusLabel}</span>
      </label>
      <button type="button" aria-label="Focus next listing" aria-controls="lens-listings" disabled={focus.position === focus.maximum}
        onClick={() => moveFocus(focus.position + 1)}><span aria-hidden="true">›</span></button>
    </div>}
    <div className="cards-grid lens-view" id="lens-listings" ref={stripRef} onScroll={updateFocus} tabIndex={0}
      role="region" aria-label="Scrollable photographer listings">{children}</div>
  </div>;
}

function DirectoryCards({ view, page, count, children }) {
  return view === 'lens'
    ? <LensStrip key={page} count={count}>{children}</LensStrip>
    : <div className={`cards-grid ${view}-view`}>{children}</div>;
}

function App() {
  const [location, setLocation] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [searchText, setSearchText] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [selectedAreas, setSelectedAreas] = useState([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState(() => {
    const specialty = new URLSearchParams(window.location.search).get('specialty');
    return ['Actor headshots', 'Business headshots', 'Personal branding', 'Team headshots'].includes(specialty) ? [specialty] : [];
  });
  const [selectedSettings, setSelectedSettings] = useState([]);
  const [selectedPackages, setSelectedPackages] = useState([]);
  const [maximumPrice, setMaximumPrice] = useState(() => {
    const budget = new URLSearchParams(window.location.search).get('budget') || '';
    return /^\d{1,6}(?:\.\d{1,2})?$/.test(budget) ? budget : '';
  });
  const [minimumImages, setMinimumImages] = useState(0);
  const [retouchedOnly, setRetouchedOnly] = useState(false);
  const [sort, setSort] = useState('Recommended');
  const [currentPage, setCurrentPage] = useState(1);
  const [failedImages, setFailedImages] = useState(() => new Set());
  const [viewMode, setViewMode] = useState('grid');
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('headshot-shortlist') || '[]');
      return Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : [];
    } catch { return []; }
  });
  const [savedOnly, setSavedOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [comparison, setComparison] = useState([]);
  const [submissionReady, setSubmissionReady] = useState(false);
  const [submissionNotificationPending, setSubmissionNotificationPending] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [submissionSending, setSubmissionSending] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previews, setPreviews] = useState({});
  const [approvedPhotographers, setApprovedPhotographers] = useState([]);
  const [photographerUpdates, setPhotographerUpdates] = useState({});
  const [researchEvidence, setResearchEvidence] = useState([]);
  const [directoryDataState, setDirectoryDataState] = useState({ loading: true, errors: [] });
  const [directoryDataAttempt, setDirectoryDataAttempt] = useState(0);
  const comparisonDialog = useRef(null);
  const submissionDialog = useRef(null);

  const researchByHost = useMemo(() => buildResearchIndex(researchEvidence), [researchEvidence]);
  const photographers = useMemo(() => [
    ...staticPhotographers,
    ...approvedPhotographers,
  ].map(profile => {
    const host = websiteHost(profile.source);
    const merged = { ...mergePhotographerUpdate(profile, photographerUpdates[host]) };
    const preview = previewUrl(previews[previewUrl(profile.previewSource || profile.source)]);
    if (preview?.startsWith('https:')) merged.websitePreviewUrl = preview;
    const research = researchByHost[host];
    if (!research) return merged;
    const price = research.pricing?.['starting-price']?.price;
    const currency = research.pricing?.['starting-price']?.currency;
    const verifiedPrice = price?.status === 'verified' && currency?.status === 'verified' &&
      Number.isFinite(Number(price.value)) && currency.value;
    const priceStatus = price?.status || null;
    return {
      ...merged,
      research,
      startingPrice: verifiedPrice ? Number(price.value) : ['ambiguous', 'contact_required', 'unavailable'].includes(priceStatus) ? null : merged.startingPrice,
      startingPriceCurrency: verifiedPrice ? currency.value : merged.startingPriceCurrency || 'USD',
      startingPriceStatus: priceStatus,
    };
  }), [approvedPhotographers, photographerUpdates, researchByHost, previews]);
  const popularityCoverageCount = useMemo(() => photographers.filter(hasVerifiedPopularityEvidence).length, [photographers]);
  const neighborhoodOptions = useMemo(() => unique(photographers.map(p => p.neighborhood)), [photographers]);
  const specialtyOptions = useMemo(() => unique(photographers.flatMap(p => p.specialties)), [photographers]);
  const settingOptions = useMemo(() => unique(photographers.flatMap(settingsOf)), [photographers]);
  const packageOptions = useMemo(() => unique(photographers.flatMap(p => p.packageTypes?.length ? p.packageTypes : p.packages.flatMap(pkg => pkg.kinds))), [photographers]);

  useEffect(() => {
    let active = true;
    const errors = [];
    setDirectoryDataState({ loading: true, errors: [] });
    const requests = [
      {
        path: '/api/website-previews',
        label: 'Website previews',
        isValid: value => value !== null && typeof value === 'object' && !Array.isArray(value),
        update: setPreviews,
      },
      {
        path: '/api/photographers',
        label: 'Approved photographer profiles',
        isValid: Array.isArray,
        update: setApprovedPhotographers,
      },
      {
        path: '/api/photographer-updates',
        label: 'Photographer listing updates',
        isValid: value => value !== null && typeof value === 'object' && !Array.isArray(value),
        update: setPhotographerUpdates,
      },
      {
        path: '/api/photographer-research',
        label: 'Verified pricing and popularity data',
        isValid: Array.isArray,
        update: setResearchEvidence,
      },
    ];
    Promise.all(requests.map(async ({ path, label, isValid, update }) => {
      try {
        const response = await fetch(path, { signal: AbortSignal.timeout(10_000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (!isValid(result)) throw new Error('Unexpected response format');
        if (active) update(result);
      } catch (error) {
        if (!active) return;
        console.error(`Could not load ${label.toLowerCase()}:`, error);
        errors.push(`${label}${error.name === 'TimeoutError' ? ' (request timed out)' : ''}`);
      }
    })).then(() => {
      if (active) setDirectoryDataState({ loading: false, errors });
    });
    return () => { active = false; };
  }, [directoryDataAttempt]);

  const priceIsFiltered = maximumPrice !== '';
  const filtersCount = selectedAreas.length + selectedSpecialties.length + selectedSettings.length + selectedPackages.length + (priceIsFiltered ? 1 : 0) + (minimumImages ? 1 : 0) + (retouchedOnly ? 1 : 0) + (savedOnly ? 1 : 0);

  const priceCeiling = useMemo(() => Math.max(1000, Math.ceil(Math.max(0, ...photographers.flatMap(p => (p.packages || []).map(pkg => Number(pkg.price) || 0))) / 500) * 500), [photographers]);
  const imageCeiling = useMemo(() => Math.max(8, ...photographers.flatMap(p => (p.packages || []).map(pkg => pkg.editedImages || 0))), [photographers]);
  const filters = useMemo(() => ({ search: searchText, areas: selectedAreas, specialties: selectedSpecialties, settings: selectedSettings, packageTypes: selectedPackages, maximumPrice: maximumPrice === '' ? null : Number(maximumPrice), minimumImages: Number(minimumImages), retouchedOnly, savedOnly, favorites }), [searchText, selectedAreas, selectedSpecialties, selectedSettings, selectedPackages, maximumPrice, minimumImages, retouchedOnly, savedOnly, favorites]);

  const results = useMemo(() => {
    let list = photographers.filter(p => matchesPhotographerFilters(p, filters));
    if (sort === 'Recommended') list = [...list].sort(comparePhotographerPopularity);
    if (sort === 'Price: low to high') list = [...list].sort((a, b) => (a.startingPrice ?? Infinity) - (b.startingPrice ?? Infinity));
    if (sort === 'Price: high to low') list = [...list].sort((a, b) => (b.startingPrice ?? -Infinity) - (a.startingPrice ?? -Infinity));
    if (sort === 'Alphabetical') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'Most edited images') list = [...list].sort((a, b) => Math.max(...b.packages.map(pkg => pkg.editedImages)) - Math.max(...a.packages.map(pkg => pkg.editedImages)));
    if (sort === 'Most package options') list = [...list].sort((a, b) => b.packages.length - a.packages.length);
    return list;
  }, [photographers, filters, searchText, selectedAreas, selectedSpecialties, selectedSettings, selectedPackages, maximumPrice, minimumImages, retouchedOnly, sort, savedOnly, favorites, priceIsFiltered]);

  const pageSize = 24;
  const { firstPage, remaining } = useMemo(() => {
    if (sort === 'Recommended' && !filtersCount && !searchText.trim()) {
      const pages = splitDirectoryResults(results, pageSize, failedImages);
      if (pages.firstPage.length) return pages;
    }
    return { firstPage: results.slice(0, pageSize), remaining: results.slice(pageSize) };
  }, [results, failedImages, filtersCount, searchText, sort]);
  const pageCount = 1 + Math.ceil(remaining.length / pageSize);
  const activePage = Math.min(currentPage, pageCount);
  const remainingOffset = Math.max(0, activePage - 2) * pageSize;
  const pageResults = activePage === 1 ? firstPage : remaining.slice(remainingOffset, remainingOffset + pageSize);
  const pageStart = activePage === 1 ? 0 : firstPage.length + remainingOffset;
  const markImageFailed = url => setFailedImages(current => current.has(url) ? current : new Set([...current, url]));

  useEffect(() => { setCurrentPage(1); }, [searchText, selectedAreas, selectedSpecialties, selectedSettings, selectedPackages, maximumPrice, minimumImages, retouchedOnly, sort, savedOnly, favorites]);
  useEffect(() => { if (currentPage > pageCount) setCurrentPage(pageCount); }, [currentPage, pageCount]);

  useEffect(() => {
    const canonical = document.querySelector('link[rel="canonical"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'canonical' }));
    if (!canonical.getAttribute('href')) canonical.href = `https://headshotscout.com${window.location.pathname}`;
  }, []);

  const resetFilters = () => {
    setLocation(''); setSearchText(''); setSelectedAreas([]); setSelectedSpecialties([]); setSelectedSettings([]); setSelectedPackages([]);
    setMaximumPrice(''); setMinimumImages(0); setRetouchedOnly(false); setSavedOnly(false);
  };
  const applyLocationSearch = (query, { scroll = true } = {}) => {
    const value = query.trim();
    setLocation(value);
    setSelectedAreas([]);
    setSearchText(value);
    if (scroll) document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' });
  };
  const toggleCompare = id => setComparison(current => current.includes(id) ? current.filter(item => item !== id) : current.length < 3 ? [...current, id] : current);
  useEffect(() => {
    try { localStorage.setItem('headshot-shortlist', JSON.stringify(favorites)); } catch {}
  }, [favorites]);
  const track = (event) => window.scoutTrack?.(event);
  const compareProfiles = comparison.map(id => photographers.find(p => p.id === id)).filter(Boolean);
  const submitDirectoryProfile = async event => {
    event.preventDefault();
    setSubmissionError('');
    setSubmissionSending(true);
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    delete values.portfolioPhotos;
    values.mediaPermission = values.mediaPermission === 'on';
    try {
      const photoFiles = [...(form.elements.namedItem('portfolioPhotos')?.files || [])];
      if (photoFiles.length > 3) { setSubmissionError('Choose up to three portfolio photos.'); return; }
      const photos = [];
      for (const photo of photoFiles) {
        if (photo.size > 1_000_000 || !['image/png', 'image/jpeg', 'image/webp'].includes(photo.type)) { setSubmissionError('Portfolio photos must be PNG, JPG, or WebP files under 1 MB each.'); return; }
        photos.push({ filename: photo.name, contentType: photo.type, data: await fileToBase64(photo) });
      }
      if (photos.length) values.portfolioPhotos = photos;
      const response = await fetch('/api/profile-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || 'We could not send your submission. Please try again later.');
      }
      setSubmissionNotificationPending(result.confirmation !== 'sent');
      setSubmissionReady(true);
    } catch (error) {
      setSubmissionError(error.message || 'We could not send your submission. Please try again later.');
    } finally {
      setSubmissionSending(false);
    }
  };

  if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') return <main className="directory-not-found"><a className="brand" href="/"><span className="brand-mark">h<span>.</span></span><span className="brand-word">Headshot Scout</span></a><p className="section-kicker">404 · PAGE NOT FOUND</p><h1>This page isn’t in the directory.</h1><p>Search the NYC-area headshot directory or return to all photographers.</p><label className="directory-search"><Icon name="search" size={17}/><input aria-label="Search photographers" value={searchText} onChange={event => setSearchText(event.target.value)} placeholder="Search by photographer, location, or specialty"/></label>{searchText.trim() && <ul>{results.slice(0, 8).map(provider => <li key={provider.id}><a href={provider.source} target="_blank" rel="noopener noreferrer">{provider.name}</a> · {provider.neighborhood}, {provider.city}</li>)}</ul>}<a className="join-button" href="/new-york/headshot-photographers/">Browse all photographers <Icon name="arrow" size={15}/></a></main>;

  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#home" aria-label="Headshot Scout home"><span className="brand-mark">h<span>.</span></span><span className="brand-word">Headshot Scout</span></a>
      <nav className={`top-nav ${mobileMenuOpen ? 'top-nav-open' : ''}`} aria-label="Main navigation"><a href="#directory" onClick={() => setMobileMenuOpen(false)}>Browse photographers</a><a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How it works</a><a href="/guides/nyc-headshot-prices/">Pricing report</a><a href="#for-photographers" onClick={() => { setMobileMenuOpen(false); submissionDialog.current?.showModal(); }}>For photographers</a></nav>
      <div className="top-actions"><button className="saved-nav" onClick={() => { track('shortlist_opened'); setSavedOnly(value => !value); document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' }); }} aria-pressed={savedOnly}><Icon name="heart" size={17}/><span>{savedOnly ? 'Saved only' : 'Saved'}</span>{favorites.length > 0 && <b>{favorites.length}</b>}</button><button className="join-button" onClick={() => submissionDialog.current?.showModal()}>Submit a profile <Icon name="arrow" size={16}/></button><button className="mobile-menu" aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(value => !value)}>{mobileMenuOpen ? <Icon name="close"/> : '☰'}</button></div>
    </header>

    <main id="home">
      <section className="hero editorial-hero search-hero">
        <div className="hero-content">
          <h1>{HOME_HEADING}</h1>
          <p className="hero-copy">Compare NYC photographers, packages, and published prices in one place.</p>
          <form className="search-box" action="/" role="search" onSubmit={event => { event.preventDefault(); applyLocationSearch(location); }}>
            <label className="search-field"><Icon name="search"/><span className="field-wrap"><input type="search" name="q" aria-label="Search by name, specialty, or neighborhood" value={location} onChange={event => setLocation(event.target.value)} placeholder="Name, specialty, or area"/></span></label>
            <button className="search-submit" type="submit" aria-label="Search photographers"><Icon name="arrow" size={19}/><span>Search</span></button>
          </form>
          <nav className="specialty-links" aria-label="Browse by specialty">{SPECIALTY_LINKS.map(([label, slug]) => <a key={slug} href={DIRECTORY_PATH + slug + '/'}>{label}</a>)}</nav>
        </div>
      </section>

      <section className="directory-section search-results-section" id="directory">
        <div className="directory-heading"><h2>Compare photographers</h2><a href={DIRECTORY_PATH + '#browse-by-area'}>Browse by area <Icon name="arrow" size={15}/></a></div>
        <details className="directory-map" onToggle={event => { if (event.currentTarget.open) setMapOpen(true); }}>
          <summary>Explore the map</summary>
          {mapOpen && <MapErrorBoundary><Suspense fallback={<div className="map-loading-placeholder" role="status">Loading New York map?</div>}><PhotographerMap photographers={photographers} onSelectLocation={applyLocationSearch}/></Suspense></MapErrorBoundary>}
        </details>
        <div className="results-layout"><aside className={`filters ${filtersOpen ? 'filters-open' : ''}`} id="photographer-filters" aria-label="Photographer filters"><div className="filter-heading"><strong><Icon name="tune" size={17}/> Refine results {filtersCount > 0 && <span className="filter-count-badge">{filtersCount}</span>}</strong><button type="button" onClick={resetFilters}>Clear all</button></div>
          <div className="filter-group filter-price range-filter"><span className="filter-label">MAXIMUM SESSION / PACKAGE PRICE</span><output>{maximumPrice === '' ? 'Any price' : `Up to ${dollars(maximumPrice)}`}</output><input aria-label="Maximum package price" type="range" min="0" max={priceCeiling} step="25" value={maximumPrice === '' ? priceCeiling : maximumPrice} onChange={event => setMaximumPrice(Number(event.target.value) >= priceCeiling ? '' : event.target.value)}/><small>Set your budget in one step. Unpriced packages stay visible until you set a budget.</small></div>
          <FilterChecks title="NEIGHBORHOOD / AREA" name="area" values={neighborhoodOptions} selected={selectedAreas} onChange={setSelectedAreas}/>
          <FilterChecks title="SPECIALTY" name="specialty" values={specialtyOptions} selected={selectedSpecialties} onChange={setSelectedSpecialties}/>
          <FilterChecks title="SESSION SETTING" name="setting" values={settingOptions} selected={selectedSettings} onChange={setSelectedSettings}/>
          <FilterChecks title="PACKAGE TYPE" name="package" values={packageOptions} selected={selectedPackages} onChange={setSelectedPackages}/>
          <label className="filter-group range-filter"><span className="filter-label">EDITED IMAGES (WHERE LISTED)</span><output>At least {minimumImages}</output><input aria-label="Minimum number of edited images" type="range" min="0" max={imageCeiling} step="1" value={minimumImages} onChange={event => setMinimumImages(Number(event.target.value))}/><label className="check-option retouched-filter"><input type="checkbox" checked={retouchedOnly} onChange={event => setRetouchedOnly(event.target.checked)}/><span>Must explicitly include retouching</span></label><small>Image counts are as described by photographers; an edited-image count alone does not confirm retouching.</small></label>
          <div className="filter-help"><span>i</span><div><strong>Check the source before booking.</strong><p>Rates and package details can change. Ask the photographer to confirm current terms.</p></div></div>
        </aside>

        <div className="results"><p><a href="/guides/nyc-headshot-prices/">Compare verified starting prices and plan your budget</a>{savedOnly && favorites.length > 0 && <> · <button type="button" onClick={() => setFavorites([])}>Clear shortlist</button></>}</p><div className="results-toolbar"><div className="result-count" aria-live="polite" aria-atomic="true"><strong>{results.length ? `${results.length} photographer${results.length === 1 ? '' : 's'} to compare` : 'No matching photographers'}</strong></div><div className="toolbar-actions"><button className="mobile-filter-button" onClick={() => setFiltersOpen(value => !value)} aria-expanded={filtersOpen} aria-controls="photographer-filters"><Icon name="tune" size={16}/> Filters{filtersCount > 0 ? ` (${filtersCount})` : ''}</button><div className="view-toggle" role="group" aria-label="Results view"><button type="button" className={viewMode === 'grid' ? 'active' : ''} aria-label="Grid view" aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')}><span className="grid-view-icon" aria-hidden="true">▦</span></button><button type="button" className={viewMode === 'list' ? 'active' : ''} aria-label="List view" aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')}><span className="list-view-icon" aria-hidden="true">☰</span></button><button type="button" className={`lens-view-button ${viewMode === 'lens' ? 'active' : ''}`} aria-label="Lens view" aria-pressed={viewMode === 'lens'} onClick={() => setViewMode('lens')}><span className="lens-view-icon" aria-hidden="true"/>Lens</button></div><label className="sort-control"><span>Sort</span><select aria-label="Sort results" value={sort} onChange={event => setSort(event.target.value)}><option>Recommended</option><option>Price: low to high</option><option>Price: high to low</option><option>Alphabetical</option><option>Most edited images</option><option>Most package options</option></select></label></div></div>
          {directoryDataState.loading
            ? <p className="sr-only" role="status">Loading approved profiles and verified price information…</p>
            : directoryDataState.errors.length > 0 && <div className="directory-data-notice directory-data-error" role="alert">
              <p>Some live directory details could not be loaded: {directoryDataState.errors.join(', ')}. The base photographer directory is still available.</p>
              <button type="button" onClick={() => setDirectoryDataAttempt(attempt => attempt + 1)}>Retry loading</button>
            </div>}
          {pageResults.length ? <DirectoryCards view={viewMode} page={activePage} count={pageResults.length}>{pageResults.map(p => {
            const matching = p.packages.filter(pkg => {
              const unknown = pkg.price === null || pkg.price === undefined;
              const budgetMatches = unknown ? !priceIsFiltered : (maximumPrice === '' || pkg.price <= Number(maximumPrice));
              const packageRetouch = p.includesRetouched ?? pkg.includesRetouched ?? null;
              const availablePackageTypes = p.packageTypes?.length ? p.packageTypes : pkg.kinds;
              return budgetMatches && pkg.editedImages >= minimumImages && matchesSelected(selectedPackages, availablePackageTypes) && (!retouchedOnly || packageRetouch);
            }).sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
            const shown = matching[0] || p.featuredPackage;
            const compareSelected = comparison.includes(p.id);
            const priceEvidence = p.research?.pricing?.['starting-price']?.price;
            const popularity = popularityScore(p);
            const popularityEvidence = verifiedPopularityEvidence(p);
            return <article className="photographer-card editorial-card" key={p.id}>
              <PhotographerPreview photographer={p} lens={viewMode === 'lens'} failedImages={failedImages} onImageError={markImageFailed}/>
              <div className="card-body"><div className="card-title-row"><div><h3><a href={photographerProfilePath(p)}>{p.name}</a></h3><span className="studio-name">{p.subtitle}</span></div><button type="button" className={`favorite-button inline-favorite ${favorites.includes(p.id) ? 'favorited' : ''}`} aria-label={`${favorites.includes(p.id) ? 'Remove' : 'Save'} ${p.name}`} aria-pressed={favorites.includes(p.id)} onClick={() => { setFavorites(current => toggleValue(current, p.id)); track(favorites.includes(p.id) ? 'shortlist_removed' : 'shortlist_saved'); }}><Icon name="heart" size={18}/></button></div>
                <div className="price"><strong>{p.startingPrice == null ? p.startingPriceStatus === 'ambiguous' ? 'Price unclear' : 'Contact for pricing' : dollars(p.startingPrice, p.startingPriceCurrency || 'USD')}</strong><span>{p.startingPrice == null ? '' : 'Starting at'}</span>{p.startingPrice != null && !priceEvidence?.verifiedAt && <small>{p.pricingResearch?.verifiedAt ? "Checked " + p.pricingResearch.verifiedAt : "Undated · confirm rate"}</small>}{priceEvidence?.status === 'verified' && priceEvidence.sourceUrl && <a className="pricing-source" href={priceEvidence.sourceUrl} target="_blank" rel="noopener noreferrer">Verified {priceEvidence.verifiedAt} ↗</a>}</div>
                <div className="card-tags">{p.specialties.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}{popularity !== null
                  ? <span className="popularity-score" title="Score combines verified reviews, public social audience, and public engagement; reviews carry 85% of the possible weight">Popularity score {Math.round(popularity)}</span>
                  : <span className="popularity-unranked" title="No attributable, verified customer review or public social metric is available">Unranked: no verified popularity data</span>}</div>{popularityEvidence.length > 0 && <div className="popularity-evidence">{popularityEvidence.map(source => {
                  const reviews = source.metrics.review_count == null ? null : `${source.metrics.review_count} reviews${source.metrics.rating == null ? '' : ` · ${source.metrics.rating}/5`}`;
                  const audience = source.metrics.followers == null ? null : `${Number(source.metrics.followers).toLocaleString()} followers`;
                  const activity = source.metrics.talking_about_this == null ? null : `${Number(source.metrics.talking_about_this).toLocaleString()} talking about this`;
                  const details = [reviews, audience, activity].filter(Boolean).join(' · ');
                  return <a key={`${source.source}-${source.sourceUrl}`} href={source.sourceUrl || undefined} target={source.sourceUrl ? '_blank' : undefined} rel={source.sourceUrl ? 'noopener noreferrer' : undefined} title={`${source.source} popularity evidence${source.verifiedAt ? `, checked ${source.verifiedAt}` : ''}`}>{source.source}: {details}{source.verifiedAt ? ` · ${source.verifiedAt}` : ''}{source.sourceUrl ? ' ↗' : ''}</a>;
                })}</div>}{p.packageTypes?.length > 0 && <div className="package-type-tags"><span>Package type</span>{p.packageTypes.map(type => <b key={type}>{type}</b>)}</div>}
                {p.instagramUrl && <a className="instagram-link" href={p.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.name}'s Instagram profile`}><Icon name="instagram" size={14}/><span>Instagram</span><span aria-hidden="true">↗</span></a>}
                <div className="package-preview"><div><span className="package-name">{shown.name}</span><span className="package-detail">{shown.summary}</span></div><strong>{shown.price == null ? 'Quote' : dollars(shown.price, shown.currency || 'USD')}</strong></div>
                <div className="card-meta"><span>{settingsOf(p).join(' · ')}</span><span>{shown.editedImages ? `${shown.editedImages} edited image${shown.editedImages === 1 ? '' : 's'} listed` : shown.includesRetouched === true || p.includesRetouched === true ? 'Retouching included' : p.includesRetouched === false ? 'Retouching not included' : 'Image count not listed'}</span></div>
                <div className="card-footer"><div className="listing-links"><a className="view-button" href={photographerProfilePath(p)}>View profile <Icon name="arrow" size={15}/></a>{p.sourceUnavailable ? <span>Website unavailable</span> : <a className="listing-website" href={p.source} target="_blank" rel="noopener noreferrer">Official website</a>}</div></div>
                <div className="card-actions-row"><label className={`compare-option ${comparison.length >= 3 && !compareSelected ? 'limit-reached' : ''}`}><input type="checkbox" checked={compareSelected} disabled={comparison.length >= 3 && !compareSelected} onChange={() => toggleCompare(p.id)}/><span>Compare</span></label><span className="listing-date">{priceEvidence?.status === 'verified' ? 'Price checked ' + priceEvidence.verifiedAt : p.pricingResearch?.verifiedAt ? 'Price checked ' + p.pricingResearch.verifiedAt : 'Confirm details at source'}</span></div>
              </div>
            </article>;
          })}</DirectoryCards> : <div className="empty-state"><span>0</span><h3>No profiles match those filters.</h3><p>Clear a filter or broaden your search to explore the full New York City directory.</p><button type="button" onClick={resetFilters}>Clear filters <Icon name="arrow" size={15}/></button></div>}
          {results.length > 0 && <nav className="pagination" aria-label="Photographer results pages"><span className="pagination-summary">{pageResults.length ? `Showing ${pageStart + 1}–${pageStart + pageResults.length} of ${results.length}` : `${results.length} matching listings on later pages`}</span><div className="pagination-controls"><button type="button" className="page-button page-direction" onClick={() => setCurrentPage(page => Math.max(1, page - 1))} disabled={activePage === 1} aria-label="Previous page">‹ <span>Previous</span></button>{Array.from({ length: pageCount }, (_, index) => index + 1).map(page => <button type="button" key={page} className={`page-button ${activePage === page ? 'current' : ''}`} aria-label={`Page ${page}`} aria-current={activePage === page ? 'page' : undefined} onClick={() => setCurrentPage(page)}>{page}</button>)}<button type="button" className="page-button page-direction" onClick={() => setCurrentPage(page => Math.min(pageCount, page + 1))} disabled={activePage === pageCount} aria-label="Next page"><span>Next</span> ›</button></div></nav>}
          <div className="results-footnote">{sort === 'Recommended' ? `Score weights: review volume 65% (log-scaled to 250), review rating 20% (adjusted toward 4.2/5 with 50 pseudo-reviews), public followers 10%, and public engagement 5% (both log-scaled and capped). Missing signals add no points; unranked listings sort by name. Verified evidence covers ${popularityCoverageCount} of ${photographers.length} profiles, so use source links to assess the partial ranking.` : 'Headshot Scout is a discovery and comparison directory. Photographer information is summarized from public pages and directories; confirm current details directly.'}</div>
        </div></div>
      </section>

      <section className="how-section" id="how-it-works"><div className="how-intro"><div className="section-kicker">HOW THE DIRECTORY WORKS</div><h2>A clearer way<br/>to <em>find your fit.</em></h2><p>Headshot Scout helps you compare the publicly available details before you visit a photographer’s own site.</p></div><div className="how-steps"><div className="step"><span className="step-number">01</span><div><h3>Start with your specialty and area</h3><p>Search actors, business portraits, branding, team sessions, or a NYC neighborhood.</p></div><span className="step-icon">01</span></div><div className="step"><span className="step-number">02</span><div><h3>Compare packages and prices</h3><p>Filter by listed rates and deliverables. Quote-only listings remain visible when you have not set a budget.</p></div><span className="step-icon">02</span></div><div className="step"><span className="step-number">03</span><div><h3>Visit the photographer’s website</h3><p>Confirm the latest pricing, image usage, scheduling, and package details with the provider.</p></div><span className="step-icon">03</span></div></div></section>

      <section className="cta-section" id="for-photographers"><div><span className="section-kicker">FOR NYC HEADSHOT PHOTOGRAPHERS</span><h2>Put your work<br/><em>in the right frame.</em></h2><p>Suggest a profile for the directory. Submissions need review before publication.</p></div><button type="button" className="cta-button" onClick={() => submissionDialog.current?.showModal()}>Suggest your profile <Icon name="arrow" size={16}/></button><span className="cta-stamp">HEADSHOT<br/>SCOUT <b>✳</b></span></section>
    </main>

    {comparison.length > 0 && <div className="compare-dock" role="region" aria-label="Photographer comparison"><span><strong>{comparison.length} of 3</strong> selected to compare</span><div><button type="button" onClick={() => setComparison([])}>Clear</button><button type="button" className="compare-open-button" disabled={comparison.length < 2} onClick={() => { comparisonDialog.current?.showModal(); track('comparison_opened'); }}>Compare profiles <Icon name="arrow" size={15}/></button></div></div>}

    <dialog ref={comparisonDialog} className="product-dialog compare-dialog" aria-labelledby="compare-heading"><div className="dialog-head"><div><span className="section-kicker">SIDE BY SIDE</span><h2 id="compare-heading">Compare photographers</h2></div><button className="dialog-close" aria-label="Close comparison" onClick={() => comparisonDialog.current?.close()}><Icon name="close"/></button></div>{compareProfiles.length < 2 ? <p>Select at least two profiles to compare.</p> : <div className="compare-table-wrap"><table className="compare-table"><thead><tr><th scope="col">Details</th>{compareProfiles.map(p => <th scope="col" key={p.id}>{p.name}</th>)}</tr></thead><tbody><tr><th scope="row">Area</th>{compareProfiles.map(p => <td key={p.id}>{photographerLocation(p.neighborhood, p.city)}</td>)}</tr><tr><th scope="row">Specialty</th>{compareProfiles.map(p => <td key={p.id}>{p.specialties.join(', ')}</td>)}</tr><tr><th scope="row">Starting price</th>{compareProfiles.map(p => <td key={p.id}>{p.startingPrice == null ? 'Not listed' : dollars(p.startingPrice, p.startingPriceCurrency || 'USD')}</td>)}</tr><tr><th scope="row">Session setting</th>{compareProfiles.map(p => <td key={p.id}>{p.settings.join(', ')}</td>)}</tr><tr><th scope="row">Packages</th>{compareProfiles.map(p => <td key={p.id}>{p.packages.map(pkg => `${pkg.name}: ${pkg.price == null ? 'quote' : dollars(pkg.price)} · ${pkg.summary}`).join('\n\n')}</td>)}</tr><tr><th scope="row">Website</th>{compareProfiles.map(p => <td key={p.id}><a href={p.source} target="_blank" rel="noopener noreferrer">Visit photographer site ↗</a></td>)}</tr></tbody></table></div>}<div className="dialog-footer"><button type="button" className="join-button" onClick={() => comparisonDialog.current?.close()}>Done</button></div></dialog>

    <dialog ref={submissionDialog} className="product-dialog submission-dialog" aria-labelledby="submission-heading" onClose={() => { setSubmissionReady(false); setSubmissionError(''); setSubmissionNotificationPending(false); }}><div className="dialog-head"><div><span className="section-kicker">PHOTOGRAPHER SUBMISSION</span><h2 id="submission-heading">Suggest a profile</h2></div><button className="dialog-close" aria-label="Close submission form" onClick={() => submissionDialog.current?.close()}><Icon name="close"/></button></div>{submissionReady ? <div className="submission-status"><strong>Submission saved for review.</strong><p>{submissionNotificationPending ? 'Your profile is saved, but we could not send the confirmation email.' : 'Thanks. We sent a confirmation to your contact email. Your profile details were sent to Headshot Scout for review before publication.'}</p><button className="join-button" type="button" onClick={() => submissionDialog.current?.close()}>Close</button></div> : <form className="submission-form" onSubmit={submitDirectoryProfile}><p>Share public listing details for an NYC headshot photography service. Submissions need review before they can appear in the directory.</p><p className="submission-help">Questions, corrections, or need help? Email <a href="mailto:headshotscout.support@gmail.com">headshotscout.support@gmail.com</a>.</p><label>Photographer or studio name<input name="name" required autoComplete="organization"/></label><label>Website URL<input name="website" type="url" placeholder="https://" aria-describedby="submission-preview-help" required/><small id="submission-preview-help">An official website lets readers see your work and check current details.</small></label><label>Instagram handle (optional)<input name="instagram" type="text" placeholder="@yourstudio" autoComplete="off"/></label><label>Contact email<input name="email" type="email" required autoComplete="email"/></label><div className="submission-form-row"><label>Neighborhood<input name="area" placeholder="e.g. Astoria" required/></label><label>Starting price (optional)<input name="price" type="number" min="0" step="0.01" placeholder="Not listed"/></label></div><label>Photography services and specialties<textarea name="specialty" rows="2" maxLength="1000" placeholder="Describe your services, including specialties like actor, corporate, or team headshots." required/></label><label>Package type (optional)<input name="packageType" type="text" maxLength="200" placeholder="Actor, corporate, branding, team"/></label><label>Session setting (optional)<select name="sessionSetting" defaultValue=""><option value="">Not specified</option><option>Studio</option><option>On-location</option><option>Studio + on-location</option></select></label><label>Retouched images included?<select name="includesRetouched" defaultValue=""><option value="">Not specified</option><option value="yes">Yes</option><option value="no">No</option></select></label><label className="submission-logo-field">Portfolio photos <span>(optional, up to 3)</span><input name="portfolioPhotos" type="file" accept="image/png,image/jpeg,image/webp" multiple/><small>Approved photos can appear on your listing and profile. PNG, JPG, or WebP, up to 1 MB each.</small></label><label className="check-option"><input name="mediaPermission" type="checkbox"/> I have permission to authorize Headshot Scout to display any images I submit.</label>{submissionError && <p className="submission-notice" role="alert">{submissionError}</p>}<p className="submission-notice">Your submission will be emailed to Headshot Scout for review. It will not be published automatically.</p><button className="join-button" type="submit" disabled={submissionSending}>{submissionSending ? 'Sending…' : 'Submit profile'} <Icon name="arrow" size={15}/></button></form>}</dialog>

    <footer className="footer"><a className="brand footer-brand" href="#home"><span className="brand-mark">h<span>.</span></span><span className="brand-word">Headshot Scout</span></a><span>NYC headshot photographer directory.</span><div><a href="#directory">Browse photographers</a><a href="/new-york/headshot-photographers/">Directory pages</a><a href="#for-photographers" onClick={event => { event.preventDefault(); submissionDialog.current?.showModal(); }}>Suggest a profile</a><a href="/guides/nyc-headshot-prices/">NYC pricing report</a><a href="/guides/actor-headshots/">Actor headshot guide</a><a href="/about/">About</a><a href="/methodology/">Methodology</a><a href="/contact/">Contact &amp; corrections</a><a href="/privacy/">Privacy &amp; ad choices</a><a href="/disclosure/">Affiliate disclosure</a><a href="/terms/">Terms</a></div><small>© 2026 Headshot Scout. Photographer details are summarized for comparison and may change.</small></footer>
  </div>;
}

export default App;
