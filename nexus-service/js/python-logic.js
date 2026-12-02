/* ==========================================================================
   NEXUS SERVICE — Python Business Logic Showcase (js/python-logic.js)
   ========================================================================== */

window.NexusPythonLogic = (() => {
  const MODULES = [
    {
      file: "python/technician_assignment.py",
      title: "1. Technician Assignment Engine",
      desc: "Ranks eligible technicians using a transparent 100-point scoring model: Specialization match (40 pts), Availability (25 pts), Workload (15 pts), Experience (10 pts), and Rating (10 pts).",
      cmd: "python python/technician_assignment.py --category \"CNC & Machining\" --priority High",
      sampleOutput: `{
  "input": {
    "requiredSpecialization": "CNC & Machining",
    "priority": "High",
    "excludeOnLeave": true
  },
  "recommendedTechnician": {
    "technicianId": "TECH-01",
    "name": "Marcus Vance",
    "matchingSpecialization": true,
    "currentWorkload": 0,
    "assignmentScore": 98.17,
    "explanation": "Exact specialization match (CNC & Machining); Availability: Available; Current active workload: 0 job(s); Experience: 11 yrs, Rating: 4.9/5.0"
  }
}`
    },
    {
      file: "python/service_cost.py",
      title: "2. Service Cost Calculator",
      desc: "Computes itemized service costs from labor hours, technician hourly rate, consumed spare parts, additional charges, and optional discounts with full input validation.",
      cmd: "python python/service_cost.py --request-id REQ-1001",
      sampleOutput: `{
  "requestId": "REQ-1001",
  "technician": "Marcus Vance",
  "costBreakdown": {
    "currency": "USD",
    "labor": { "hours": 6.5, "hourlyRate": 95.0, "laborCost": 617.5 },
    "spareParts": {
      "items": [{ "partId": "PART-01", "name": "Ceramic Spindle Bearing Set", "quantity": 1, "unitPrice": 420.0, "lineTotal": 420.0 }],
      "partsSubtotal": 420.0
    },
    "additionalCharges": 120.0,
    "subtotal": 1157.5,
    "discount": { "percent": 0.0, "amount": 0.0 },
    "totalCost": 1157.5
  }
}`
    },
    {
      file: "python/technician_performance.py",
      title: "3. Technician Performance Analysis",
      desc: "Evaluates each technician's completed jobs, average turnaround time, total working hours, completion rate, and weighted 0-100 performance score.",
      cmd: "python python/technician_performance.py",
      sampleOutput: `{
  "methodology": "Composite score = 50% Rating + 30% Completion Rate + 20% Turnaround Efficiency",
  "teamSummary": {
    "totalTechnicians": 8,
    "topPerformer": "Marcus Vance",
    "averageTeamScore": 92.4,
    "totalHoursLogged": 73.0
  }
}`
    },
    {
      file: "python/service_analytics.py",
      title: "4. Service Statistical Reporting",
      desc: "Aggregates operational KPIs across data/demo-data.json: status/priority distributions, monthly volume & revenue, average repair duration, and top equipment categories.",
      cmd: "python python/service_analytics.py",
      sampleOutput: `{
  "totalRequests": 22,
  "averageRepairDurationDays": 1.83,
  "totalServiceRevenue": 14109.0,
  "requestsByStatus": {
    "Completed": 12,
    "In Progress": 3,
    "Assigned": 2,
    "New": 2,
    "Waiting for Parts": 1,
    "Pending": 1,
    "Cancelled": 1
  }
}`
    },
    {
      file: "python/service_estimator.py",
      title: "5. Estimated Completion Time",
      desc: "Deterministic demonstration heuristic estimating labor hours and turnaround days from service category, equipment complexity, severity, technician experience, and queue workload.",
      cmd: "python python/service_estimator.py --category \"CNC & Machining\" --severity High --experience 11 --workload 1",
      sampleOutput: `{
  "modelType": "Demonstration Heuristic Estimator (Non-Production)",
  "estimate": {
    "estimatedLaborHours": 8.0,
    "estimatedTurnaroundDays": 3,
    "explanation": "Base 6.0h for CNC & Machining adjusted by 1.2x (Precision equipment), 1.35x (High severity), and 0.82x experience factor (11 yrs). Added 0.75 day(s) for 1 active job(s) in queue."
  }
}`
    }
  ];

  function render(container) {
    const { t, escapeHtml } = window.NexusUtils;

    container.innerHTML = `
      <div class="python-notice">
        <strong>${t("navPython")} — ${t("demoModeBadge")}</strong><br/>
        ${t("pythonNotice")}
      </div>

      <div style="display:flex;flex-direction:column;gap:16px;">
        ${MODULES.map((mod) => `
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">${escapeHtml(mod.title)}</h3>
                <div style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono);">${escapeHtml(mod.file)}</div>
              </div>
            </div>
            <div class="card-body">
              <p style="margin:0 0 12px 0;color:var(--text-secondary);">${escapeHtml(mod.desc)}</p>
              <div style="font-size:12px;font-weight:600;color:var(--text-muted);">${t("cliCommand")}</div>
              <pre class="code-block">${escapeHtml(mod.cmd)}</pre>
              <div style="font-size:12px;font-weight:600;color:var(--text-muted);margin-top:12px;">${t("sampleOutput")}</div>
              <pre class="code-block">${escapeHtml(mod.sampleOutput)}</pre>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  return { render };
})();
