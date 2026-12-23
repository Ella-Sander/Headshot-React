import { useEffect, useMemo, useRef, useState } from 'react';
import { nycAreaLocations } from './data/nyc-area-locations.js';

const NEW_YORK = [40.7128, -74.006];
const norm = value => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const nycAreas = nycAreaLocations.map(area => ({ ...area, normalized: norm(area.name) }));
const neighborhoodAliases = {
  'midtown manhattan': ['midtown'],
  'times square': ['midtown times square'],
  'theatre district': ['midtown times square'],
  'garment district': ['midtown times square'],
  'financial district': ['financial district battery park city'],
  'downtown brooklyn': ['downtown brooklyn dumbo boerum hill'],
  'long island city': ['long island city hunters point'],
  flatiron: ['midtown south flatiron union square'],
  nomad: ['midtown south flatiron union square'],
  'industry city': ['sunset park'],
  'throggs neck': ['throgs neck schuylerville'],
};
const boroughCoordinates = Object.entries(nycAreaLocations.reduce((groups, area) => {
  (groups[area.borough] ||= []).push(area.coordinates);
  return groups;
}, {})).map(([borough, coordinates]) => [borough, [coordinates.reduce((sum, point) => sum + point[1], 0) / coordinates.length,
  coordinates.reduce((sum, point) => sum + point[0], 0) / coordinates.length]]);

function locationCoordinates(profile) {
  const coordinates = profile.coordinates || profile.locationCoordinates || {};
  const lat = Number(profile.latitude ?? profile.lat ?? coordinates.latitude ?? (Array.isArray(coordinates) ? coordinates[1] : undefined));
  const lng = Number(profile.longitude ?? profile.lon ?? coordinates.longitude ?? coordinates.lon ?? (Array.isArray(coordinates) ? coordinates[0] : undefined));
  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return [lat, lng];

  const city = norm(profile.city);
  const neighborhood = norm(profile.neighborhood || profile.area);
  if (city === 'new york city' || city === 'new york ny') return NEW_YORK;
  const aliases = neighborhoodAliases[neighborhood];
  let matches = neighborhood
    ? nycAreas.filter(area => aliases
      ? aliases.some(alias => area.normalized.includes(alias))
      : area.normalized === neighborhood || area.normalized.includes(neighborhood) || neighborhood.includes(area.normalized))
    : [];
  if (!matches.length && neighborhood) {
    const terms = neighborhood.split(' ').filter(term => term.length > 2 && !['east', 'west', 'north', 'south', 'the'].includes(term));
    let bestScore = 0;
    for (const area of nycAreas) {
      const score = terms.reduce((total, term) => total + (area.normalized.includes(term) ? term.length : 0), 0);
      if (score > bestScore) { bestScore = score; matches = [area]; }
      else if (score && score === bestScore) matches.push(area);
    }
  }
  if (matches.length) {
    return [matches.reduce((sum, area) => sum + area.coordinates[1], 0) / matches.length,
      matches.reduce((sum, area) => sum + area.coordinates[0], 0) / matches.length];
  }
  if (city === 'new york' || city === 'new york city') return NEW_YORK;
  const borough = boroughCoordinates.find(([name]) => norm(name) === city);
  if (borough) return borough[1];
  return null;
}

function groupLocations(photographers) {
  const grouped = new Map();
  for (const photographer of photographers) {
    const label = photographer.neighborhood?.trim() || photographer.area?.trim() || photographer.city?.trim();
    const coordinates = locationCoordinates(photographer);
    if (!label || !coordinates) continue;
    const key = `${norm(photographer.country || photographer.countryCode || photographer.country_code)}|${norm(photographer.city)}|${norm(label)}`;
    const existing = grouped.get(key) || { key, label, city: photographer.city, coordinates: [0, 0], coordinateCount: 0, count: 0 };
    existing.coordinates[0] += coordinates[0];
    existing.coordinates[1] += coordinates[1];
    existing.coordinateCount += 1;
    existing.count += 1;
    grouped.set(key, existing);
  }
  return [...grouped.values()].map(location => ({ ...location, coordinates: [location.coordinates[0] / location.coordinateCount, location.coordinates[1] / location.coordinateCount] }));
}

