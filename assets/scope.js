/* Bid scope builder: turns answers into a scope sheet every bidder can fill in. */
(function (root) {
  "use strict";
  var COMMON = ["Drawing set and revision date this price is based on", "Panel and service capacity check, with who pays if an upgrade is needed", "Demolition and removal of abandoned wiring", "Branch circuits and devices, with counts", "Permit, inspections and who schedules them", "Cutting, patching and roof penetrations", "Shutdowns: how many, how long, after hours or not", "Panel schedules, labels and as-built drawings at closeout", "Warranty: length, and what it covers", "Exclusions, listed one per line"];
  var TYPE = {
    tenant: ["Tenant finish or build-out", ["Tenant panel and feeder: reused, relocated or new", "Exit signs and egress lighting", "Power for HVAC equipment", "Temporary power and lighting during the work", "Landlord rules, approved vendors and working hours"]],
    service: ["Service upgrade or new service", ["Load calculation behind the new service size", "Voltage and phase, confirmed with the utility", "Utility application, fees, easements and site work, each with a named owner", "Engineer-stamped one-line diagram", "Switchgear lead time in writing", "Meter release inspection and the cutover plan"]],
    lighting: ["Lighting or Energize Denver", ["Fixture count before and after", "Lighting controls, with startup and testing", "Paperwork the owner needs to certify with the city", "Lift, disposal and recycling", "Exterior and parking lot lighting, and any zoning permit"]],
    restaurant: ["Restaurant or kitchen", ["Equipment list with voltage, phase and nameplate for every item", "Hood, exhaust and make-up air power", "Connections for walk-in coolers and freezers", "Patio lighting and heaters", "Health and fire inspection dates that affect the schedule"]],
    multi: ["Apartments or HOA", ["House panels and unit panels, listed by building", "Common-area, stair and parking lighting", "Resident notices and maximum outage length", "Access to units and who provides it", "Work split by building or phase"]],
    ev: ["EV charging", ["Charger count, level and amps for each", "Load management: included or not", "Trenching, bollards, striping and accessible spaces", "Engineer-stamped plans", "Network fees and who owns the account"]]
  };
  var EXTRA = {
    fire: ["Fire alarm changes", "Fire alarm: who holds the contract, the Denver Fire permit and the testing"],
    low: ["Data, cameras or access control", "Low voltage: cable and devices, or only boxes and conduit"],
    open: ["The space stays open during work", "Phasing plan that keeps the business open, with dust, noise and safety steps"],
    lease: ["A lease or opening date drives it", "Milestone dates, with what the bidder needs from you to hit them"],
    draw: ["No drawings yet", "Design: who draws and stamps the plans, and how many revisions are included"],
    alt: ["You want options priced", "Alternates priced as separate adds or deducts"]
  };
  function make(o) {
    var t = TYPE[o.type], g = [["Every bidder answers these", COMMON], [t[0], t[1]]], x = o.extra.map(function (k) { return EXTRA[k][1]; });
    if (x.length) { g.push(["For this job", x]); }
    return g;
  }
  // Denver: does it look like plan review? Conservative reading of the city's quick permit page.
  function permit(o) {
    if (o.city !== "denver") { return "Outside Denver, ask that city's building department whether this needs plans and who must stamp them."; }
    if (o.type === "service" || o.type === "ev" || o.panel) { return "In Denver, plan on engineer-stamped plans. The city lists new or upgraded commercial services, panels, feeders, transformers and EV charging stations outside its quick permit."; }
    if (o.type === "lighting") { return "In Denver, replacement interior lighting is on the city's plan review list, with an energy and controls check. Ask about it before you order fixtures."; }
    return "In Denver, 10 or more new 20 amp single-pole circuits, any circuit over 20 amps, or new three-phase circuits call for plan review. Smaller jobs may fit a quick permit.";
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { make: make, permit: permit, TYPE: TYPE, EXTRA: EXTRA }; return; }
  var d = document, f = d.getElementById("scope"), out = d.getElementById("sheet"), pm = d.getElementById("permit"), msg = d.getElementById("copied");
  if (!f) { return; }
  function opts() { return { type: f.elements.type.value, city: f.elements.city.value, panel: f.elements.panel.checked, size: f.elements.size.value.trim().slice(0, 40), extra: [].slice.call(f.querySelectorAll("[name=extra]:checked")).map(function (i) { return i.value; }) }; }
  function run() {
    var o = opts(); out.textContent = "";
    make(o).forEach(function (g) {
      var h = d.createElement("h3"), u = d.createElement("ol"); h.textContent = g[0];
      g[1].forEach(function (t) { var l = d.createElement("li"); l.textContent = t; u.appendChild(l); });
      out.appendChild(h); out.appendChild(u);
    });
    pm.textContent = permit(o); msg.textContent = "";
  }
  function text() {
    var o = opts(), n = 0;
    return "ELECTRICAL BID SCOPE\nProject: " + TYPE[o.type][0] + (o.size ? ", " + o.size : "") + "\nFor each line, write: included, excluded or unclear.\n\n" + make(o).map(function (g) { return g[0].toUpperCase() + "\n" + g[1].map(function (t) { return ++n + ". " + t; }).join("\n"); }).join("\n\n") + "\n\nPermit note: " + permit(o) + "\n";
  }
  f.addEventListener("input", run); f.addEventListener("submit", function (e) { e.preventDefault(); });
  d.getElementById("copy").addEventListener("click", function () {
    navigator.clipboard.writeText(text()).then(function () { msg.textContent = "Copied. Paste it into your email to bidders."; }, function () { msg.textContent = "Your browser blocked copying. Use Print instead."; });
  });
  d.getElementById("print").addEventListener("click", function () { window.print(); });
  d.getElementById("send").addEventListener("click", function () { var o = opts(); root.saveTool("Scope: " + TYPE[o.type][0] + (o.size ? ", " + o.size : "") + "; " + (o.city === "denver" ? "Denver" : "outside Denver") + (o.panel ? "; new panel or service likely" : "") + (o.extra.length ? "; " + o.extra.map(function (k) { return EXTRA[k][0]; }).join("; ") : "") + "."); this.href = "/request-bids/?job=" + o.type; });
  run();
})(this);
