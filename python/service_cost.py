"""
NEXUS SERVICE - Service Cost Calculator (python/service_cost.py)

Calculates a detailed service cost breakdown from:
  - Labor hours and hourly labor rate
  - Spare parts consumed (quantity and unit price)
  - Additional service charges (travel, diagnostics, emergency dispatch)
  - Optional percentage discount (0-100%)

Uses only Python's standard library.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

DEFAULT_DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "demo-data.json"


def calculate_service_cost(
    labor_hours: float,
    hourly_rate: float,
    parts: list[dict[str, Any]],
    additional_charges: float = 0.0,
    discount_percent: float = 0.0,
) -> dict[str, Any]:
    """Validate inputs and compute an itemized service cost breakdown."""
    if labor_hours < 0:
        raise ValueError("labor_hours cannot be negative.")
    if hourly_rate < 0:
        raise ValueError("hourly_rate cannot be negative.")
    if additional_charges < 0:
        raise ValueError("additional_charges cannot be negative.")
    if not (0.0 <= discount_percent <= 100.0):
        raise ValueError("discount_percent must be between 0 and 100.")

    labor_cost = round(labor_hours * hourly_rate, 2)

    parts_breakdown = []
    parts_subtotal = 0.0
    for item in parts:
        qty = int(item.get("quantity", 0))
        unit_price = float(item.get("unitPrice", 0.0))
        if qty < 0 or unit_price < 0:
            raise ValueError("Part quantity and unitPrice must be non-negative.")
        line_total = round(qty * unit_price, 2)
        parts_subtotal += line_total
        parts_breakdown.append({
            "partId": item.get("partId", "UNKNOWN"),
            "name": item.get("name", "Spare Part"),
            "quantity": qty,
            "unitPrice": round(unit_price, 2),
            "lineTotal": line_total,
        })

    parts_subtotal = round(parts_subtotal, 2)
    additional_charges = round(additional_charges, 2)
    subtotal = round(labor_cost + parts_subtotal + additional_charges, 2)
    discount_amount = round(subtotal * (discount_percent / 100.0), 2)
    total_cost = round(subtotal - discount_amount, 2)

    return {
        "currency": "USD",
        "labor": {
            "hours": round(labor_hours, 2),
            "hourlyRate": round(hourly_rate, 2),
            "laborCost": labor_cost,
        },
        "spareParts": {
            "items": parts_breakdown,
            "partsSubtotal": parts_subtotal,
        },
        "additionalCharges": additional_charges,
        "subtotal": subtotal,
        "discount": {
            "percent": round(discount_percent, 2),
            "amount": discount_amount,
        },
        "totalCost": total_cost,
    }


def build_sample_from_dataset(data_path: Path, request_id: str) -> dict[str, Any]:
    """Load a real sample request from demo-data.json and calculate its cost."""
    if not data_path.exists():
        raise FileNotFoundError(f"Dataset file not found: {data_path}")
    with data_path.open("r", encoding="utf-8") as fh:
        data = json.load(fh)

    req = next((r for r in data.get("serviceRequests", []) if r["id"] == request_id), None)
    if req is None:
        raise ValueError(f"Service request '{request_id}' not found in dataset.")

    tech = next((t for t in data.get("technicians", []) if t["id"] == req.get("technicianId")), None)
    hourly_rate = float(tech["hourlyRate"]) if tech else 85.0

    parts_catalog = {p["id"]: p for p in data.get("spareParts", [])}
    enriched_parts = []
    for used in req.get("partsUsed", []):
        part_info = parts_catalog.get(used["partId"], {})
        enriched_parts.append({
            "partId": used["partId"],
            "name": part_info.get("name", used["partId"]),
            "quantity": used["quantity"],
            "unitPrice": used.get("unitPrice", part_info.get("unitPrice", 0)),
        })

    breakdown = calculate_service_cost(
        labor_hours=float(req.get("laborHours", 0)),
        hourly_rate=hourly_rate,
        parts=enriched_parts,
        additional_charges=float(req.get("additionalCharges", 0)),
        discount_percent=0.0,
    )
    return {
        "requestId": req["id"],
        "technician": tech["name"] if tech else "Unassigned",
        "costBreakdown": breakdown,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="NEXUS SERVICE - Service Cost Calculator")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA_PATH, help="Path to demo-data.json")
    parser.add_argument("--request-id", type=str, default="REQ-1001", help="Sample request ID from dataset")
    parser.add_argument("--discount", type=float, default=0.0, help="Optional discount percentage (0-100)")
    args = parser.parse_args()

    try:
        result = build_sample_from_dataset(args.data, args.request_id)
        if args.discount:
            cb = result["costBreakdown"]
            result["costBreakdown"] = calculate_service_cost(
                labor_hours=cb["labor"]["hours"],
                hourly_rate=cb["labor"]["hourlyRate"],
                parts=cb["spareParts"]["items"],
                additional_charges=cb["additionalCharges"],
                discount_percent=args.discount,
            )
        print(json.dumps(result, indent=2))
        return 0
    except Exception as exc:
        print(json.dumps({"error": str(exc)}, indent=2))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
