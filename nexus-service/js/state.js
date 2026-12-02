/* ==========================================================================
   NEXUS SERVICE — Centralized Application State (js/state.js)
   ========================================================================== */

window.AppState = (() => {
  const STORAGE_KEY = "nexus_service_demo_state_v1";
  const PREFS_KEY = "nexus_service_prefs_v1";

  let data = null;
  let activities = [];
  let lang = "en";
  let theme = "light";
  let activeSection = "dashboard";
  let selectedCustomerPortalId = "CUST-01";

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function init() {
    const savedPrefs = localStorage.getItem(PREFS_KEY);
    if (savedPrefs) {
      try {
        const parsed = JSON.parse(savedPrefs);
        lang = parsed.lang || "en";
        theme = parsed.theme || "light";
      } catch (_) {}
    }

    const savedState = localStorage.getItem(STORAGE_KEY);
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        if (parsed && parsed.data && Array.isArray(parsed.data.serviceRequests)) {
          data = parsed.data;
          activities = parsed.activities || [];
          return;
        }
      } catch (_) {}
    }

    reset(false);
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, activities }));
  }

  function savePrefs() {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, theme }));
  }

  function reset(notify = true) {
    data = deepClone(window.NEXUS_DEMO_DATA);
    activities = [
      { time: "Today, 09:45", text: "REQ-1021 logged by Summit Aerospace Tooling (New)" },
      { time: "Today, 09:10", text: "REQ-1020 submitted via Customer Portal (New)" },
      { time: "Yesterday", text: "REQ-1018 assigned to Nadia Mansour (Compressors & Turbines)" },
      { time: "Yesterday", text: "Low stock alert triggered for Thermal Overload Relay 45A (2 left)" }
    ];
    save();
    if (notify) {
      window.NexusUtils.showToast(
        lang === "fa" ? "داده‌های دمو به حالت اولیه بازنشانی شد." : "Demo data restored to initial state.",
        "success"
      );
    }
  }

  function logActivity(text) {
    activities.unshift({
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      text
    });
    if (activities.length > 20) activities.pop();
    save();
  }

  function getCustomer(id) {
    return data.customers.find((c) => c.id === id) || null;
  }

  function getEquipment(customerId, equipmentId) {
    const cust = getCustomer(customerId);
    if (!cust) return null;
    return cust.equipment.find((e) => e.id === equipmentId) || null;
  }

  function getTechnician(id) {
    return data.technicians.find((t) => t.id === id) || null;
  }

  function getPart(id) {
    return data.spareParts.find((p) => p.id === id) || null;
  }

  function recalculateRequestCost(req) {
    const tech = getTechnician(req.technicianId);
    const rate = tech ? Number(tech.hourlyRate) : 85;
    const laborCost = (Number(req.laborHours) || 0) * rate;
    const partsCost = (req.partsUsed || []).reduce(
      (sum, p) => sum + (Number(p.quantity) || 0) * (Number(p.unitPrice) || 0),
      0
    );
    const extra = Number(req.additionalCharges) || 0;
    req.totalCost = Math.round((laborCost + partsCost + extra) * 100) / 100;
  }

  function createRequest({ customerId, equipmentId, priority, description }) {
    const eq = getEquipment(customerId, equipmentId);
    const cust = getCustomer(customerId);
    if (!cust || !eq) return null;

    const maxNum = data.serviceRequests.reduce((max, r) => {
      const n = parseInt(r.id.replace("REQ-", ""), 10);
      return Number.isFinite(n) && n > max ? n : max;
    }, 1000);

    const today = new Date().toISOString().slice(0, 10);
    const estDate = new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10);

    const newReq = {
      id: `REQ-${maxNum + 1}`,
      customerId,
      equipmentId,
      category: eq.category,
      description: description.trim(),
      priority: priority || "Medium",
      status: "New",
      requestDate: today,
      estimatedCompletion: estDate,
      completedDate: null,
      technicianId: null,
      laborHours: 0,
      additionalCharges: 0,
      partsUsed: [],
      totalCost: 0,
      notes: "Submitted via NEXUS SERVICE."
    };

    data.serviceRequests.unshift(newReq);
    logActivity(`${newReq.id} created for ${cust.company} (${eq.name})`);
    save();
    return newReq;
  }

  function assignTechnician(requestId, technicianId) {
    const req = data.serviceRequests.find((r) => r.id === requestId);
    const tech = getTechnician(technicianId);
    if (!req || !tech) return false;

    req.technicianId = technicianId;
    if (req.status === "New" || req.status === "Pending") {
      req.status = "Assigned";
    }
    recalculateRequestCost(req);
    logActivity(`${req.id} assigned to ${tech.name}`);
    save();
    return true;
  }

  function updateRequest(requestId, updates) {
    const req = data.serviceRequests.find((r) => r.id === requestId);
    if (!req) return false;

    Object.assign(req, updates);
    if (updates.status === "Completed" && !req.completedDate) {
      req.completedDate = new Date().toISOString().slice(0, 10);
    }
    recalculateRequestCost(req);
    logActivity(`${req.id} updated (${req.status})`);
    save();
    return true;
  }

  function consumeSparePart(requestId, partId, qty) {
    const req = data.serviceRequests.find((r) => r.id === requestId);
    const part = getPart(partId);
    const count = parseInt(qty, 10);
    if (!req || !part || !Number.isFinite(count) || count <= 0) {
      return { ok: false, error: "Invalid part or quantity." };
    }
    if (part.quantity < count) {
      return { ok: false, error: `Insufficient stock for ${part.name} (Available: ${part.quantity}).` };
    }

    part.quantity -= count;
    part.lastUpdated = new Date().toISOString().slice(0, 10);

    const existing = req.partsUsed.find((p) => p.partId === partId);
    if (existing) {
      existing.quantity += count;
    } else {
      req.partsUsed.push({ partId, quantity: count, unitPrice: part.unitPrice });
    }

    recalculateRequestCost(req);
    logActivity(`${count}x ${part.name} consumed on ${req.id} (Stock left: ${part.quantity})`);
    save();
    return { ok: true };
  }

  function adjustInventory(partId, delta) {
    const part = getPart(partId);
    if (!part) return { ok: false, error: "Part not found." };
    const nextQty = part.quantity + delta;
    if (nextQty < 0) {
      return { ok: false, error: "Inventory quantity cannot become negative." };
    }
    part.quantity = nextQty;
    part.lastUpdated = new Date().toISOString().slice(0, 10);
    logActivity(`Inventory updated: ${part.name} (${delta >= 0 ? "+" : ""}${delta}) -> ${part.quantity}`);
    save();
    return { ok: true };
  }

  function updateTechnicianAvailability(techId, availability) {
    const tech = getTechnician(techId);
    if (!tech) return false;
    tech.availability = availability;
    logActivity(`${tech.name} availability set to ${availability}`);
    save();
    return true;
  }

  function getMetrics() {
    const reqs = data.serviceRequests;
    const total = reqs.length;
    const pending = reqs.filter((r) => r.status === "New" || r.status === "Pending").length;
    const inProgress = reqs.filter((r) => ["Assigned", "In Progress", "Waiting for Parts"].includes(r.status)).length;
    const completedList = reqs.filter((r) => r.status === "Completed");
    const completed = completedList.length;
    const activeTechs = data.technicians.filter((t) => t.availability !== "On Leave").length;
    const revenue = completedList.reduce((sum, r) => sum + (Number(r.totalCost) || 0), 0);

    const durations = completedList
      .filter((r) => r.requestDate && r.completedDate)
      .map((r) => Math.max(0, Math.round((new Date(r.completedDate) - new Date(r.requestDate)) / 86400000)));
    const avgDays = durations.length ? (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(1) : "0.0";

    const lowStock = data.spareParts.filter((p) => p.quantity <= p.minStock);

    return {
      total,
      pending,
      inProgress,
      completed,
      activeTechs,
      revenue,
      avgDays,
      lowStockCount: lowStock.length,
      lowStockParts: lowStock
    };
  }

  return {
    init,
    save,
    savePrefs,
    reset,
    get data() { return data; },
    get activities() { return activities; },
    get lang() { return lang; },
    set lang(v) { lang = v; savePrefs(); },
    get theme() { return theme; },
    set theme(v) { theme = v; savePrefs(); },
    get activeSection() { return activeSection; },
    set activeSection(v) { activeSection = v; },
    get selectedCustomerPortalId() { return selectedCustomerPortalId; },
    set selectedCustomerPortalId(v) { selectedCustomerPortalId = v; },
    getCustomer,
    getEquipment,
    getTechnician,
    getPart,
    createRequest,
    assignTechnician,
    updateRequest,
    consumeSparePart,
    adjustInventory,
    updateTechnicianAvailability,
    getMetrics
  };
})();
