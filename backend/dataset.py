"""Deterministic crisis simulation dataset for ResilientEdge AI."""

from __future__ import annotations

import random
from models import (
    Coordinates,
    DepotStock,
    ResourceLevels,
    Route,
    Sector,
    SectorStatus,
    ThreatZone,
    Vehicle,
    VehicleStatus,
)


def create_initial_dataset(seed: int = 42) -> dict:
    """Build a deterministic, realistic 8-sector crisis scenario."""
    rng = random.Random(seed)
    # Seeded deterministic jitter for realistic telemetry without breaking repeatability
    _ = rng.random()

    depot = DepotStock(
        name="Panvel Central Relief Depot (Simulated)",
        coordinates=Coordinates(x=0.0, y=0.0),
        available=ResourceLevels(medical=115, water=2200, power=410),
        initial=ResourceLevels(medical=115, water=2200, power=410),
    )

    sectors = [
        Sector(
            id="S01",
            name="Village 1 - Alibaug Coastal",
            population=14500,
            coordinates=Coordinates(x=4.0, y=10.0),
            distance_km=11.2,
            vulnerability=0.72,
            current_levels=ResourceLevels(medical=12, water=420, power=65),
            target_levels=ResourceLevels(medical=40, water=900, power=140),
            historical_received=ResourceLevels(medical=10, water=200, power=40),
            status=SectorStatus.CRITICAL,
        ),
        Sector(
            id="S02",
            name="Village 2 - Roha Lowlands",
            population=18200,
            coordinates=Coordinates(x=14.0, y=3.0),
            distance_km=14.8,
            vulnerability=0.85,
            current_levels=ResourceLevels(medical=18, water=210, power=40),
            target_levels=ResourceLevels(medical=45, water=1100, power=160),
            historical_received=ResourceLevels(medical=4, water=100, power=15),
            status=SectorStatus.CRITICAL,
        ),
        Sector(
            id="S03",
            name="Village 3 - Pen Riverbank",
            population=9800,
            coordinates=Coordinates(x=12.0, y=-6.0),
            distance_km=13.5,
            vulnerability=0.45,
            current_levels=ResourceLevels(medical=22, water=500, power=85),
            target_levels=ResourceLevels(medical=30, water=650, power=110),
            historical_received=ResourceLevels(medical=18, water=400, power=80),
            status=SectorStatus.ELEVATED,
        ),
        Sector(
            id="S04",
            name="Village 4 - Mahad Old Town",
            population=16000,
            coordinates=Coordinates(x=-6.0, y=8.0),
            distance_km=10.4,
            vulnerability=0.91,
            current_levels=ResourceLevels(medical=5, water=280, power=30),
            target_levels=ResourceLevels(medical=42, water=950, power=135),
            historical_received=ResourceLevels(medical=2, water=80, power=10),
            status=SectorStatus.CRITICAL,
        ),
        Sector(
            id="S05",
            name="Village 5 - Nagothane Bridge",
            population=7200,
            coordinates=Coordinates(x=-15.0, y=-4.0),
            distance_km=15.6,
            vulnerability=0.38,
            current_levels=ResourceLevels(medical=20, water=410, power=55),
            target_levels=ResourceLevels(medical=25, water=500, power=120),
            historical_received=ResourceLevels(medical=15, water=350, power=60),
            status=SectorStatus.ELEVATED,
        ),
        Sector(
            id="S06",
            name="Village 6 - Murud Highlands",
            population=11400,
            coordinates=Coordinates(x=-3.0, y=-14.0),
            distance_km=14.4,
            vulnerability=0.62,
            current_levels=ResourceLevels(medical=14, water=360, power=70),
            target_levels=ResourceLevels(medical=32, water=720, power=125),
            historical_received=ResourceLevels(medical=8, water=220, power=35),
            status=SectorStatus.ELEVATED,
        ),
        Sector(
            id="S07",
            name="Village 7 - Mangaon Hub",
            population=12800,
            coordinates=Coordinates(x=-11.0, y=11.0),
            distance_km=16.0,
            vulnerability=0.68,
            current_levels=ResourceLevels(medical=16, water=320, power=45),
            target_levels=ResourceLevels(medical=36, water=800, power=130),
            historical_received=ResourceLevels(medical=6, water=180, power=25),
            status=SectorStatus.CRITICAL,
        ),
        Sector(
            id="S08",
            name="Village 8 - Pali Suburb",
            population=6500,
            coordinates=Coordinates(x=7.0, y=-11.0),
            distance_km=13.1,
            vulnerability=0.30,
            current_levels=ResourceLevels(medical=24, water=520, power=95),
            target_levels=ResourceLevels(medical=26, water=550, power=105),
            historical_received=ResourceLevels(medical=20, water=480, power=90),
            status=SectorStatus.STABLE,
        ),
    ]

    # 4 vehicles with distinct capacities & ranges (round-trip range matters: 2 * route.distance_km)
    # Cargo unit conversion: 1 medical kit = 1 unit, 10L water = 1 unit, 1 power unit = 1 unit
    vehicles = [
        Vehicle(
            id="V01",
            name="Heavy Relief Rig Alpha",
            max_capacity_units=160,
            max_range_km=45.0,
            remaining_range_km=45.0,
            speed_kmh=42.0,
            status=VehicleStatus.IDLE,
        ),
        Vehicle(
            id="V02",
            name="Rapid Med-Van Bravo",
            max_capacity_units=90,
            max_range_km=36.0,
            remaining_range_km=36.0,
            speed_kmh=60.0,
            status=VehicleStatus.IDLE,
        ),
        Vehicle(
            id="V03",
            name="All-Terrain Tanker Charlie",
            max_capacity_units=140,
            max_range_km=30.0,
            remaining_range_km=30.0,
            speed_kmh=38.0,
            status=VehicleStatus.IDLE,
        ),
        Vehicle(
            id="V04",
            name="Short-Hop Utility Delta",
            max_capacity_units=75,
            max_range_km=24.0,
            remaining_range_km=24.0,
            speed_kmh=50.0,
            status=VehicleStatus.IDLE,
        ),
    ]

    routes = []
    for s in sectors:
        # Midpoint waypoint for realistic line-segment threat intersection checks
        mid = Coordinates(x=round(s.coordinates.x / 2.0, 2), y=round(s.coordinates.y / 2.0, 2))
        est_min = round((s.distance_km / 45.0) * 60.0, 1)
        routes.append(
            Route(
                id=f"R-{s.id}",
                from_id="DEPOT",
                to_sector_id=s.id,
                distance_km=s.distance_km,
                estimated_time_min=est_min,
                waypoints=[Coordinates(x=0.0, y=0.0), mid, s.coordinates],
                blocked=False,
                risk_score=0.1,
            )
        )

    # Initial threat zone near Harborview / Eastbridge corridor, initially small enough not to block S02 yet
    threats = [
        ThreatZone(
            id="T01",
            name="Coastal Surge Zone",
            threat_type="flood_surge",
            center=Coordinates(x=11.0, y=-1.5),
            radius_km=2.5,
            severity=0.55,
            active=True,
        ),
        ThreatZone(
            id="T02",
            name="West Ridge Landslide Risk",
            threat_type="landslide",
            center=Coordinates(x=-12.0, y=2.0),
            radius_km=2.2,
            severity=0.45,
            active=True,
        ),
    ]

    return {
        "depot": depot,
        "sectors": sectors,
        "vehicles": vehicles,
        "routes": routes,
        "threats": threats,
    }