export default function PhotographerMap({ photographers = [], onSelectLocation }) {
  const canvas = useRef(null);
  const leafletMap = useRef(null);
  const markerLayer = useRef(null);
  const onSelectRef = useRef(onSelectLocation);
  const [mapInstance, setMapInstance] = useState(null);
  const [status, setStatus] = useState('loading');
  const locations = useMemo(() => groupLocations(Array.isArray(photographers) ? photographers : []), [photographers]);
  onSelectRef.current = onSelectLocation;

  useEffect(() => {
    let disposed = false;
    let resizeObserver;
    let map;

    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([leafletModule]) => {
      if (disposed || !canvas.current) return;
      const L = leafletModule.default || leafletModule;
      map = L.map(canvas.current, {
        center: NEW_YORK,
        zoom: 11,
        minZoom: 3,
        maxZoom: 19,
        scrollWheelZoom: false,
        zoomControl: false,
        attributionControl: true,
        preferCanvas: true,
      });
      L.control.zoom({ position: 'bottomright' }).addTo(map);
      markerLayer.current = L.layerGroup().addTo(map);
      setMapInstance(map);

      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        keepBuffer: 1,
        updateWhenIdle: true,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      tiles.on('load', () => { if (!disposed) setStatus('ready'); });
      tiles.on('tileerror', () => { if (!disposed) setStatus(current => current === 'ready' ? current : 'tile-error'); });
      map.on('click', () => map.scrollWheelZoom.enable());
      map.on('mouseout', () => map.scrollWheelZoom.disable());
      leafletMap.current = map;
      resizeObserver = new ResizeObserver(() => map.invalidateSize({ pan: false }));
      resizeObserver.observe(canvas.current);
      setStatus('loading');
    }).catch(() => { if (!disposed) setStatus('error'); });

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      markerLayer.current?.clearLayers();
      markerLayer.current = null;
      leafletMap.current?.remove();
      leafletMap.current = null;
      setMapInstance(null);
    };
  }, []);

  useEffect(() => {
    const map = mapInstance;
    const layer = markerLayer.current;
    if (!map || !layer) return;
    import('leaflet').then(module => {
      if (leafletMap.current !== map) return;
      const L = module.default || module;
      layer.clearLayers();
      for (const location of locations) {
        const tooltip = document.createElement('span');
        tooltip.textContent = `${location.label} · ${location.count} photographer${location.count === 1 ? '' : 's'}`;
        const icon = L.divIcon({
          className: 'photographer-leaflet-icon',
          html: `<span class="photographer-map-marker"><span>${location.count}</span></span>`,
          iconSize: [34, 42],
          iconAnchor: [17, 40],
          tooltipAnchor: [0, -36],
        });
        L.marker(location.coordinates, { icon, title: `${location.label}: ${location.count} photographer${location.count === 1 ? '' : 's'}`, keyboard: true })
          .bindTooltip(tooltip, { direction: 'top', className: 'photographer-map-tooltip' })
          .on('click', () => onSelectRef.current?.(location.label))
          .addTo(layer);
      }
    });
  }, [locations, mapInstance]);

  return <section className="photographer-map" aria-label="Interactive map of photographer locations">
    <div className="map-heading"><div><span className="map-kicker">FIND PHOTOGRAPHERS</span><strong>{locations.length ? `${locations.length} NYC locations` : 'Photographers in New York City'}</strong></div><span className="map-heading-note">NEW YORK CITY</span></div>
    <div className="leaflet-map-frame">
      <div className="leaflet-map-canvas" ref={canvas} aria-label="OpenStreetMap of New York City with photographer locations" />
      {status === 'loading' && <div className="map-status" role="status">Loading New York map…</div>}
      {status === 'error' && <div className="map-status map-status-error" role="status">Map could not load. Check your connection and refresh.</div>}
      {status === 'tile-error' && <div className="map-status map-status-error" role="status">Map tiles are temporarily unavailable.</div>}
      {!locations.length && <div className="map-empty-note">No mappable photographer locations yet.</div>}
    </div>
    <div className="map-footer"><span><i/> Select a numbered pin to filter photographers</span><small>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></small></div>
  </section>;
}
