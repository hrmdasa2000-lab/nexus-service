"""
NEXUS SERVICE - Technician Assignment Module (python/technician_assignment.py)

Recommends the most suitable technician for a service request using a
transparent multi-factor scoring algorithm based on:
  - Required specialization match (0 or 40 points)
  - Availability status (Available=25, Busy=10, On Leave=0)
  - Current active workload penalty (-6 points per active assignment, min 0)
  - Experience in years (up to 15 points)
  - Performance rating (up to 20 points)

Uses only Python's standard library.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

DEFAULT_DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "demo-data.json"
ACTIVE_STATUSES = {"Assigned", "In Progress", "Waiting for Parts"}


def load_demo_data(data_path: Path) -> dict[str, Any]:
    """Load and validate the shared JSON dataset."""
    if not data_path.exists():
        raise FileNotFoundError(f"Dataset file not found: {data_path}")
    with data_path.open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    if "technicians" not in data or "serviceRequests" not in data:
        raise ValueError("Invalid dataset structure: missing 'technicians' or 'serviceRequests'.")
    return data


def count_active_assignments(technician_id: str, requests: list[dict[str, Any]]) -> int:
    """Count active (non-completed, non-cancelled) service requests assigned to a technician."""
    return sum(
        1
        for req in requests
        if req.get("technicianId") == technician_id and req.get("status") in ACTIVE_STATUSES
    )


def score_technician(
    tech: dict[str, Any],
    required_category: str,
    active_assignments: int,
) -> dict[str, Any]:
    """Compute a transparent suitability score (0-100) and explanation for a technician."""
    specialization_match = tech.get("specialization") == required_category
    spec_score = 40.0 if specialization_match else 0.0

    availability = tech.get("availability", "Available")
    if availability == "Available":
        avail_score = 25.0
    elif availability == "Busy":
        avail_score = 10.0
    else:
        avail_score = 0.0

    # Workload factor: max 15 points when 0 active jobs, reduced by 5 per active job.
    workload_score = max(0.0, 15.0 - (active_assignments * 5.0))

    # Experience factor: up to 10 points (capped at 12 years).
    experience_years = float(tech.get("experienceYears", 0))
    exp_score = min(10.0, round((experience_years / 12.0) * 10.0, 2))

    # Rating factor: up to 10 points (4.0-5.0 scale mapped to 0-10).
    rating = float(tech.get("rating", 4.0))
    rating_score = max(0.0, min(10.0, round((rating - 4.0) * 10.0, 2)))

    total_score = round(spec_score + avail_score + workload_score + exp_score + rating_score, 2)

    reasons = []
    if specialization_match:
        reasons.append(f"Exact specialization match ({required_category})")
    else:
        reasons.append(f"Cross-specialty fallback ({tech.get('specialization')})")
    reasons.append(f"Availability: {availability}")
    reasons.append(f"Current active workload: {active_assignments} job(s)")
    reasons.append(f"Experience: {int(experience_years)} yrs, Rating: {rating}/5.0")

    return {
        "technicianId": tech["id"],
        "name": tech["name"],
        "specialization": tech["specialization"],
        "matchingSpecialization": specialization_match,
        "availability": availability,
        "currentWorkload": active_assignments,
        "assignmentScore": total_score,
        "scoreBreakdown": {
            "specialization": spec_score,
            "availability": avail_score,
            "workload": workload_score,
            "experience": exp_score,
            "rating": rating_score,
        },
        "explanation": "; ".join(reasons),
    }


def recommend_technician(
    data: dict[str, Any],
    category: str,
    priority: str = "Medium",
    exclude_on_leave: bool = True,
) -> dict[str, Any]:
    """Rank all eligible technicians for a service request and return the top recommendation."""
    if not category or not isinstance(category, str):
        raise ValueError("Service category must be a non-empty string.")
    if priority not in {"Low", "Medium", "High", "Critical"}:
        raise ValueError("Priority must be one of: Low, Medium, High, Critical.")

    technicians = data["technicians"]
    requests = data["serviceRequests"]

    candidates = []
    for tech in technicians:
        if exclude_on_leave and tech.get("availability") == "On Leave":
            continue
        active_jobs = count_active_assignments(tech["id"], requests)
        candidates.append(score_technician(tech, category, active_jobs))

    if not candidates:
        raise RuntimeError("No eligible technicians available for assignment.")

    candidates.sort(key=lambda item: item["assignmentScore"], reverse=True)
    best = candidates[0]

    return {
        "input": {
            "requiredSpecialization": category,
            "priority": priority,
            "excludeOnLeave": exclude_on_leave,
        },
        "recommendedTechnician": {
            "technicianId": best["technicianId"],
            "name": best["name"],
            "matchingSpecialization": best["matchingSpecialization"],
            "currentWorkload": best["currentWorkload"],
            "assignmentScore": best["assignmentScore"],
            "explanation": best["explanation"],
        },
        "rankedCandidates": candidates,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="NEXUS SERVICE - Technician Assignment Engine")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA_PATH, help="Path to demo-data.json")
    parser.add_argument("--category", type=str, default="CNC & Machining", help="Required equipment category")
    parser.add_argument("--priority", type=str, default="High", help="Request priority (Low/Medium/High/Critical)")
    args = parser.parse_args()

    try:
        data = load_demo_data(args.data)
        result = recommend_technician(data, category=args.category, priority=args.priority)
        print(json.dumps(result, indent=2))
        return 0
    except Exception as exc:
        print(json.dumps({"error": str(exc)}, indent=2))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
