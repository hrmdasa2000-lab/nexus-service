"""
NEXUS SERVICE - Service Statistical Reporting (python/service_analytics.py)

Generates operational statistics from service request records:
  - Total requests
  - Requests by status
  - Requests by priority
  - Monthly request volume
  - Average repair duration (days)
  - Total service revenue (USD)
  - Most common service categories

Uses only Python's standard library.
"""

from __future__ import annotations

import argparse
import json
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any

DEFAULT_DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "demo-data.json"


def generate_analytics(data: dict[str, Any]) -> dict[str, Any]:
    """Compute operational KPIs and distributions from service request records."""
    requests = data.get("serviceRequests", [])
    if not isinstance(requests, list) or not requests:
        raise ValueError("Dataset must contain a non-empty 'serviceRequests' list.")

    by_status: Counter[str] = Counter()
    by_priority: Counter[str] = Counter()
    by_category: Counter[str] = Counter()
    monthly_volume: defaultdict[str, int] = defaultdict(int)
    monthly_revenue: defaultdict[str, float] = defaultdict(float)

    repair_durations: list[int] = []
    total_revenue = 0.0

    for req in requests:
        status = req.get("status", "Unknown")
        priority = req.get("priority", "Medium")
        category = req.get("category", "General")

        by_status[status] += 1
        by_priority[priority] += 1
        by_category[category] += 1

        req_date_str = req.get("requestDate", "")
        if len(req_date_str) >= 7:
            month_key = req_date_str[:7]
            monthly_volume[month_key] += 1
            if status == "Completed":
                monthly_revenue[month_key] += float(req.get("totalCost", 0))

        if status == "Completed":
            total_cost = float(req.get("totalCost", 0))
            total_revenue += total_cost
            comp_str = req.get("completedDate")
            if req_date_str and comp_str:
                start = datetime.strptime(req_date_str, "%Y-%m-%d")
                end = datetime.strptime(comp_str, "%Y-%m-%d")
                if end >= start:
                    repair_durations.append((end - start).days)

    avg_duration_days = (
        round(sum(repair_durations) / len(repair_durations), 2) if repair_durations else 0.0
    )

    sorted_months = sorted(monthly_volume.keys())
    monthly_series = [
        {
            "month": m,
            "requests": monthly_volume[m],
            "completedRevenue": round(monthly_revenue[m], 2),
        }
        for m in sorted_months
    ]

    return {
        "totalRequests": len(requests),
        "requestsByStatus": dict(by_status),
        "requestsByPriority": dict(by_priority),
        "mostCommonCategories": [
            {"category": cat, "count": count} for cat, count in by_category.most_common()
        ],
        "averageRepairDurationDays": avg_duration_days,
        "totalServiceRevenue": round(total_revenue, 2),
        "monthlyActivity": monthly_series,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="NEXUS SERVICE - Service Analytics Report")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA_PATH, help="Path to demo-data.json")
    args = parser.parse_args()

    try:
        if not args.data.exists():
            raise FileNotFoundError(f"Dataset file not found: {args.data}")
        with args.data.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
        report = generate_analytics(data)
        print(json.dumps(report, indent=2))
        return 0
    except Exception as exc:
        print(json.dumps({"error": str(exc)}, indent=2))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
