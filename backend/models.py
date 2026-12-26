"""Pydantic data models for ResilientEdge AI."""

from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any, Optional
from pydantic import BaseModel, Field


class ResourceType(str, Enum):
    MEDICAL = "medical"
    WATER = "water"
    POWER = "power"


class SectorStatus(str, Enum):
    STABLE = "stable"
    ELEVATED = "elevated"
    CRITICAL = "critical"


class VehicleStatus(str, Enum):
    IDLE = "idle"
    ASSIGNED = "assigned"
    IN_TRANSIT = "in_transit"
    OUT_OF_RANGE = "out_of_range"


class DeliveryStatus(str, Enum):
    ALLOCATED = "allocated"
    IN_TRANSIT = "in_transit"
    DELIVERED = "delivered"


class PlanStatus(str, Enum):
    PENDING_APPROVAL = "pending_approval"
    APPROVED = "approved"
    MODIFIED = "modified"
    REJECTED = "rejected"
    SUPERSEDED = "superseded"


class AlertSeverity(str, Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class AlertType(str, Enum):
    SHORTAGE_THRESHOLD = "shortage_threshold"
    PREDICTED_SHORTAGE = "predicted_shortage"
    ROUTE_BLOCKED = "route_blocked"
    DEMAND_SPIKE = "demand_spike"
    PLAN_INFEASIBLE = "plan_infeasible"
    THREAT_ESCALATION = "threat_escalation"


class ShortageRiskLevel(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    IMMINENT = "imminent"


class Coordinates(BaseModel):
    x: float
    y: float


class ResourceLevels(BaseModel):
    medical: int = Field(ge=0, description="Medical kits")
    water: int = Field(ge=0, description="Water in liters")
    power: int = Field(ge=0, description="Power units (kWh)")


class Sector(BaseModel):
    id: str
    name: str
    population: int = Field(gt=0)
    coordinates: Coordinates
    distance_km: float = Field(ge=0)
    vulnerability: float = Field(ge=0.0, le=1.0, description="0=low, 1=highest vulnerability")
    current_levels: ResourceLevels
    target_levels: ResourceLevels
    historical_received: ResourceLevels = Field(
        default_factory=lambda: ResourceLevels(medical=0, water=0, power=0)
    )
    status: SectorStatus = SectorStatus.STABLE


class DepotStock(BaseModel):
    name: str = "Central Relief Depot"
    coordinates: Coordinates = Field(default_factory=lambda: Coordinates(x=0.0, y=0.0))
    available: ResourceLevels
    initial: ResourceLevels


class Vehicle(BaseModel):
    id: str
    name: str
    max_capacity_units: int = Field(gt=0, description="Total weighted cargo capacity units")
    used_capacity_units: int = Field(default=0, ge=0)
    max_range_km: float = Field(gt=0)
    remaining_range_km: float = Field(ge=0)
    speed_kmh: float = Field(gt=0)
    status: VehicleStatus = VehicleStatus.IDLE
    assigned_sector_id: Optional[str] = None


class ThreatZone(BaseModel):
    id: str
    name: str
    threat_type: str
    center: Coordinates
    radius_km: float = Field(gt=0)
    severity: float = Field(ge=0.0, le=1.0)
    active: bool = True
    affected_route_ids: list[str] = Field(default_factory=list)


class Route(BaseModel):
    id: str
    from_id: str = "DEPOT"
    to_sector_id: str
    distance_km: float = Field(gt=0)
    estimated_time_min: float = Field(gt=0)
    waypoints: list[Coordinates] = Field(default_factory=list)
    blocked: bool = False
    blocking_threat_ids: list[str] = Field(default_factory=list)
    risk_score: float = Field(default=0.0, ge=0.0, le=1.0)


class AllocationScores(BaseModel):
    urgency: float = Field(ge=0.0, le=1.0)
    equity: float = Field(ge=0.0, le=1.0)
    feasibility: float = Field(ge=0.0, le=1.0)
    disruption: float = Field(ge=0.0, le=1.0)
    composite: float = Field(ge=0.0, le=1.0)


class AllocationItem(BaseModel):
    id: str
    sector: str
    sector_name: str
    resource: ResourceType
    amount: int = Field(gt=0)
    vehicle_id: str
    route_id: str
    estimated_eta_min: float
    reason: str
    scores: AllocationScores
    constraints_satisfied: bool = True
    delivery_status: DeliveryStatus = DeliveryStatus.ALLOCATED


class PlanMetrics(BaseModel):
    overall_fulfillment_pct: float
    medical_fulfillment_pct: float
    water_fulfillment_pct: float
    power_fulfillment_pct: float
    equity_score: float
    total_allocated_units: int
    unmet_critical_sectors: list[str] = Field(default_factory=list)


class FcfsComparison(BaseModel):
    ai_people_reached: int = 0
    fcfs_people_reached: int = 0
    ai_critical_needs_met: int = 0
    fcfs_critical_needs_met: int = 0
    ai_med_kits: int = 0
    fcfs_med_kits: int = 0
    ai_water_l: int = 0
    fcfs_water_l: int = 0
    ai_power_kwh: int = 0
    fcfs_power_kwh: int = 0
    ai_unmet_med: int = 0
    fcfs_unmet_med: int = 0
    ai_unmet_water: int = 0
    fcfs_unmet_water: int = 0
    ai_unmet_power: int = 0
    fcfs_unmet_power: int = 0
    ai_fulfillment_pct: float = 0.0
    fcfs_fulfillment_pct: float = 0.0


class UnservedVillageInfo(BaseModel):
    sector_id: str
    sector_name: str
    reason: str
    next_action: str


class AllocationPlan(BaseModel):
    id: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    status: PlanStatus = PlanStatus.PENDING_APPROVAL
    trigger: str = "manual_allocation"
    allocations: list[AllocationItem] = Field(default_factory=list)
    metrics: PlanMetrics
    rejected_constraints_log: list[str] = Field(default_factory=list)
    conflict_resolutions: list[str] = Field(default_factory=list)
    empty_plan_diagnostics: list[str] = Field(default_factory=list)
    unserved_urgent_villages: list[UnservedVillageInfo] = Field(default_factory=list)
    fcfs_comparison: Optional[FcfsComparison] = None
    reviewed_by: Optional[str] = None
    review_reason: Optional[str] = None
    reviewed_at: Optional[str] = None


class Alert(BaseModel):
    id: str
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    type: AlertType
    severity: AlertSeverity
    title: str
    message: str
    sector_id: Optional[str] = None
    threat_id: Optional[str] = None
    route_id: Optional[str] = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class AuditEntry(BaseModel):
    id: Optional[int] = None
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    event_type: str
    plan_id: Optional[str] = None
    actor: str = "system"
    summary: str
    details: dict[str, Any] = Field(default_factory=dict)


# --- Request Models ---

class AllocateRequest(BaseModel):
    trigger: str = "manual_allocation"
    weights: Optional[dict[str, float]] = None


class ThreatUpdateRequest(BaseModel):
    threat_id: Optional[str] = None
    name: Optional[str] = None
    threat_type: str = "flood_surge"
    center: Optional[Coordinates] = None
    radius_km: Optional[float] = Field(default=None, gt=0)
    severity: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    active: bool = True
    sector_demand_spike: Optional[dict[str, ResourceLevels]] = None


class PlanDecisionRequest(BaseModel):
    actor: str = "operator"
    reason: str = Field(min_length=1, description="Human rationale for decision")


class AllocationOverride(BaseModel):
    sector: str
    resource: ResourceType
    amount: int = Field(gt=0)
    vehicle_id: Optional[str] = None


class PlanModifyRequest(BaseModel):
    actor: str = "operator"
    reason: str = Field(min_length=1)
    overrides: list[AllocationOverride] = Field(min_length=1)


class SimulateRequest(BaseModel):
    name: str = "What-If Scenario"
    threat_updates: list[ThreatUpdateRequest] = Field(default_factory=list)
    depot_stock_delta: Optional[ResourceLevels] = None
    sector_demand_override: Optional[dict[str, ResourceLevels]] = None
    weights: Optional[dict[str, float]] = None


class DeliveryAdvanceRequest(BaseModel):
    actor: str = "dispatcher"
    notes: Optional[str] = None
