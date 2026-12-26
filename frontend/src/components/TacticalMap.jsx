import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2, Minus, Plus } from 'lucide-react';
import {
  DEPOT_CENTER,
  SAFE_ZONES,
  getFulfillmentPct,
  getStatusMeta,
  kmRadiusToMeters,
  kmToLatLng,
} from '../utils/coordinates';

export function TacticalMap({
  sectors,
  routes,
  threats,
  vehicles,
  currentPlan,
  selectedSectorId,
  onSelectSector,
  showThreatOverlay = true,
  threatRadiusScale = 1,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const overlayLayerRef = useRef(null);
  const vehicleLayerRef = useRef(null);
  const tileLayerRef = useRef(null);

  const [layerMode, setLayerMode] = useState('tactical'); // 'tactical' | 'grid' | 'contrast'
  const [zoomLevel, setZoomLevel] = useState(12);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [DEPOT_CENTER.lat, DEPOT_CENTER.lng],
      zoom: 12,
      minZoom: 10,
      maxZoom: 16,
      zoomControl: false,
      attributionControl: false,
    });

    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      opacity: 0.85,
    }).addTo(map);

    map.on('zoomend', () => setZoomLevel(map.getZoom()));

    const group = L.layerGroup().addTo(map);
    const vehicleGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayLayerRef.current = group;
    vehicleLayerRef.current = vehicleGroup;
    tileLayerRef.current = tiles;

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      overlayLayerRef.current = null;
      vehicleLayerRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setOpacity(layerMode === 'grid' ? 0.25 : layerMode === 'contrast' ? 0.95 : 0.82);
  }, [layerMode]);

  useEffect(() => {
    const group = overlayLayerRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Safe Zones (Sage dashed rings)
    SAFE_ZONES.forEach((sz) => {
      const center = kmToLatLng(sz.center);
      L.circle(center, {
        radius: kmRadiusToMeters(sz.radius_km),
        color: '#82977D',
        weight: 1.5,
        dashArray: '6 5',
        fillColor: '#82977D',
        fillOpacity: 0.1,
      })
        .bindTooltip(
          `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px">
             <strong style="color:#82977D">${sz.name}</strong><br/>
             ${sz.subtitle}<br/>Simulated Cap: ${sz.capacity.toLocaleString()}
           </div>`,
          { sticky: true, className: 're-leaflet-tooltip' }
        )
        .addTo(group);
    });

    // 2. Threat Perimeters (Critical Red dashed circles)
    if (showThreatOverlay) {
      threats.forEach((t) => {
        if (!t.active) return;
        const center = kmToLatLng(t.center);
        const effRadius = Number((t.radius_km * threatRadiusScale).toFixed(2));

        L.circle(center, {
          radius: kmRadiusToMeters(effRadius),
          color: '#C94C4C',
          weight: 2,
          dashArray: '7 5',
          fillColor: '#C94C4C',
          fillOpacity: 0.14 + t.severity * 0.1,
        })
          .bindTooltip(
            `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px">
               <strong style="color:#C94C4C">${t.id} · ${t.name}</strong><br/>
               Type: ${t.threat_type.replace('_', ' ')}<br/>
               Severity: ${Math.round(t.severity * 100)}% · Radius: ${effRadius} km<br/>
               Blocked routes: ${t.affected_route_ids?.length ? t.affected_route_ids.join(', ') : 'None'}
             </div>`,
            { sticky: true, className: 're-leaflet-tooltip' }
          )
          .addTo(group);

        L.marker(center, {
          interactive: false,
          icon: L.divIcon({
            className: 're-sector-marker',
            html: `<div class="threat-badge-pulse">${t.id} · ${Math.round(t.severity * 100)}%</div>`,
            iconSize: [0, 0],
          }),
        }).addTo(group);
      });
    }

    // 3. Simulated Routes (Signal Orange when active/selected, Critical Red when blocked)
    const activeAllocByRoute = {};
    if (currentPlan?.allocations) {
      currentPlan.allocations.forEach((a) => {
        if (!activeAllocByRoute[a.route_id]) activeAllocByRoute[a.route_id] = [];
        activeAllocByRoute[a.route_id].push(a);
      });
    }

    routes.forEach((route) => {
      const pts = (route.waypoints || []).map(kmToLatLng);
      if (pts.length < 2) return;
      const isBlocked = route.blocked;
      const allocs = activeAllocByRoute[route.id] || [];
      const isSelected = route.to_sector_id === selectedSectorId;

      L.polyline(pts, {
        color: isBlocked ? '#C94C4C' : isSelected || allocs.length > 0 ? '#E66B35' : '#727873',
        weight: isSelected ? 3.2 : allocs.length > 0 ? 2.4 : 1.4,
        opacity: isBlocked ? 0.92 : isSelected ? 0.95 : allocs.length > 0 ? 0.8 : 0.4,
        dashArray: isBlocked ? '5 6' : '8 6',
      })
        .bindTooltip(
          `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px">
             <strong style="color:${isBlocked ? '#C94C4C' : '#E66B35'}">${route.id}</strong> (Simulated corridor · ${route.distance_km} km)<br/>
             Status: ${isBlocked ? 'BLOCKED BY ' + route.blocking_threat_ids.join(', ') : 'OPEN'}<br/>
             Risk score: ${route.risk_score.toFixed(2)}
           </div>`,
          { sticky: true, className: 're-leaflet-tooltip' }
        )
        .addTo(group);

      if (isBlocked) {
        const midPt = pts[Math.floor(pts.length / 2)];
        L.marker(midPt, {
          interactive: false,
          icon: L.divIcon({
            className: 're-sector-marker',
            html: `<div class="route-blocked-badge">BLOCKED · ${route.id}</div>`,
            iconSize: [0, 0],
          }),
        }).addTo(group);
      } else if (allocs.length > 0 && allocs[0].delivery_status !== 'in_transit' && zoomLevel >= 12) {
        const primaryAlloc = allocs[0];
        const midPt = pts[Math.floor(pts.length / 2)];
        const veh = vehicles.find((v) => v.id === primaryAlloc.vehicle_id);
        const statusShort =
          primaryAlloc.delivery_status === 'delivered'
            ? 'DELIVERED'
            : `${Math.round(primaryAlloc.estimated_eta_min)}m`;

        L.marker(midPt, {
          interactive: false,
          icon: L.divIcon({
            className: 're-sector-marker',
            html: `<div class="vehicle-tag">${veh ? veh.id : primaryAlloc.vehicle_id} · ${statusShort}</div>`,
            iconSize: [0, 0],
          }),
        }).addTo(group);
      }
    });

    // 4. Central Relief Depot HUB-01
    L.marker([DEPOT_CENTER.lat, DEPOT_CENTER.lng], {
      icon: L.divIcon({
        className: 're-sector-marker',
        html: `<div class="depot-pin-wrap">
          <div class="depot-pin">H</div>
          <div class="marker-label">HUB-01</div>
        </div>`,
        iconSize: [0, 0],
      }),
    })
      .bindTooltip(
        `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px">
           <strong style="color:#E66B35">Central Relief Depot (HUB-01)</strong><br/>
           Simulated dispatch hub for all 8 sectors
         </div>`,
        { direction: 'top', className: 're-leaflet-tooltip' }
      )
      .addTo(group);

    // 5. 8 Clickable Sectors (compact labels at low zoom to prevent overlap)
    sectors.forEach((sec) => {
      const meta = getStatusMeta(sec.status);
      const isSelected = sec.id === selectedSectorId;
      const pos = kmToLatLng(sec.coordinates);

      const medPct = getFulfillmentPct(sec.current_levels.medical, sec.target_levels.medical);
      const watPct = getFulfillmentPct(sec.current_levels.water, sec.target_levels.water);
      const pwrPct = getFulfillmentPct(sec.current_levels.power, sec.target_levels.power);

      const labelText = isSelected || zoomLevel >= 12 ? `${sec.id} · ${sec.name.split(' ')[0]}` : sec.id;

      const marker = L.marker(pos, {
        icon: L.divIcon({
          className: 're-sector-marker',
          html: `<div class="marker-wrap ${meta.tone}${isSelected ? ' selected' : ''}" style="--risk:${meta.color}">
            <div class="marker-pin"></div>
            <div class="marker-label">${labelText}</div>
          </div>`,
          iconSize: [0, 0],
        }),
      });

      marker.on('click', () => onSelectSector(sec.id));
      marker.bindTooltip(
        `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px;line-height:1.45">
           <strong style="color:${meta.color}">${sec.id} · ${sec.name}</strong><br/>
           Status: ${meta.label.toUpperCase()} · Pop: ${sec.population.toLocaleString()}<br/>
           Med: ${medPct}% · Water: ${watPct}% · Power: ${pwrPct}%
         </div>`,
        { direction: 'top', offset: [0, -10], className: 're-leaflet-tooltip' }
      );
      marker.addTo(group);
    });
  }, [sectors, routes, threats, vehicles, currentPlan, selectedSectorId, onSelectSector, showThreatOverlay, threatRadiusScale, zoomLevel]);

  // Animate vehicles along routes ONLY when delivery_status === 'in_transit'
  useEffect(() => {
    const vGroup = vehicleLayerRef.current;
    if (!vGroup) return;
    vGroup.clearLayers();

    const inTransitAllocs = (currentPlan?.allocations || []).filter(
      (a) => a.delivery_status === 'in_transit'
    );
    if (inTransitAllocs.length === 0) return;

    const routeMap = Object.fromEntries(routes.map((r) => [r.id, r]));
    const markers = [];

    inTransitAllocs.forEach((alloc, idx) => {
      const route = routeMap[alloc.route_id];
      if (!route || route.blocked || !route.waypoints || route.waypoints.length < 2) return;
      const pts = route.waypoints.map(kmToLatLng);
      const marker = L.marker(pts[0], {
        interactive: false,
        icon: L.divIcon({
          className: 're-sector-marker',
          html: `<div class="vehicle-tag en-route">${alloc.vehicle_id} → ${alloc.sector}</div>`,
          iconSize: [0, 0],
        }),
      }).addTo(vGroup);
      markers.push({ marker, pts, offset: idx * 0.28 });
    });

    if (markers.length === 0) return;

    let frameId = null;
    const start = performance.now();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const step = (now) => {
      const elapsed = prefersReduced ? 0.5 : ((now - start) / 6000) % 1;
      markers.forEach(({ marker, pts, offset }) => {
        const t = prefersReduced ? 0.5 : (elapsed + offset) % 1;
        const segCount = pts.length - 1;
        const scaled = t * segCount;
        const idx = Math.min(segCount - 1, Math.floor(scaled));
        const frac = scaled - idx;
        const [lat1, lng1] = pts[idx];
        const [lat2, lng2] = pts[idx + 1];
        marker.setLatLng([lat1 + (lat2 - lat1) * frac, lng1 + (lng2 - lng1) * frac]);
      });
      if (!prefersReduced) {
        frameId = window.requestAnimationFrame(step);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [currentPlan, routes]);

  const selectedSector = sectors.find((s) => s.id === selectedSectorId) || sectors[0] || null;
  const selectedMeta = selectedSector ? getStatusMeta(selectedSector.status) : null;
  const selectedRoute = selectedSector
    ? routes.find((r) => r.to_sector_id === selectedSector.id)
    : null;
  const blockedCount = routes.filter((r) => r.blocked).length;

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleReset = () => mapRef.current?.setView([DEPOT_CENTER.lat, DEPOT_CENTER.lng], 12);
  const handleFitAll = () => {
    if (!mapRef.current || sectors.length === 0) return;
    const pts = [[DEPOT_CENTER.lat, DEPOT_CENTER.lng], ...sectors.map((s) => kmToLatLng(s.coordinates))];
    mapRef.current.fitBounds(L.latLngBounds(pts), { padding: [46, 46] });
  };

  return (
    <section className="panel map-panel" id="section-sectors" aria-label="Tactical Crisis Map">
      <div className="panel-head">
        <h3>Tactical crisis map</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {blockedCount > 0 && (
            <span className="pill critical" style={{ fontSize: 8.5 }}>
              {blockedCount} ROUTE{blockedCount > 1 ? 'S' : ''} BLOCKED
            </span>
          )}
          <span className="micro">SIMULATED COORDINATES · NOT ROAD NAVIGATION</span>
        </div>
      </div>

      <div className={`map-viewport layer-${layerMode}`}>
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

        {layerMode === 'grid' && <div className="map-grid-overlay" aria-hidden="true" />}

        <div className="map-top-hud">
          <div className="map-chip">
            <span className="dot orange" style={{ width: 6, height: 6 }} />
            SECTOR GRID / {selectedSector ? selectedSector.id : 'HUB-01'}
          </div>

          <select
            aria-label="Map layer"
            className="map-layer-select"
            value={layerMode}
            onChange={(e) => setLayerMode(e.target.value)}
          >
            <option value="tactical">Layer: Light OSM</option>
            <option value="grid">Layer: Ivory Grid</option>
            <option value="contrast">Layer: High Contrast</option>
          </select>
        </div>

        <div className="map-tools">
          <button type="button" onClick={handleZoomIn} aria-label="Zoom in" title="Zoom in">
            <Plus size={14} />
          </button>
          <button type="button" onClick={handleZoomOut} aria-label="Zoom out" title="Zoom out">
            <Minus size={14} />
          </button>
          <button type="button" onClick={handleFitAll} aria-label="Fit all sectors" title="Fit all sectors">
            <Maximize2 size={13} />
          </button>
          <button type="button" onClick={handleReset} aria-label="Center on depot" title="Center on depot">
            <Crosshair size={13} />
          </button>
        </div>

        <div className="map-coords-hud">
          <span>SIMULATED GRID (37.77° N, 122.42° W)</span>
          <span>|</span>
          <span>ZOOM {zoomLevel}</span>
        </div>

        <div className="map-legend">
          <div className="legend-pill">
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#16A34A' }} /> Safe
            </span>
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#EA580C' }} /> Warning
            </span>
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#DC2626' }} /> Dangerous
            </span>
            <span className="legend-item">
              <i className="legend-line" /> Delivery route
            </span>
            <span className="legend-item">
              <i
                className="legend-box"
                style={{ border: '1px dashed #DC2626', background: 'rgba(220,38,38,0.16)' }}
              />
              Dangerous area
            </span>
          </div>
        </div>
      </div>

      {selectedSector && selectedMeta && (
        <div className="sector-detail-bar" aria-live="polite">
          <div>
            <div className="sd-title">
              <span className="mono" style={{ color: '#E66B35' }}>
                {selectedSector.id}
              </span>
              {selectedSector.name}
            </div>
            <div className="sd-sub">
              Pop. {selectedSector.population.toLocaleString()} · Dist {selectedSector.distance_km} km ·
              Vuln {Math.round(selectedSector.vulnerability * 100)}%
              {selectedRoute?.blocked ? ' · ROUTE BLOCKED' : ''}
            </div>
          </div>

          {[
            { key: 'medical', label: 'Medical', unit: 'kits', color: '#E66B35' },
            { key: 'water', label: 'Water', unit: 'L', color: '#82977D' },
            { key: 'power', label: 'Power', unit: 'kWh', color: '#D7A344' },
          ].map((r) => {
            const cur = selectedSector.current_levels[r.key];
            const tgt = selectedSector.target_levels[r.key];
            const pct = getFulfillmentPct(cur, tgt);
            return (
              <div key={r.key}>
                <div className="sd-metric-label">{r.label}</div>
                <div className="sd-metric-val">
                  {pct}%{' '}
                  <span style={{ fontSize: 9, color: '#727873', fontWeight: 400 }}>
                    ({cur}/{tgt} {r.unit})
                  </span>
                </div>
                <div className="sd-mini-bar">
                  <span
                    style={{
                      width: `${pct}%`,
                      background: pct < 35 ? '#C94C4C' : pct < 70 ? '#D7A344' : r.color,
                    }}
                  />
                </div>
              </div>
            );
          })}

          <div>
            <div className="sd-metric-label">Route status</div>
            <div
              className="sd-metric-val"
              style={{
                color: selectedRoute?.blocked
                  ? '#C94C4C'
                  : (selectedRoute?.risk_score || 0) > 0.45
                    ? '#D7A344'
                    : '#82977D',
              }}
            >
              {selectedRoute?.blocked
                ? 'BLOCKED'
                : `${Math.round((selectedRoute?.risk_score || 0) * 100)}% risk`}
            </div>
          </div>

          <div style={{ justifySelf: 'end' }}>
            <span className={`pill ${selectedMeta.tone}`}>{selectedMeta.short}</span>
          </div>
        </div>
      )}
    </section>
  );
}
