"""Automated test suite for ResilientEdge AI backend."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Ensure backend/ is on sys.path
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app, audit_db, engine
from models import Coordinates, ResourceType, ThreatUpdateRequest
from scoring import check_hard_constraints


@pytest.fixture(autouse=True)
def reset_state():
    engine.reset()
    audit_db.clear()
    yield
    engine.reset()


def test_hard_constraint_stock_limit():
    veh = engine.vehicles["V01"]
    route = engine.routes["R-S01"]
    ok, err = check_hard_constraints(
        amount=999,
        resource=ResourceType.MEDICAL,
        depot_available={"medical": 100, "water": 1000, "power": 300},
        vehicle=veh,
        vehicle_remaining_cap=veh.max_capacity_units,
        route=route,
    )
    assert not ok
    assert "Stock constraint violated" in err


def test_hard_constraint_vehicle_capacity():
    veh = engine.vehicles["V04"]  # max_capacity_units = 75
    route = engine.routes["R-S01"]
    ok, err = check_hard_constraints(
        amount=80,
        resource=ResourceType.MEDICAL,
        depot_available={"medical": 500, "water": 1000, "power": 300},
        vehicle=veh,
        vehicle_remaining_cap=75,
        route=route,
    )
    assert not ok
    assert "Vehicle capacity constraint violated" in err


def test_hard_constraint_vehicle_range():
    veh = engine.vehicles["V04"]  # max_range_km = 24.0
    route = engine.routes["R-S07"]  # distance_km = 16.0 -> round trip 32.0 km
    ok, err = check_hard_constraints(
        amount=10,
        resource=ResourceType.MEDICAL,
        depot_available={"medical": 500, "water": 1000, "power": 300},
        vehicle=veh,
        vehicle_remaining_cap=75,
        route=route,
    )
    assert not ok
    assert "Vehicle range constraint violated" in err


def test_hard_constraint_threat_zone_route_blocked():
    # Expand T01 so it intersects route R-S02 (depot (0,0) -> (14,3))
    engine.apply_threat_update(
        ThreatUpdateRequest(
            threat_id="T01",
            center=Coordinates(x=7.0, y=1.5),
            radius_km=3.0,
            severity=0.9,
            active=True,
        )
    )
    route = engine.routes["R-S02"]
    assert route.blocked is True

    veh = engine.vehicles["V01"]
    ok, err = check_hard_constraints(
        amount=10,
        resource=ResourceType.MEDICAL,
        depot_available={"medical": 500, "water": 1000, "power": 300},
        vehicle=veh,
        vehicle_remaining_cap=veh.max_capacity_units,
        route=route,
    )
    assert not ok
    assert "Threat-zone constraint violated" in err


def test_allocation_scoring_determinism_and_explanations():
    client = TestClient(app)
    r1 = client.post("/allocate", json={"trigger": "test_run_1"})
    assert r1.status_code == 200
    plan1 = r1.json()["plan"]
    assert len(plan1["allocations"]) > 0

    # Every allocation must have natural-language explanation and bounded scores
    for item in plan1["allocations"]:
        assert item["reason"]
        assert "ETA" in item["reason"]
        for k in ("urgency", "equity", "feasibility", "disruption", "composite"):
            assert 0.0 <= item["scores"][k] <= 1.0

    # Deterministic repeatability after reset
    engine.reset()
    r2 = client.post("/allocate", json={"trigger": "test_run_1"})
    plan2 = r2.json()["plan"]
    assert [(a["sector"], a["resource"], a["amount"]) for a in plan1["allocations"]] == [
        (a["sector"], a["resource"], a["amount"]) for a in plan2["allocations"]
    ]


def test_dynamic_threat_update_triggers_reallocation_and_alerts():
    client = TestClient(app)
    # First allocate & approve
    p_resp = client.post("/allocate")
    plan_id = p_resp.json()["plan"]["id"]
    app_resp = client.post(
        f"/plans/{plan_id}/approve",
        json={"actor": "commander", "reason": "Initial dispatch approved"},
    )
    assert app_resp.status_code == 200

    # Now expand threat T01 to block R-S02
    upd = client.post(
        "/threats/update",
        json={
            "threat_id": "T01",
            "center": {"x": 7.0, "y": 1.5},
            "radius_km": 3.5,
            "severity": 0.92,
            "active": True,
        },
    )
    assert upd.status_code == 200
    data = upd.json()
    assert "R-S02" in data["newly_blocked_routes"]
    assert any(a["type"] == "route_blocked" for a in data["alerts_generated"])
    # Reallocated plan must NOT assign S02
    realloc_sectors = {a["sector"] for a in data["reallocated_plan"]["allocations"]}
    assert "S02" not in realloc_sectors


def test_human_approval_reject_modify_and_audit_trail():
    client = TestClient(app)

    # 1. Reject flow
    p1 = client.post("/allocate").json()["plan"]
    rej = client.post(
        f"/plans/{p1['id']}/reject",
        json={"actor": "lead_ops", "reason": "Need more medical reserve"},
    )
    assert rej.status_code == 200
    assert rej.json()["plan"]["status"] == "rejected"

    # Cannot approve a rejected plan
    bad_app = client.post(
        f"/plans/{p1['id']}/approve",
        json={"actor": "lead_ops", "reason": "Retry"},
    )
    assert bad_app.status_code == 400

    # 2. Modify flow with hard constraint enforcement
    p2 = client.post("/allocate").json()["plan"]
    # Excessive override violating stock limit should return 400
    bad_mod = client.post(
        f"/plans/{p2['id']}/modify",
        json={
            "actor": "lead_ops",
            "reason": "Too much",
            "overrides": [{"sector": "S04", "resource": "medical", "amount": 9999}],
        },
    )
    assert bad_mod.status_code == 400

    # Valid override
    good_mod = client.post(
        f"/plans/{p2['id']}/modify",
        json={
            "actor": "lead_ops",
            "reason": "Boost S04 medical priority",
            "overrides": [{"sector": "S04", "resource": "medical", "amount": 20}],
        },
    )
    assert good_mod.status_code == 200
    mod_plan = good_mod.json()["plan"]
    assert mod_plan["status"] == "modified"

    # 3. Delivery lifecycle: allocated -> in_transit -> delivered
    first_alloc_id = mod_plan["allocations"][0]["id"]
    adv1 = client.post(f"/deliveries/{first_alloc_id}/advance")
    assert adv1.status_code == 200
    assert adv1.json()["allocation"]["delivery_status"] == "in_transit"

    adv2 = client.post(f"/deliveries/{first_alloc_id}/advance")
    assert adv2.status_code == 200
    assert adv2.json()["allocation"]["delivery_status"] == "delivered"

    # 4. Audit trail contains all events
    hist = client.get("/history").json()["history"]
    event_types = {e["event_type"] for e in hist}
    assert {"plan_generated", "plan_rejected", "plan_modified", "delivery_status_changed"}.issubset(
        event_types
    )


def test_what_if_simulation_and_websocket():
    client = TestClient(app)
    sim = client.post(
        "/simulate",
        json={
            "name": "Major Flood Surge",
            "threat_updates": [
                {
                    "threat_id": "T01",
                    "center": {"x": 7.0, "y": 1.5},
                    "radius_km": 4.0,
                    "severity": 0.95,
                    "active": True,
                }
            ],
        },
    )
    assert sim.status_code == 200
    sim_data = sim.json()
    assert "before" in sim_data and "after" in sim_data and "comparison" in sim_data
    assert "R-S02" in sim_data["comparison"]["newly_blocked_routes"]
    # Live state must remain unaffected by what-if simulation
    assert engine.routes["R-S02"].blocked is False

    # WebSocket connection test
    with client.websocket_connect("/ws") as ws:
        msg = ws.receive_json()
        assert msg["event"] == "connected"
        ws.send_text("ping")
        pong = ws.receive_json()
        assert pong["event"] == "pong"


def test_resource_shortage_predictor_and_predictive_alerts():
    client = TestClient(app)

    # 1. Default 12h prediction
    r12 = client.get("/predictions?horizon_hours=12")
    assert r12.status_code == 200
    data12 = r12.json()
    assert data12["horizon_hours"] == 12
    assert data12["summary"]["total_sectors"] == 8
    assert len(data12["predictions"]) == 8

    # Every sector prediction has burn rates, projected levels, and explanation
    for pred in data12["predictions"]:
        assert pred["explanation"]
        assert pred["overall_risk"] in ("imminent", "high", "moderate", "low")
        for res in ("medical", "water", "power"):
            fc = pred["resources"][res]
            assert fc["hourly_burn_rate"] > 0
            assert fc["projected_level"] <= fc["current"] + fc["incoming_scheduled"]

    # 2. Longer horizon (24h) should flag at least as many at-risk sectors as 2h
    r2 = client.get("/predictions?horizon_hours=2")
    r24 = client.get("/predictions?horizon_hours=24")
    assert r24.json()["summary"]["sectors_at_risk_count"] >= r2.json()["summary"]["sectors_at_risk_count"]

    # 3. Non-critical sector (S05 elevated power: 55/120) should trigger predicted_shortage alert on /allocate
    alloc = client.post("/allocate")
    assert alloc.status_code == 200
    alerts = alloc.json()["alerts_generated"]
    assert any(a["type"] == "predicted_shortage" for a in alerts)


def test_no_stock_empty_plan_zero_equity_and_approve_blocked():
    client = TestClient(app)
    engine.depot.available.medical = 0
    engine.depot.available.water = 0
    engine.depot.available.power = 0

    res = client.post("/allocate")
    assert res.status_code == 200
    plan = res.json()["plan"]
    assert len(plan["allocations"]) == 0
    assert plan["metrics"]["overall_fulfillment_pct"] == 0.0
    assert plan["metrics"]["equity_score"] == 0.0
    assert len(plan["empty_plan_diagnostics"]) > 0

    # Approve must be disabled/rejected on an empty plan
    app_res = client.post(
        f"/plans/{plan['id']}/approve",
        json={"actor": "commander", "reason": "Try approve empty"},
    )
    assert app_res.status_code == 400


def test_repeated_reruns_and_reset_three_times():
    client = TestClient(app)
    for _ in range(3):
        rst = client.post("/reset")
        assert rst.status_code == 200

        p1 = client.post("/allocate").json()["plan"]
        assert len(p1["allocations"]) > 0
        assert p1["fcfs_comparison"] is not None

        # Approve first plan, then re-run allocation -> must NOT return 0 items due to stuck vehicles
        app_res = client.post(
            f"/plans/{p1['id']}/approve",
            json={"actor": "commander", "reason": "Approve first pass"},
        )
        assert app_res.status_code == 200

        p2 = client.post("/allocate").json()["plan"]
        assert len(p2["allocations"]) > 0
