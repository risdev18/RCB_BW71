import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Minus, Plus } from 'lucide-react';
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
  const tileLayerRef = useRef(null);

  const [layerMode, setLayerMode] = useState('tactical'); // 'tactical' | 'grid'

  // Initialize Leaflet map once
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

    // Dark CartoDB base layer with graceful fallback to CSS #0b1921 tactical canvas
    const tiles = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        subdomains: 'abcd',
        maxZoom: 19,
        opacity: 0.72,
      }
    ).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayLayerRef.current = group;
    tileLayerRef.current = tiles;

    // Handle responsive resize cleanly
    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      overlayLayerRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Adjust tile opacity for Grid mode
  useEffect(() => {
    if (tileLayerRef.current) {
      tileLayerRef.current.setOpacity(layerMode === 'grid' ? 0.35 : 0.72);
    }
  }, [layerMode]);

  // Render tactical overlays (safe zones, threat zones, routes, depot, vehicles, 8 sectors)
  useEffect(() => {
    const group = overlayLayerRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Safe Zones (dashed green rings)
    SAFE_ZONES.forEach((sz) => {
      const center = kmToLatLng(sz.center);
      const radiusM = kmRadiusToMeters(sz.radius_km);
      L.circle(center, {
        radius: radiusM,
        color: '#7cde98',
        weight: 1.5,
        dashArray: '6 5',
        fillColor: '#7cde98',
        fillOpacity: 0.08,
      })
        .bindTooltip(
          `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px;color:#dce4ec">
             <strong style="color:#7cde98">${sz.name}</strong><br/>
             ${sz.subtitle}<br/>Cap: ${sz.capacity.toLocaleString()} evacuees
           </div>`,
          { sticky: true, className: 're-leaflet-tooltip' }
        )
        .addTo(group);

      L.marker(center, {
        interactive: false,
        icon: L.divIcon({
          className: 're-sector-marker',
          html: `<div style="transform:translate(-50%,-50%);font-family:'IBM Plex Mono',monospace;font-size:7.5px;color:#7cde98;background:rgba(10,28,22,0.86);border:1px solid rgba(124,222,152,0.45);padding:2px 5px;border-radius:2px;white-space:nowrap;letter-spacing:0.6px;">${sz.name.toUpperCase()}</div>`,
          iconSize: [0, 0],
        }),
      }).addTo(group);
    });

    // 2. Threat Perimeters (dashed red circles)
    if (showThreatOverlay) {
      threats.forEach((t) => {
        if (!t.active) return;
        const center = kmToLatLng(t.center);
        const effRadius = Number((t.radius_km * threatRadiusScale).toFixed(2));
        const radiusM = kmRadiusToMeters(effRadius);

        L.circle(center, {
          radius: radiusM,
          color: '#f47573',
          weight: 1.8,
          dashArray: '7 5',
          fillColor: '#f47573',
          fillOpacity: 0.14 + t.severity * 0.12,
        })
          .bindTooltip(
            `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px;color:#dce4ec">
               <strong style="color:#f47573">${t.id} · ${t.name}</strong><br/>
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
            html: `<div style="transform:translate(-50%,-50%);font-family:'IBM Plex Mono',monospace;font-size:7.5px;color:#f47573;background:rgba(40,22,26,0.9);border:1px solid rgba(244,117,115,0.5);padding:2px 5px;border-radius:2px;white-space:nowrap;letter-spacing:0.6px;">${t.id} · THREAT ${Math.round(t.severity * 100)}%</div>`,
            iconSize: [0, 0],
          }),
        }).addTo(group);
      });
    }

    // 3. Delivery Routes (animated cyan dashed, or red dashed when blocked)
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
        color: isBlocked ? '#f47573' : '#75d9e9',
        weight: isSelected ? 2.8 : allocs.length > 0 ? 2 : 1.3,
        opacity: isBlocked ? 0.85 : isSelected ? 0.95 : allocs.length > 0 ? 0.72 : 0.35,
        dashArray: isBlocked ? '5 6' : '8 7',
        className: !isBlocked && allocs.length > 0 ? 'route-flow-anim' : '',
      })
        .bindTooltip(
          `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px;color:#dce4ec">
             <strong style="color:${isBlocked ? '#f47573' : '#75d9e9'}">${route.id}</strong> (${route.distance_km} km · ETA ${route.estimated_time_min}m)<br/>
             Status: ${isBlocked ? 'BLOCKED BY ' + route.blocking_threat_ids.join(', ') : 'OPEN'}<br/>
             Risk score: ${route.risk_score.toFixed(2)}
           </div>`,
          { sticky: true, className: 're-leaflet-tooltip' }
        )
        .addTo(group);

      // Show midpoint vehicle badge for assigned/allocated routes
      if (!isBlocked && allocs.length > 0) {
        const primaryAlloc = allocs[0];
        const midPt = pts[Math.floor(pts.length / 2)];
        const veh = vehicles.find((v) => v.id === primaryAlloc.vehicle_id);
        const statusShort =
          primaryAlloc.delivery_status === 'in_transit'
            ? 'EN ROUTE'
            : primaryAlloc.delivery_status === 'delivered'
              ? 'DONE'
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
          <div class="marker-label" style="border-color:rgba(117,217,233,0.6);color:#9de7e9">HUB-01 · DEPOT</div>
        </div>`,
        iconSize: [0, 0],
      }),
    })
      .bindTooltip(
        `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px;color:#dce4ec">
           <strong style="color:#75d9e9">Central Relief Depot (HUB-01)</strong><br/>
           Dispatch hub for all 8 sectors
         </div>`,
        { direction: 'top', className: 're-leaflet-tooltip' }
      )
      .addTo(group);

    // 5. 8 Clickable Survivor Sectors
    sectors.forEach((sec) => {
      const meta = getStatusMeta(sec.status);
      const isSelected = sec.id === selectedSectorId;
      const pos = kmToLatLng(sec.coordinates);

      const medPct = getFulfillmentPct(sec.current_levels.medical, sec.target_levels.medical);
      const watPct = getFulfillmentPct(sec.current_levels.water, sec.target_levels.water);
      const pwrPct = getFulfillmentPct(sec.current_levels.power, sec.target_levels.power);

      const marker = L.marker(pos, {
        icon: L.divIcon({
          className: 're-sector-marker',
          html: `<div class="marker-wrap ${meta.tone}${isSelected ? ' selected' : ''}" style="--risk:${meta.color}">
            <div class="marker-pin"></div>
            <div class="marker-label">${sec.id} · ${sec.name.split(' ')[0]}</div>
          </div>`,
          iconSize: [0, 0],
        }),
      });

      marker.on('click', () => onSelectSector(sec.id));
      marker.bindTooltip(
        `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px;color:#dce4ec;line-height:1.45">
           <strong style="color:${meta.color}">${sec.id} · ${sec.name}</strong><br/>
           Status: ${meta.label.toUpperCase()} · Pop: ${sec.population.toLocaleString()}<br/>
           Med: ${medPct}% · Water: ${watPct}% · Power: ${pwrPct}%
         </div>`,
        { direction: 'top', offset: [0, -10], className: 're-leaflet-tooltip' }
      );
      marker.addTo(group);
    });
  }, [sectors, routes, threats, vehicles, currentPlan, selectedSectorId, onSelectSector, showThreatOverlay, threatRadiusScale]);

  const selectedSector = sectors.find((s) => s.id === selectedSectorId) || sectors[0] || null;
  const selectedMeta = selectedSector ? getStatusMeta(selectedSector.status) : null;
  const selectedRoute = selectedSector
    ? routes.find((r) => r.to_sector_id === selectedSector.id)
    : null;

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleReset = () => mapRef.current?.setView([DEPOT_CENTER.lat, DEPOT_CENTER.lng], 12);

  return (
    <section className="panel map-panel" id="section-sectors" aria-label="Live Tactical Operations Map">
      <div className="panel-head">
        <h3 className="cyan-bar">Live tactical operations</h3>
        <span className="micro" style={{ color: '#7cde98' }}>
          {sectors.length} SECTORS · LIVE
        </span>
      </div>

      <div className="map-viewport">
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

        {layerMode === 'grid' && <div className="map-grid-overlay" aria-hidden="true" />}

        {/* Corner Reticle Brackets */}
        <div className="reticle tl" />
        <div className="reticle tr" />
        <div className="reticle bl" />
        <div className="reticle br" />

        {/* Top Map HUD */}
        <div className="map-top-hud">
          <div className="map-chip">
            <span className="dot cyan" style={{ width: 6, height: 6 }} />
            SAN FRANCISCO / {selectedSector ? selectedSector.id : 'SECTOR HUB'}
          </div>

          <select
            aria-label="Map layer"
            className="map-layer-select"
            value={layerMode}
            onChange={(e) => setLayerMode(e.target.value)}
          >
            <option value="tactical">Layer: Tactical</option>
            <option value="grid">Layer: Grid</option>
          </select>
        </div>

        {/* Right Zoom Controls */}
        <div className="map-tools">
          <button type="button" onClick={handleZoomIn} aria-label="Zoom in" title="Zoom in">
            <Plus size={14} />
          </button>
          <button type="button" onClick={handleZoomOut} aria-label="Zoom out" title="Zoom out">
            <Minus size={14} />
          </button>
          <button type="button" onClick={handleReset} aria-label="Reset view" title="Reset view">
            <Crosshair size={13} />
          </button>
        </div>

        {/* Coordinates HUD */}
        <div className="map-coords-hud">
          <span>37.7749° N</span>
          <span style={{ color: '#3b5969' }}>|</span>
          <span>122.4194° W</span>
          <span style={{ color: '#3b5969' }}>|</span>
          <span>N ↑ · 1 KM</span>
        </div>

        {/* Legend */}
        <div className="map-legend">
          <div className="legend-pill">
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#7cde98' }} /> Normal
            </span>
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#e5b65e' }} /> Warning
            </span>
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#f47573' }} /> Critical
            </span>
            <span className="legend-item">
              <i className="legend-line" /> Delivery route
            </span>
            <span className="legend-item">
              <i
                className="legend-box"
                style={{ border: '1px dashed #7cde98', background: 'rgba(124,222,152,0.16)' }}
              />
              Safe / evacuation
            </span>
            <span className="legend-item">
              <i
                className="legend-box"
                style={{ border: '1px dashed #f47573', background: 'rgba(244,117,115,0.2)' }}
              />
              Threat perimeter
            </span>
          </div>
        </div>
      </div>

      {/* Selected Sector Detail Bar */}
      {selectedSector && selectedMeta && (
        <div className="sector-detail-bar" aria-live="polite">
          <div>
            <div className="sd-title">
              <span className="mono" style={{ color: '#75d9e9' }}>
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
            { key: 'medical', label: 'Medical', unit: 'kits', color: '#75d9e9' },
            { key: 'water', label: 'Water', unit: 'L', color: '#6f9fd4' },
            { key: 'power', label: 'Power', unit: 'kWh', color: '#c1b485' },
          ].map((r) => {
            const cur = selectedSector.current_levels[r.key];
            const tgt = selectedSector.target_levels[r.key];
            const pct = getFulfillmentPct(cur, tgt);
            return (
              <div key={r.key}>
                <div className="sd-metric-label">{r.label}</div>
                <div className="sd-metric-val">
                  {pct}%{' '}
                  <span style={{ fontSize: 9, color: '#758493', fontWeight: 400 }}>
                    ({cur}/{tgt} {r.unit})
                  </span>
                </div>
                <div className="sd-mini-bar">
                  <span
                    style={{
                      width: `${pct}%`,
                      background: pct < 30 ? '#f47573' : pct < 60 ? '#e5b65e' : r.color,
                    }}
                  />
                </div>
              </div>
            );
          })}

          <div>
            <div className="sd-metric-label">Route risk</div>
            <div
              className="sd-metric-val"
              style={{
                color: selectedRoute?.blocked
                  ? '#f47573'
                  : (selectedRoute?.risk_score || 0) > 0.45
                    ? '#e5b65e'
                    : '#7cde98',
              }}
            >
              {selectedRoute?.blocked
                ? 'BLOCKED'
                : `${Math.round((selectedRoute?.risk_score || 0) * 100)}%`}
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
