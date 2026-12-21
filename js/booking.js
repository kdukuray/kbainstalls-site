/* KBA Installs booking flow: the questions, then the Cal.com calendar for the area. */
(function () {
  "use strict";

  var cfg = window.KBA_CONFIG;
  var root = document.getElementById("booking");
  if (!cfg || !root) return;

  var OTHER = "Other";
  var state = { area: null, model: "", cars: null, hardwire: null, kit: false };
  var history = [];
  var current = null;

  var $ = function (sel, el) { return (el || root).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); };
  var money = function (n) { return "$" + n; };
  var areaById = function (id) {
    for (var i = 0; i < cfg.areas.length; i++) if (cfg.areas[i].id === id) return cfg.areas[i];
    return null;
  };

  // ---------- Step navigation ----------
  function show(name, remember) {
    if (remember && current) history.push(current);
    current = name;
    $$(".step").forEach(function (s) { s.classList.toggle("active", s.dataset.step === name); });
    var n = Number($('.step[data-step="' + name + '"]').dataset.n);
    $("#step-label").textContent = name === "book" ? "Last step" : "Step " + n + " of 5";
    $$(".progress span").forEach(function (bar, i) { bar.classList.toggle("on", i < n); });
    if (name === "cars") limitCars();
    if (name === "book") renderBooking();
  }
  function back() {
    if (history.length) show(history.pop(), false);
  }
  function scrollToFlow() {
    var top = root.getBoundingClientRect().top + window.pageYOffset - 72;
    if (Math.abs(window.pageYOffset - top) > 40) window.scrollTo({ top: top, behavior: "smooth" });
  }
  function press(buttons, active) {
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === active)); });
  }
  $$("[data-back]").forEach(function (b) { b.addEventListener("click", function () { back(); scrollToFlow(); }); });

  // ---------- 1. Area ----------
  var areaBox = $("#area-choices");
  cfg.areas.forEach(function (a) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "choice";
    b.dataset.area = a.id;
    b.textContent = a.label;
    b.addEventListener("click", function () {
      state.area = a.id;
      press($$("[data-area]"), b);
      show("hascam", true);
    });
    areaBox.appendChild(b);
  });

  // ---------- 2. Have a dash cam? ----------
  $$("[data-hascam]").forEach(function (b) {
    b.addEventListener("click", function () {
      press($$("[data-hascam]"), b);
      if (b.dataset.hascam === "no") {
        window.location.href = "dashcams.html?area=" + encodeURIComponent(state.area);
      } else {
        show("model", true);
      }
    });
  });

  // ---------- 2b. Which dash cam ----------
  var modelSel = $("#cam-model");
  var otherWrap = $("#cam-other-wrap");
  var otherInput = $("#cam-other");
  var inHand = $("#cam-in-hand");
  var modelNext = $("#model-next");
  cfg.dashcams.concat([OTHER]).forEach(function (m) {
    var o = document.createElement("option");
    o.value = m;
    o.textContent = m;
    modelSel.appendChild(o);
  });
  function modelText() {
    return modelSel.value === OTHER ? otherInput.value.trim() : modelSel.value;
  }
  function checkModel() {
    otherWrap.hidden = modelSel.value !== OTHER;
    modelNext.disabled = !(modelText() && inHand.checked);
  }
  [modelSel, otherInput, inHand].forEach(function (el) {
    el.addEventListener("input", checkModel);
    el.addEventListener("change", checkModel);
  });
  modelNext.addEventListener("click", function () {
    if (modelNext.disabled) return;
    state.model = modelSel.value === OTHER ? "Other: " + modelText() : modelText();
    show("cars", true);
  });

  // ---------- 3. Cars ----------
  // Some areas can't fit 3 cars (4.5 hours) in one booking: see maxCars in config.js.
  function limitCars() {
    var a = areaById(state.area);
    var max = (a && a.maxCars) || cfg.maxCars;
    $$("[data-cars]").forEach(function (b) {
      var off = Number(b.dataset.cars) > max;
      b.disabled = off;
      var sub = $(".sub", b);
      if (!sub.dataset.text) sub.dataset.text = sub.textContent;
      sub.textContent = off ? "Not available in " + a.label : sub.dataset.text;
    });
  }
  $$("[data-cars]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.cars = Number(b.dataset.cars);
      press($$("[data-cars]"), b);
      show("hardwire", true);
    });
  });

  // ---------- 4. Hardwire ----------
  var kitWrap = $("#kit-wrap");
  var kit = $("#hardwire-kit");
  var hwNext = $("#hardwire-next");
  $$("[data-hardwire]").forEach(function (b) {
    b.addEventListener("click", function () {
      press($$("[data-hardwire]"), b);
      state.hardwire = b.dataset.hardwire === "yes";
      kitWrap.hidden = !state.hardwire;
      hwNext.hidden = !state.hardwire;
      if (!state.hardwire) {
        state.kit = false;
        show("book", true);
      } else {
        hwNext.disabled = !kit.checked;
      }
    });
  });
  kit.addEventListener("change", function () { hwNext.disabled = !kit.checked; });
  hwNext.addEventListener("click", function () {
    if (hwNext.disabled) return;
    state.kit = true;
    show("book", true);
  });

  // ---------- 5. Summary and calendar ----------
  function renderBooking() {
    var a = areaById(state.area);
    var p = cfg.prices;
    var install = state.cars * p.perCar;
    var hw = state.hardwire ? state.cars * p.hardwirePerCar : 0;
    var total = install + hw;

    $("#book-hint").textContent = "Showing open times for " + a.label + " (New York time).";

    var rows = [
      ["Area", a.label],
      ["Dash cam", state.model],
      ["Cars", state.cars + (state.cars === 1 ? " car" : " cars") + " (about " + (state.cars * cfg.minutesPerCar / 60) + " hours)"],
      ["Install", state.hardwire ? "Hardwire (you have the kit)" : "Standard"]
    ];
    $("#summary-list").innerHTML = rows.map(function (r) {
      return "<dt>" + r[0] + "</dt><dd>" + escapeHtml(r[1]) + "</dd>";
    }).join("");

    var bill = [
      ["Install, " + state.cars + " × " + money(p.perCar), money(install), ""]
    ];
    if (state.hardwire) bill.push(["Hardwire, " + state.cars + " × " + money(p.hardwirePerCar), money(hw), ""]);
    bill.push(["Total", money(total), "total"]);
    bill.push(["Deposit today", money(p.deposit), "deposit"]);
    bill.push(["Due at the install", money(total - p.deposit), ""]);
    $("#bill").innerHTML = bill.map(function (r) {
      return '<tr class="' + r[2] + '"><td>' + r[0] + "</td><td>" + r[1] + "</td></tr>";
    }).join("");

    mountCalendar(a);
  }

  function calPrefill() {
    var f = cfg.calFields;
    var c = {
      layout: "month_view",
      theme: "light",
      duration: String(state.cars * cfg.minutesPerCar)
    };
    c[f.dashcam] = state.model;
    c[f.cars] = String(state.cars);
    c[f.hardwire] = state.hardwire ? "Yes" : "No";
    c[f.camInHand] = "true";
    if (state.kit) c[f.hardwireKit] = "true";
    return c;
  }

  var calLoaded = false;
  function mountCalendar(a) {
    var box = document.getElementById("cal-embed");
    box.innerHTML = "";
    var calLink = cfg.calUsername + "/" + a.id;

    if (!cfg.calReady) {
      var ph = document.createElement("div");
      ph.className = "cal-placeholder";
      ph.innerHTML = "<strong>The booking calendar goes here.</strong><br>" +
        "It will show " + escapeHtml(a.label) + " times only, from cal.com/" + escapeHtml(calLink) + ".";
      box.appendChild(ph);
      return;
    }

    if (!calLoaded) {
      /* Cal.com embed loader (from Cal.com's embed snippet). */
      (function (C, A, L) { var p = function (a, ar) { a.q.push(ar); }; var d = C.document; C.Cal = C.Cal || function () { var cal = C.Cal; var ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { var api = function () { p(api, arguments); }; var namespace = ar[1]; api.q = api.q || []; if (typeof namespace === "string") { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ["initNamespace", namespace]); } else p(cal, ar); return; } p(cal, ar); }; })(window, cfg.calOrigin + "/embed/embed.js", "init");
      window.Cal("init", "kba", { origin: cfg.calOrigin });
      window.Cal.ns.kba("ui", { hideEventTypeDetails: true, layout: "month_view", theme: "light", cssVarsPerTheme: { light: { "cal-brand": "#e0322b" } } });
      calLoaded = true;
    }

    var mount = document.createElement("div");
    mount.id = "cal-mount-" + Date.now();
    mount.style.width = "100%";
    box.appendChild(mount);
    window.Cal.ns.kba("inline", { elementOrSelector: "#" + mount.id, calLink: calLink, config: calPrefill() });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  // ---------- Start ----------
  // Coming back from the dash cams page: index.html?area=queens#book
  var startArea = new URLSearchParams(window.location.search).get("area");
  if (startArea && areaById(startArea)) {
    state.area = startArea;
    current = "area";
    press($$("[data-area]"), $('[data-area="' + startArea + '"]'));
    show("hascam", true);
  } else {
    show("area", false);
  }
})();
