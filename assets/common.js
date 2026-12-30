/* Menu, reveal and request form. */
(function () {
  "use strict";
  var d = document, shown = Date.now(), LEAD = "https://clients.eyetoad.com/lead/send.php";
  var menu = d.querySelector(".menu"), nav = d.getElementById("nav");
  if (menu && nav) {
    menu.addEventListener("click", function () { var o = nav.classList.toggle("open"); menu.setAttribute("aria-expanded", String(o)); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); menu.focus(); } });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -6% 0px" });
    [].forEach.call(d.querySelectorAll(".rv"), function (e) { io.observe(e); });
    var links = [].slice.call(d.querySelectorAll(".side a[href^='#']"));
    if (links.length) {
      var so = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { links.forEach(function (a) { a.classList.toggle("now", a.getAttribute("href") === "#" + e.target.id); }); } }); }, { rootMargin: "-15% 0px -70% 0px" });
      links.forEach(function (a) { var t = d.getElementById(a.getAttribute("href").slice(1)); if (t) { so.observe(t); } });
    }
  } else { [].forEach.call(d.querySelectorAll(".rv"), function (e) { e.classList.add("in"); }); }

  // Carry an answer from a tool page to the form, in this tab only.
  var STORE = "tool-summary";
  window.saveTool = function (t) { try { sessionStorage.setItem(STORE, t); } catch (e) { /* storage off */ } };
  [].forEach.call(d.querySelectorAll("form[data-lead]"), function (f) {
    var note = f.querySelector(".note"), btn = f.querySelector("[type=submit]"), tool = f.querySelector("[name=tool_summary]"), show = f.querySelector(".tool-in"), hold = "";
    try { hold = sessionStorage.getItem(STORE) || ""; } catch (e) { /* storage off */ }
    if (tool && hold) { tool.value = hold; show.hidden = false; show.querySelector("span").textContent = hold.slice(0, 260) + (hold.length > 260 ? "..." : ""); show.querySelector("button").addEventListener("click", function () { tool.value = ""; show.hidden = true; try { sessionStorage.removeItem(STORE); } catch (e) { /* storage off */ } }); }
    var want = new URLSearchParams(location.search).get("job"), sel = f.querySelector("[name=project]");
    if (want && sel) { [].forEach.call(sel.options, function (o) { if (o.dataset.k === want) { o.selected = true; } }); }
    function tell(t, bad) { note.textContent = t; note.className = "note " + (bad ? "bad" : "good"); }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = null;
      [].forEach.call(f.elements, function (i) { if (!i.willValidate) { return; } var ok = i.checkValidity(); i.setAttribute("aria-invalid", String(!ok)); if (!ok && !bad) { bad = i; } });
      if (bad) { tell("Please check: " + (bad.dataset.say || bad.name) + ".", true); bad.focus(); return; }
      var fd = new FormData(f);
      function done() { f.innerHTML = ""; var h = d.createElement("h2"), p = d.createElement("p"); h.textContent = "Request received."; h.tabIndex = -1; p.textContent = "We'll read it and get back to you. If it's urgent, call 1-800-481-8638. For fire, smoke or a downed line, call 911."; f.appendChild(h); f.appendChild(p); h.focus(); try { sessionStorage.removeItem(STORE); } catch (x) { /* storage off */ } }
      if (String(fd.get("_honey") || "").trim() || Date.now() - shown < 3000) { done(); return; }
      fd.delete("_honey");
      fd.set("site", location.hostname.replace(/^www\./, ""));
      fd.set("page", location.pathname);
      fd.set("_t", String(shown));
      fd.set("_subject", f.dataset.lead + " - " + (fd.get("project") || "request"));
      fd.set("lead_device", window.innerWidth < 760 ? "phone" : "desktop");
      fd.set("consent_calls", fd.get("consent_calls") ? "yes" : "no");
      fd.set("consent_text", f.querySelector(".consent-text").textContent.trim());
      var q = new URLSearchParams(location.search);
      ["utm_source", "utm_medium", "utm_campaign", "gclid"].forEach(function (k) { if (q.get(k)) { fd.set("lead_" + k, q.get(k).slice(0, 120)); } });
      if (d.referrer && d.referrer.indexOf(location.host) < 0) { fd.set("lead_referrer", d.referrer.slice(0, 200)); }
      btn.disabled = true; tell("Sending...");
      function post() { return fetch(LEAD, { method: "POST", body: fd, headers: { Accept: "application/json" }, credentials: "omit" }).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) { throw new Error("not saved"); } }); }); }
      post().catch(function () { return new Promise(function (r) { setTimeout(r, 1200); }).then(post); }).then(done).catch(function () { btn.disabled = false; tell("That didn't send. Please try again, or call 1-800-481-8638.", true); });
    });
  });
})();
