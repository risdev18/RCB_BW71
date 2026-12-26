import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2, Minus, Plus } from 'lucide-react';
import {
  DEPOT_CENTER,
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
  const hasFittedRef = useRef(false);
  const [zoomLevel, setZoomLevel] = useState(11);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [DEPOT_CENTER.lat, DEPOT_CENTER.lng],
      zoom: 11,
      minZoom: 9,
      maxZoom: 15,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      opacity: 0.88,
    }).addTo(map);

    map.on('zoomend', () => setZoomLevel(map.getZoom()));

    const group = L.layerGroup().addTo(map);
    const vehicleGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayLayerRef.current = group;
    vehicleLayerRef.current = vehicleGroup;

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      overlayLayerRef.current = null;
      vehicleLayerRef.current = null;
      hasFittedRef.current = false;
    };
  }, []);

  // Zoom to fit all 8 simulated villages once loaded
  useEffect(() => {
    if (!mapRef.current || sectors.length === 0 || hasFittedRef.current) return;
    const pts = [[DEPOT_CENTER.lat, DEPOT_CENTER.lng], ...sectors.map((s) => kmToLatLng(s.coordinates))];
    mapRef.current.fitBounds(L.latLngBounds(pts), { padding: [42, 42] });
    hasFittedRef.current = true;
  }, [sectors]);

  useEffect(() => {
    const group = overlayLayerRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Danger Zones (Red dashed circles)
    if (showThreatOverlay) {
      threats.forEach((t) => {
        if (!t.active) return;
        const center = kmToLatLng(t.center);
        const effRadius = Number((t.radius_km * threatRadiusScale).toFixed(2));

        L.circle(center, {
          radius: kmRadiusToMeters(effRadius),
          color: '#DC2626',
          weight: 2,
          dashArray: '7 5',
          fillColor: '#DC2626',
          fillOpacity: 0.16,
        })
          .bindTooltip(
            `<div style="font-family:Inter,sans-serif;font-size:11px">
               <strong style="color:#FCA5A5">${t.name}</strong><br/>
               Size: ${effRadius} km · Blocked roads: ${t.affected_route_ids?.length ? t.affected_route_ids.join(', ') : 'None'}
             </div>`,
            { sticky: true, className: 're-leaflet-tooltip' }
          )
          .addTo(group);

        L.marker(center, {
          interactive: false,
          icon: L.divIcon({
            className: 're-sector-marker',
            html: `<div class="threat-badge-pulse">DANGER: ${t.name.split(' ')[0]}</div>`,
            iconSize: [0, 0],
          }),
        }).addTo(group);
      });
    }

    // 2. Delivery Routes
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
        color: isBlocked ? '#DC2626' : isSelected || allocs.length > 0 ? '#16A34A' : '#64748B',
        weight: isBlocked ? 3.2 : isSelected ? 3.2 : allocs.length > 0 ? 2.6 : 1.4,
        opacity: isBlocked ? 0.95 : isSelected ? 0.95 : allocs.length > 0 ? 0.85 : 0.4,
        dashArray: isBlocked ? '6 5' : undefined,
      })
        .bindTooltip(
          `<div style="font-family:Inter,sans-serif;font-size:11px">
             <strong>Road to ${route.to_sector_id}</strong> (${route.distance_km} km · ~${route.estimated_time_min} min)<br/>
             Status: ${isBlocked ? 'BLOCKED BY DANGER ZONE' : 'OPEN'}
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
            html: `<div class="route-blocked-badge">BLOCKED</div>`,
            iconSize: [0, 0],
          }),
        }).addTo(group);
      }
    });

    // 3. Central Supply Depot
    L.marker([DEPOT_CENTER.lat, DEPOT_CENTER.lng], {
      icon: L.divIcon({
        className: 're-sector-marker',
        html: `<div class="depot-pin-wrap">
          <div class="depot-pin">D</div>
          <div class="marker-label">Panvel Depot</div>
        </div>`,
        iconSize: [0, 0],
      }),
    })
      .bindTooltip(
        `<div style="font-family:Inter,sans-serif;font-size:11px">
           <strong>Panvel Supply Depot (Simulated)</strong><br/>
           Main storage hub for all 8 villages
         </div>`,
        { direction: 'top', className: 're-leaflet-tooltip' }
      )
      .addTo(group);

    // 4. 8 Simulated Villages
    sectors.forEach((sec) => {
      const meta = getStatusMeta(sec.status);
      const isSelected = sec.id === selectedSectorId;
      const pos = kmToLatLng(sec.coordinates);

      const medPct = getFulfillmentPct(sec.current_levels.medical, sec.target_levels.medical);
      const watPct = getFulfillmentPct(sec.current_levels.water, sec.target_levels.water);
      const pwrPct = getFulfillmentPct(sec.current_levels.power, sec.target_levels.power);

      const shortName = sec.name.includes(' - ') ? sec.name.split(' - ')[1].split(' ')[0] : sec.id;
      const labelText = isSelected || zoomLevel >= 11 ? `${sec.id.replace('S0', 'V')} · ${shortName}` : sec.id.replace('S0', 'V');
      const hasArrived = (currentPlan?.allocations || []).some(
        (a) => a.sector === sec.id && a.delivery_status === 'delivered'
      );

      const marker = L.marker(pos, {
        icon: L.divIcon({
          className: 're-sector-marker',
          html: `<div class="marker-wrap ${meta.tone}${isSelected ? ' selected' : ''}" style="--risk:${meta.color}">
            <div class="marker-pin"></div>
            <div class="marker-label">${labelText}${hasArrived ? ' · Help arrived' : ''}</div>
          </div>`,
          iconSize: [0, 0],
        }),
      });

      marker.on('click', () => onSelectSector(sec.id));
      marker.bindTooltip(
        `<div style="font-family:Inter,sans-serif;font-size:11px;line-height:1.45">
           <strong style="color:${meta.color}">${sec.name}</strong><br/>
           Status: ${meta.label} · ${sec.population.toLocaleString()} people<br/>
           Medicine: ${medPct}% · Water: ${watPct}% · Electricity: ${pwrPct}%
         </div>`,
        { direction: 'top', offset: [0, -10], className: 're-leaflet-tooltip' }
      );
      marker.addTo(group);
    });
  }, [sectors, routes, threats, currentPlan, selectedSectorId, onSelectSector, showThreatOverlay, threatRadiusScale, zoomLevel]);

  // Animate moving vehicles when delivery_status === 'in_transit'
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
    const seenVehicles = new Set();

    inTransitAllocs.forEach((alloc, idx) => {
      if (seenVehicles.has(alloc.vehicle_id)) return;
      seenVehicles.add(alloc.vehicle_id);
      const route = routeMap[alloc.route_id];
      if (!route || route.blocked || !route.waypoints || route.waypoints.length < 2) return;
      const pts = route.waypoints.map(kmToLatLng);
      const isHeli = alloc.vehicle_id === 'V02';
      const iconEmoji = isHeli ? '🚁' : '🚚';
      const marker = L.marker(pts[0], {
        icon: L.divIcon({
          className: 're-sector-marker',
          html: `<div class="vehicle-tag en-route" style="background:#073F2B;color:#F8F3E6;border:1.5px solid #16834F;padding:2px 6px;border-radius:999px;font-weight:700;font-size:10px;box-shadow:0 3px 8px rgba(0,0,0,0.28)">${iconEmoji} ${alloc.vehicle_id} · ${Math.round(alloc.estimated_eta_min)}m</div>`,
          iconSize: [0, 0],
        }),
      })
        .bindTooltip(
          `<div style="font-family:Inter,sans-serif;font-size:11px"><strong>${isHeli ? 'Air-Med Helicopter' : 'Rescue Truck'} (${alloc.vehicle_id})</strong><br/>Heading to ${alloc.sector_name}<br/>ETA: ${alloc.estimated_eta_min} min</div>`,
          { direction: 'top', className: 're-leaflet-tooltip' }
        )
        .addTo(vGroup);
      markers.push({ marker, pts, offset: idx * 0.25 });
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
  const handleReset = () => mapRef.current?.setView([DEPOT_CENTER.lat, DEPOT_CENTER.lng], 11);
  const handleFitAll = () => {
    if (!mapRef.current || sectors.length === 0) return;
    const pts = [[DEPOT_CENTER.lat, DEPOT_CENTER.lng], ...sectors.map((s) => kmToLatLng(s.coordinates))];
    mapRef.current.fitBounds(L.latLngBounds(pts), { padding: [42, 42] });
  };

  return (
    <section className="panel map-panel" id="section-sectors" aria-label="Raigad District Map">
      <div className="panel-head">
        <h3>Raigad District Map (Simulated Villages)</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {blockedCount > 0 && (
            <span className="pill critical" style={{ fontSize: 9 }}>
              {blockedCount} ROAD{blockedCount > 1 ? 'S' : ''} BLOCKED
            </span>
          )}
          <span className="micro">SIMULATED MAP · NOT REAL ROADS</span>
        </div>
      </div>

      <div className="map-viewport layer-tactical" style={{ height: 390 }}>
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

        <div className="map-top-hud">
          <div className="map-chip">
            <span className="dot" style={{ background: '#2563EB', width: 7, height: 7 }} />
            {selectedSector ? selectedSector.name : 'Panvel Supply Depot'}
          </div>
        </div>

        <div className="map-tools">
          <button type="button" onClick={handleZoomIn} aria-label="Zoom in" title="Zoom in">
            <Plus size={14} />
          </button>
          <button type="button" onClick={handleZoomOut} aria-label="Zoom out" title="Zoom out">
            <Minus size={14} />
          </button>
          <button type="button" onClick={handleFitAll} aria-label="Fit all villages" title="Fit all villages">
            <Maximize2 size={13} />
          </button>
          <button type="button" onClick={handleReset} aria-label="Center on depot" title="Center on depot">
            <Crosshair size={13} />
          </button>
        </div>

        <div className="map-legend">
          <div className="legend-pill">
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#075B38', borderRadius: 2 }} /> Depot
            </span>
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#16A34A' }} /> Safe
            </span>
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#EA580C' }} /> Soon
            </span>
            <span className="legend-item">
              <i className="legend-dot" style={{ background: '#DC2626' }} /> Urgent
            </span>
            <span className="legend-item">
              <i className="legend-line" style={{ background: '#16A34A' }} /> Active route
            </span>
            <span className="legend-item">
              <i className="legend-line" style={{ background: '#DC2626' }} /> Blocked road
            </span>
          </div>
        </div>
      </div>

      {selectedSector && selectedMeta && (
        <div className="sector-detail-bar" aria-live="polite">
          <div>
            <div className="sd-title">{selectedSector.name}</div>
            <div className="sd-sub">
              {selectedSector.population.toLocaleString()} people · {selectedSector.distance_km} km away
              {selectedRoute?.blocked ? ' · ROAD BLOCKED' : ''}
            </div>
          </div>

          {[
            { key: 'medical', label: 'Medicine', unit: 'kits', color: '#2563EB' },
            { key: 'water', label: 'Water', unit: 'litres', color: '#16A34A' },
            { key: 'power', label: 'Electricity', unit: 'units', color: '#EA580C' },
          ].map((r) => {
            const cur = selectedSector.current_levels[r.key];
            const tgt = selectedSector.target_levels[r.key];
            const pct = getFulfillmentPct(cur, tgt);
            return (
              <div key={r.key}>
                <div className="sd-metric-label">{r.label}</div>
                <div className="sd-metric-val">
                  {pct}%{' '}
                  <span style={{ fontSize: 10, color: '#64748B', fontWeight: 400 }}>
                    ({cur}/{tgt} {r.unit})
                  </span>
                </div>
                <div className="sd-mini-bar">
                  <span
                    style={{
                      width: `${pct}%`,
                      background: pct < 35 ? '#DC2626' : pct < 70 ? '#EA580C' : r.color,
                    }}
                  />
                </div>
              </div>
            );
          })}

          <div>
            <div className="sd-metric-label">Road</div>
            <div
              className="sd-metric-val"
              style={{ color: selectedRoute?.blocked ? '#DC2626' : '#16A34A' }}
            >
              {selectedRoute?.blocked ? 'Blocked' : 'Open'}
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
