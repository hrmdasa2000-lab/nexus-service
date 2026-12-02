# NEXUS SERVICE — Smart Service Management & Maintenance Platform

**NEXUS SERVICE** is an interactive portfolio demonstration of an enterprise industrial equipment service management platform. It demonstrates customer service request intake, technician dispatch, repair tracking, spare parts inventory control, cost calculation, operational analytics, bilingual EN/FA (LTR/RTL) UI, and standalone Python business logic modules.

> **Portfolio Demo Notice:** This project is a lightweight demonstration application, not a production system. It requires no frameworks, no Node.js/npm, no database, and no third-party Python packages.

---

## Architecture (Mode A — Lightweight Local Demo)

- **Frontend (`index.html`, `css/`, `js/`):** Runs 100% locally in any modern browser using HTML5, CSS3, Vanilla ES6+ JavaScript, native SVG charts, and `localStorage` persistence (with a **Reset Demo Data** option in Settings).
- **Shared Dataset (`data/demo-data.json` & `js/data.js`):** Contains 22 service requests, 8 technicians, 12 customers with registered equipment, and 15 spare parts.
- **Python Business Logic (`python/`):** Five standalone Python 3 modules using only Python's standard library. They execute independently from the command line and output structured JSON. The frontend does **not** fake a live Python backend; instead, the **Python Logic** section documents each algorithm, its CLI command, and prepared sample JSON output.

---

## Project Structure

```text
nexus-service/
├── index.html
├── README.md
├── css/
│   ├── style.css
│   ├── dashboard.css
│   ├── components.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── data.js
│   ├── state.js
│   ├── navigation.js
│   ├── dashboard.js
│   ├── requests.js
│   ├── technicians.js
│   ├── inventory.js
│   ├── customers.js
│   ├── reports.js
│   ├── python-logic.js
│   ├── translations.js
│   └── utils.js
├── data/
│   └── demo-data.json
└── python/
    ├── technician_assignment.py
    ├── service_cost.py
    ├── technician_performance.py
    ├── service_analytics.py
    └── service_estimator.py
```

---

## How to Run the Frontend

1. Open `index.html` directly in any modern browser (Chrome, Edge, Firefox), **or**
2. Serve the folder with any static file server (for example, `python -m http.server 8080` if Python is installed) and visit `http://localhost:8080`.

---

## How to Execute the Python Modules

Ensure Python 3.9+ is installed and run from the `nexus-service/` root directory:

```bash
python python/technician_assignment.py --category "CNC & Machining" --priority High
python python/service_cost.py --request-id REQ-1001
python python/technician_performance.py
python python/service_analytics.py
python python/service_estimator.py --category "CNC & Machining" --severity High --experience 11 --workload 1
```

All five modules use only Python's standard library (`json`, `argparse`, `pathlib`, `datetime`, `collections`, `math`) and output valid JSON to stdout.

---

## Implemented Features

- **Dashboard:** Live KPIs, SVG status donut chart, monthly activity bar chart, technician performance bars, recent requests, and activity feed.
- **Service Requests:** Search, multi-filter (status, priority, category), sorting, create/edit modals, technician assignment, status updates, labor/charges, and spare part consumption.
- **Technicians:** Search/filter, availability status updates, workload & rating cards, and profile/task modal.
- **Inventory:** Search/filter, low-stock alerts, stock-in/stock-out controls with negative-stock prevention, and automatic deduction when parts are consumed on a repair.
- **Customer Portal:** Distinct portal layout with customer switcher, registered equipment list, new request submission, live status tracking, and itemized invoice modal.
- **Reports & Analytics:** Real-time calculations for category distribution, spare parts consumption, and technician revenue/productivity.
- **Bilingual & Themes:** Instant English (LTR) / Persian (RTL) switching and Light / Dark mode.

## Known Limitations

- Data persistence is browser-local via `localStorage` (no multi-user backend or database).
- Python modules run independently via CLI (Mode A) rather than over a live HTTP server.
- `service_estimator.py` uses a deterministic heuristic model for demonstration purposes rather than a trained ML model.
