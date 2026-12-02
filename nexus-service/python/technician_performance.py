"""
NEXUS SERVICE - Technician Performance Analysis (python/technician_performance.py)

Analyzes technician performance from service request records.

Methodology:
  - Completed jobs: count of requests with status == "Completed" in the dataset
    plus historical completedJobsBase if requested (reported separately for clarity).
  - Average completion time (days): mean of (completedDate - requestDate) across
    completed jobs for that technician.
  - Total working hours: sum of laborHours across assigned requests.
  - Current workload: count of active jobs (Assigned, In Progress, Waiting for Parts).
  - Completion rate (%): completed_jobs / (completed_jobs + active_jobs) * 100.
  - Performance score (0-100): weighted composite of:
      * Base customer rating (50% weight, scaled 0-50)
      * Completion rate (30% weight, scaled 0-30)
      * Turnaround efficiency (20% weight; <= 2 days = 20 pts, -4 pts per extra day)

Uses only Python's standard library.
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime
from pathlib import Path
from typing import Any

DEFAULT_DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "demo-data.json"
ACTIVE_STATUSES = {"Assigned", "In Progress", "Waiting for Parts"}


def parse_date(value: str | None) -> datetime | None:
    if not value:
        return None
    return datetime.strptime(value, "%Y-%m-%d")


def analyze_technicians(data: dict[str, Any]) -> dict[str, Any]:
    """Calculate per-technician performance metrics and team summary."""
    technicians = data.get("technicians", [])
    requests = data.get("serviceRequests", [])
    if not technicians:
        raise ValueError("No technicians found in dataset.")

    reports = []
    for tech in technicians:
        tid = tech["id"]
        assigned = [r for r in requests if r.get("technicianId") == tid]
        completed = [r for r in assigned if r.get("status") == "Completed"]
        active = [r for r in assigned if r.get("status") in ACTIVE_STATUSES]

        durations = []
        for req in completed:
            start = parse_date(req.get("requestDate"))
            end = parse_date(req.get("completedDate"))
            if start and end and end >= start:
                durations.append((end - start).days)

        avg_completion_days = round(sum(durations) / len(durations), 2) if durations else 0.0
        total_hours = round(sum(float(r.get("laborHours", 0)) for r in assigned), 2)

        denom = len(completed) + len(active)
        completion_rate = round((len(completed) / denom) * 100.0, 1) if denom > 0 else 100.0

        rating = float(tech.get("rating", 4.5))
        rating_component = (rating / 5.0) * 50.0
        completion_component = (completion_rate / 100.0) * 30.0
        turnaround_component = max(0.0, min(20.0, 20.0 - max(0.0, avg_completion_days - 2.0) * 4.0))
        performance_score = round(rating_component + completion_component + turnaround_component, 1)

        reports.append({
            "technicianId": tid,
            "name": tech["name"],
            "specialization": tech["specialization"],
            "availability": tech.get("availability", "Available"),
            "completedJobsInPeriod": len(completed),
            "historicalCompletedJobs": int(tech.get("completedJobsBase", 0)) + len(completed),
            "activeWorkload": len(active),
            "averageCompletionDays": avg_completion_days,
            "totalWorkingHours": total_hours,
            "completionRatePercent": completion_rate,
            "rating": rating,
            "performanceScore": performance_score,
        })

    reports.sort(key=lambda item: item["performanceScore"], reverse=True)

    return {
        "methodology": "Composite score = 50% Rating + 30% Completion Rate + 20% Turnaround Efficiency",
        "teamSummary": {
            "totalTechnicians": len(reports),
            "topPerformer": reports[0]["name"] if reports else None,
            "averageTeamScore": round(sum(r["performanceScore"] for r in reports) / len(reports), 1),
            "totalHoursLogged": round(sum(r["totalWorkingHours"] for r in reports), 1),
        },
        "technicians": reports,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="NEXUS SERVICE - Technician Performance Analysis")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA_PATH, help="Path to demo-data.json")
    args = parser.parse_args()

    try:
        if not args.data.exists():
            raise FileNotFoundError(f"Dataset file not found: {args.data}")
        with args.data.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
        result = analyze_technicians(data)
        print(json.dumps(result, indent=2))
        return 0
    except Exception as exc:
        print(json.dumps({"error": str(exc)}, indent=2))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
