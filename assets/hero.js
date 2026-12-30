/* A building that goes from drawing to powered, drawn with a small hand-written 3D projector (no library). */
(function () {
  "use strict";
  var cv = document.getElementById("bldg");
  if (!cv || !cv.getContext) { return; }
  var c = cv.getContext("2d"), range = document.getElementById("stage"), say = document.getElementById("stage-say"),
    play = document.getElementById("stage-play"), tabs = [].slice.call(document.querySelectorAll("[data-stage]"));
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TXT = ["Drawings: one set, one date, every bidder. Panel schedule and one-line included.",
    "Permit: new panels and services in Denver need plans stamped by an electrical engineer.",
    "Rough-in: feeders and conduit go up before walls close. Changes are cheapest here.",
    "Inspection: the city signs off, then sends the meter release to the utility.",
    "Power on: labeled panels, as-builts and lien waivers in your hands before final payment."];
  var INK = "#12304a", DAY = "#2d6da3", LINE = DAY, ORANGE = "#e2470f", LAMP = "#ffd166";
  var FL = 6, FW = 3.3, FD = 2.3, FH = 0.78, W = 0, H = 0, S = 60, yaw = 0.72, want = 0.72, p = calm ? 4 : 0, target = p, auto = !calm, t0 = 0, raf = 0, seen = true;

  function size() {
    var r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    S = Math.min(W / 6.6, H / 7.1);
  }
  function P(x, y, z) {
    var a = Math.cos(yaw), b = Math.sin(yaw), X = x * a - z * b, Z = x * b + z * a;
    return [W * 0.52 + X * S, H * 0.86 + (Z * 0.42 - y) * S, Z];
  }
  function path(pts, close) {
    c.beginPath();
    pts.forEach(function (q, i) { var s = P(q[0], q[1], q[2]); if (i) { c.lineTo(s[0], s[1]); } else { c.moveTo(s[0], s[1]); } });
    if (close) { c.closePath(); }
  }
  function poly(pts, fill, stroke, w) { path(pts, true); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 1; c.stroke(); } }
  function line(pts, stroke, w, dash, off) { path(pts); c.strokeStyle = stroke; c.lineWidth = w; c.setLineDash(dash || []); c.lineDashOffset = off || 0; c.stroke(); c.setLineDash([]); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { v = cl(v); return v * v * (3 - 2 * v); }
  function mix(a, b, t) { return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(",") + ")"; }
  function alpha(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }

  function face(f, x0, z0, x1, z1, n, shade, solid, on, time) {
    var y0 = f * FH + 0.12, y1 = y0 + FH - 0.1, i;
    if (solid > 0) { poly([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], alpha(shade, solid)); }
    for (i = 0; i < n; i++) {
      var a = (i + 0.14) / n, b = (i + 0.86) / n, wy0 = y0 + 0.13, wy1 = y1 - 0.1;
      var q = [[x0 + (x1 - x0) * a, wy0, z0 + (z1 - z0) * a], [x0 + (x1 - x0) * b, wy0, z0 + (z1 - z0) * b], [x0 + (x1 - x0) * b, wy1, z0 + (z1 - z0) * b], [x0 + (x1 - x0) * a, wy1, z0 + (z1 - z0) * a]];
      var lit = cl(on * 1.6 - ((i * 37 + f * 53) % 10) / 16);
      if (solid > 0) { poly(q, lit > 0 ? mix([44, 84, 112], [255, 209, 102], lit) : alpha("#2c5470", solid)); }
      poly(q, null, solid > 0.6 ? alpha("#0c2233", 0.55) : alpha(LINE, 0.75), 0.9);
    }
    poly([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], null, solid > 0.6 ? alpha("#0c2233", 0.6) : LINE, 1.1);
  }
  function box(x, y, z, w, h, d, top, l, r, st) {
    var a = [x, y + h, z], b = [x + w, y + h, z], e = [x + w, y + h, z + d], g = [x, y + h, z + d];
    poly([[x, y, z + d], [x + w, y, z + d], e, g], l, st, 1); poly([[x + w, y, z], [x + w, y, z + d], e, b], r, st, 1); poly([a, b, e, g], top, st, 1);
  }
  function frame(now) {
    raf = 0;
    if (!t0) { t0 = now; }
    var time = now / 1000;
    if (auto) { target = Math.min(4, (now - t0) / 1900); if (target >= 4) { auto = false; label(); } sync(); }
    p += (target - p) * 0.09; if (Math.abs(target - p) < 0.002) { p = target; }
    yaw += (want - yaw) * 0.06;
    c.clearRect(0, 0, W, H); LINE = p > 3.4 ? "#7fb2d6" : DAY;
    var i, x = FW / 2, z = FD / 2, draw = ease(p + 0.35), stamp = ease(p - 0.4), rough = ease(p - 1), solid = ease(p - 1.7), on = ease(p - 3.05), top = FL * FH + 0.12;
    // site grid
    for (i = -5; i <= 5; i++) { line([[i * 0.7, 0, -3.2], [i * 0.7, 0, 3.2]], alpha(LINE, 0.17), 1); line([[-3.6, 0, i * 0.62], [3.6, 0, i * 0.62]], alpha(LINE, 0.17), 1); }
    // shadow
    if (solid > 0) { poly([[-x, 0, -z], [x + 0.9, 0, -z + 0.1], [x + 0.9, 0, z + 0.5], [-x, 0, z]], "rgba(18,48,74," + 0.2 * solid + ")"); }
    // neighbours
    [[-3.3, -2.9, 1.3, 2.1, 1.1], [-1.4, -3.3, 1.5, 3.1, 1.1], [2.5, -2.2, 1.2, 1.7, 1.2]].forEach(function (b, n) {
      var g = ease(draw * 1.4 - n * 0.15), h = b[3] * g, a = b[0], q = b[1], w = b[2], dd = b[4]; if (g <= 0) { return; }
      box(a, 0, q, w, h, dd, "rgba(127,178,214," + 0.10 * (1 + on) + ")", "rgba(127,178,214," + 0.13 * (1 + on) + ")", "rgba(90,140,180," + 0.18 * (1 + on) + ")", alpha(LINE, 0.4));
    });
    // utility transformer and conductors
    var tx = -3.05, tz = 0.85, k = solid > 0.4;
    box(tx, 0, tz, 0.75, 0.62, 0.6, k ? "#6d8f7e" : "#eaf2f6", k ? "#4e7061" : "#eaf2f6", k ? "#3d5a4e" : "#eaf2f6", k ? "#22362e" : LINE);
    var feed = [[tx + 0.75, 0.06, tz + 0.3], [-x - 0.3, 0.06, tz + 0.3], [-x - 0.3, 0.06, z + 0.04], [-x + 0.35, 0.06, z + 0.04], [-x + 0.35, 0.5, z + 0.04]];
    line(feed, rough > 0 ? ORANGE : alpha(LINE, 0.8), rough > 0 ? 3 : 1.5, rough > 0 ? [] : [5, 5]);
    // floors
    for (i = 0; i < FL; i++) {
      var up = ease(draw * FL - i + 0.4); if (up <= 0) { continue; }
      var fs = ease(solid * (FL + 1) - i), fo = ease(on * (FL + 1) - i);
      var y = i * FH + 0.12;
      c.globalAlpha = up;
      poly([[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]], fs > 0 ? null : "rgba(255,255,255,.28)", LINE, 0.9);
      if (fs < 1) { line([[-x, y, -z], [-x, y + FH - 0.1, -z], [x, y + FH - 0.1, -z], [x, y, -z]], alpha(LINE, 0.3), 0.8); }
      // branch wiring seen through the frame
      if (rough > 0) {
        var r = ease(rough * (FL + 1) - i), yy = y + FH - 0.2;
        if (r > 0) { line([[-x + 0.35, yy, z - 0.1], [-x + 0.35 + (FW - 0.7) * r, yy, z - 0.1], [-x + 0.35 + (FW - 0.7) * r, yy, -z + 0.3]], alpha(ORANGE, 1 - fs * 0.85), 1.8); }
      }
      face(i, -x, z, x, z, 6, "#3f7291", fs, fo, time);
      face(i, x, z, x, -z, 4, "#2b5672", fs, fo, time);
      c.globalAlpha = 1;
    }
    // riser
    if (rough > 0) {
      var ry = 0.5 + (top - 0.65) * rough;
      line([[-x + 0.35, 0.3, z + 0.05], [-x + 0.35, ry, z + 0.05]], ORANGE, 3.4);
      for (i = 0; i < FL; i++) { var py = i * FH + 0.36; if (py < ry) { poly([[-x + 0.24, py, z + 0.06], [-x + 0.46, py, z + 0.06], [-x + 0.46, py + 0.26, z + 0.06], [-x + 0.24, py + 0.26, z + 0.06]], "#f4f7f8", ORANGE, 1.6); } }
    }
    // roof and units
    if (draw > 0.9) {
      poly([[-x, top, -z], [x, top, -z], [x, top, z], [-x, top, z]], solid > 0.9 ? "#8fb0c4" : "rgba(255,255,255,.35)", solid > 0.9 ? "#0c2233" : LINE, 1.2);
      if (solid > 0.92) { box(-0.9, top, -0.5, 0.7, 0.3, 0.6, "#dfe8ec", "#b5c6cf", "#93a8b4", "#3b5566"); box(0.35, top, -0.5, 0.7, 0.3, 0.6, "#dfe8ec", "#b5c6cf", "#93a8b4", "#3b5566"); }
    }
    // current
    if (on > 0) {
      var off = calm ? 0 : -time * 46;
      line(feed, LAMP, 2.6, [4, 14], off); line([[-x + 0.35, 0.5, z + 0.07], [-x + 0.35, top - 0.15, z + 0.07]], LAMP, 2.6, [4, 14], off);
      var g = P(0, 0, z), rg = c.createRadialGradient(g[0], g[1], 5, g[0], g[1], S * 2.6);
      rg.addColorStop(0, "rgba(255,190,60," + 0.34 * on + ")"); rg.addColorStop(1, "rgba(255,190,60,0)");
      c.save(); c.scale(1, 0.32); c.translate(0, g[1] / 0.32 - g[1]); c.fillStyle = rg; c.fillRect(0, g[1] - S * 2.6, W, S * 5.2); c.restore();
    }
    // dimensions, fade once built
    var dim = draw * (1 - solid);
    if (dim > 0.05) {
      c.globalAlpha = dim; c.font = "600 " + Math.max(12, S * 0.2) + "px Inter Tight, sans-serif"; c.fillStyle = INK; c.textAlign = "left";
      line([[x + 0.35, 0.12, -z], [x + 0.35, top, -z]], INK, 1); var m = P(x + 0.45, top / 2, -z); c.fillText("6 floors", m[0], m[1]);
      var u = P(tx, 0.85, tz); c.fillText("Utility", u[0] - 4, u[1]); c.globalAlpha = 1;
    }
    // permit stamp
    var st = stamp * (1 - ease(p - 1.6));
    if (st > 0) {
      c.save(); c.translate(W * 0.8, H * 0.2); c.rotate(-0.2); var sc = 1 + (1 - stamp) * 0.8, bw = Math.min(150, W * 0.3); c.scale(sc, sc); c.globalAlpha = st;
      c.strokeStyle = ORANGE; c.lineWidth = 3; c.strokeRect(-bw / 2, -24, bw, 48); c.fillStyle = ORANGE; c.font = "800 " + bw * 0.19 + "px Inter Tight, sans-serif"; c.textAlign = "center"; c.fillText("Plan review", 0, 8); c.restore();
    }
    if (seen && !document.hidden && (auto || Math.abs(target - p) > 0.001 || Math.abs(want - yaw) > 0.002 || (on > 0 && !calm))) { kick(); }
  }
  function kick() { if (!raf) { raf = requestAnimationFrame(frame); } }
  function sync() { range.value = String(Math.round(target * 100) / 100); label(); }
  var hero = cv.closest(".hero"), last = -1;
  function label() {
    var i = Math.round(target);
    if (i === last) { return; } last = i;
    hero.classList.toggle("night", i === 4); say.textContent = TXT[i]; range.setAttribute("aria-valuetext", tabs[i].textContent);
    tabs.forEach(function (b, n) { b.classList.toggle("now", n === i); });
  }
  function go(v) { auto = false; target = v; if (calm) { p = v; } sync(); kick(); }
  range.addEventListener("input", function () { go(+range.value); });
  tabs.forEach(function (b, i) { b.addEventListener("click", function () { go(i); }); });
  play.addEventListener("click", function () { p = 0; target = 0; t0 = 0; last = -1; if (calm) { go(0); return; } auto = true; kick(); });
  cv.addEventListener("pointermove", function (e) { if (calm) { return; } var r = cv.getBoundingClientRect(); want = 0.72 + ((e.clientX - r.left) / r.width - 0.5) * 0.7; kick(); });
  cv.addEventListener("pointerleave", function () { want = 0.72; kick(); });
  document.addEventListener("visibilitychange", function () { t0 = 0; if (auto) { auto = false; target = 4; } kick(); });
  if ("IntersectionObserver" in window) { new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) { kick(); } }).observe(cv); }
  window.addEventListener("resize", function () { size(); kick(); });
  size(); sync(); kick();
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(kick); }
})();
