"""
NEXUS SERVICE - Estimated Completion Time Module (python/service_estimator.py)

NOTE: This is a deterministic demonstration estimation model using weighted
heuristics — not a production machine-learning prediction model.

Estimates service duration (in hours and business days) using:
  - Service category base hours
  - Equipment complexity factor
  - Problem severity (Low / Medium / High / Critical)
  - Technician experience (years)
  - Current technician workload (active jobs)

Uses only Python's standard library.
"""

from __future__ import annotations

import argparse
import json
import math
from typing import Any

CATEGORY_BASE_HOURS = {
    "CNC & Machining": 6.0,
    "Robotics & Automation": 7.5,
    "Hydraulics & Pneumatics": 5.0,
    "Industrial Electrical": 4.5,
    "HVAC & Chillers": 5.5,
    "Compressors & Turbines": 6.5,
}

SEVERITY_MULTIPLIERS = {
    "Low": 0.75,
    "Medium": 1.0,
    "High": 1.35,
    "Critical": 1.65,
}

EQUIPMENT_COMPLEXITY = {
    "Standard": 1.0,
    "Precision": 1.2,
    "Heavy Industrial": 1.35,
}


def estimate_completion_time(
    category: str,
    equipment_type: str = "Precision",
    severity: str = "High",
    technician_experience_years: int = 8,
    current_workload: int = 1,
) -> dict[str, Any]:
    """Estimate repair duration in hours and days with a transparent explanation."""
    if category not in CATEGORY_BASE_HOURS:
        raise ValueError(f"Unsupported category '{category}'. Valid: {list(CATEGORY_BASE_HOURS)}")
    if equipment_type not in EQUIPMENT_COMPLEXITY:
        raise ValueError(f"Unsupported equipment_type '{equipment_type}'. Valid: {list(EQUIPMENT_COMPLEXITY)}")
    if severity not in SEVERITY_MULTIPLIERS:
        raise ValueError(f"Unsupported severity '{severity}'. Valid: {list(SEVERITY_MULTIPLIERS)}")
    if technician_experience_years < 0 or current_workload < 0:
        raise ValueError("Experience years and workload must be non-negative.")

    base_hours = CATEGORY_BASE_HOURS[category]
    complexity_mult = EQUIPMENT_COMPLEXITY[equipment_type]
    severity_mult = SEVERITY_MULTIPLIERS[severity]

    # Experienced technicians work slightly faster (up to 20% reduction at 12+ years).
    exp_factor = max(0.80, 1.0 - min(technician_experience_years, 12) * 0.016)
    estimated_labor_hours = round(base_hours * complexity_mult * severity_mult * exp_factor, 1)

    # Queue delay: each active job adds ~0.75 business days before/between dispatch.
    dispatch_delay_days = round(current_workload * 0.75, 2)
    repair_days = estimated_labor_hours / 6.0  # Assume 6 productive wrench hours/day
    total_estimated_days = max(1, math.ceil(repair_days + dispatch_delay_days))

    explanation = (
        f"Base {base_hours}h for {category} adjusted by {complexity_mult}x ({equipment_type} equipment), "
        f"{severity_mult}x ({severity} severity), and {round(exp_factor, 2)}x experience factor "
        f"({technician_experience_years} yrs). Added {dispatch_delay_days} day(s) for "
        f"{current_workload} active job(s) in queue."
    )

    return {
        "modelType": "Demonstration Heuristic Estimator (Non-Production)",
        "input": {
            "category": category,
            "equipmentType": equipment_type,
            "severity": severity,
            "technicianExperienceYears": technician_experience_years,
            "currentWorkload": current_workload,
        },
        "estimate": {
            "estimatedLaborHours": estimated_labor_hours,
            "estimatedTurnaroundDays": total_estimated_days,
            "explanation": explanation,
        },
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="NEXUS SERVICE - Service Completion Estimator")
    parser.add_argument("--category", type=str, default="CNC & Machining", help="Service category")
    parser.add_argument("--equipment-type", type=str, default="Precision", help="Standard / Precision / Heavy Industrial")
    parser.add_argument("--severity", type=str, default="High", help="Low / Medium / High / Critical")
    parser.add_argument("--experience", type=int, default=11, help="Technician experience in years")
    parser.add_argument("--workload", type=int, default=1, help="Current active assignments")
    args = parser.parse_args()

    try:
        result = estimate_completion_time(
            category=args.category,
            equipment_type=args.equipment_type,
            severity=args.severity,
            technician_experience_years=args.experience,
            current_workload=args.workload,
        )
        print(json.dumps(result, indent=2))
        return 0
    except Exception as exc:
        print(json.dumps({"error": str(exc)}, indent=2))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
