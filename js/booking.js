/* KBA Installs booking flow: the questions, then the Cal.com calendar for the area. */
(function () {
  "use strict";

  var cfg = window.KBA_CONFIG;
  var root = document.getElementById("booking");
  if (!cfg || !root) return;

  var OTHER = "Other";
  var state = { area: null, cars: null, vehicles: [], list: [], hwCars: 0, hardwire: null, kit: false };
  var history = [];
  var current = null;

  var $ = function (sel, el) { return (el || root).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); };
  var money = function (n) { return "$" + n; };
  var areaById = function (id) {
    for (var i = 0; i < cfg.areas.length; i++) if (cfg.areas[i].id === id) return cfg.areas[i];
    return null;
  };

  // ---------- Promo code ----------
  // From the "Book with a promo code" box or a link, both as ?promo=EOY60. Kept
  // for the visit so it survives a trip to the dash cams page. promo is null, or
  // { code, perCar, deposit }.
  var promoCodes = (cfg.promo && cfg.promo.codes) || {};
  // "eoy 60" -> "EOY60", or "" if it isn't an active code.
  function promoCode(text) {
    var code = String(text || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    return Object.prototype.hasOwnProperty.call(promoCodes, code) ? code : "";
  }
  var promo = (function () {
    var KEY = "kba-promo";
    var asked = new URLSearchParams(window.location.search).get("promo");
    try {
      if (asked) window.sessionStorage.setItem(KEY, asked);
      else asked = window.sessionStorage.getItem(KEY);
    } catch (e) { /* storage is off: the link alone still works */ }
    if (!asked) return null;
    var code = promoCode(asked);
    var banner = document.getElementById("promo-banner");
    var note = document.getElementById("promo-note");
    banner.hidden = false;
    if (!code) {
      banner.textContent = "That promo code isn't active, so you're seeing our regular prices.";
      return null;
    }
    var p = { code: code, perCar: promoCodes[code], deposit: cfg.promo.deposit };
    // Forgets the code and reloads the page with the regular prices.
    function addRemove(el) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "link-btn promo-remove";
      b.textContent = "Remove";
      b.setAttribute("aria-label", "Remove promo code");
      b.addEventListener("click", function () {
        try { window.sessionStorage.removeItem(KEY); } catch (e) { /* nothing was saved */ }
        window.location.replace("./");
      });
      el.appendChild(b);
    }
    banner.textContent = "Promo " + code + " is on: " + money(p.perCar) + " per car, hardwire included, with a " +
      money(p.deposit) + " deposit. You pay the rest at the install. ";
    addRemove(banner);
    if (note) { // missing if the browser saved an older copy of the page
      note.textContent = "Promo " + code + " is on: " + money(p.perCar) + " per car, hardwire included. ";
      addRemove(note);
      note.hidden = false;
    }
    return p;
  })();

  // The box: a good code reloads the page with that promo on, at the booking steps.
  // The button only shows while there are active codes and none is on yet.
  (function () {
    var open = document.getElementById("promo-open");
    var form = document.getElementById("promo-form");
    var input = document.getElementById("promo-code");
    var error = document.getElementById("promo-error");
    if (!open || promo || !Object.keys(promoCodes).length) return;
    open.hidden = false;
    open.addEventListener("click", function () {
      form.hidden = !form.hidden;
      open.setAttribute("aria-expanded", String(!form.hidden));
      if (form.hidden) return;
      input.focus({ preventScroll: true });
      form.scrollIntoView({ block: "center", behavior: "smooth" });
    });
    input.addEventListener("input", function () { error.textContent = ""; });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var code = promoCode(input.value);
      if (code) {
        window.location.href = "./?promo=" + code + "#book";
      } else {
        error.textContent = input.value.trim() ? "That code didn't work. Check it and try again." : "Type your promo code first.";
        input.focus();
      }
    });
  })();
  var prices = {
    perCar: promo ? promo.perCar : cfg.prices.perCar,
    hardwirePerCar: promo ? 0 : cfg.prices.hardwirePerCar,
    deposit: promo ? promo.deposit : cfg.prices.deposit
  };
  function travelFee(a) { return promo ? 0 : a.travelFee || 0; }
  if (promo) {
    $$("[data-price]", document).forEach(function (el) { el.textContent = money(prices[el.dataset.price]); });
    $$("[data-promo-text]", document).forEach(function (el) { el.textContent = el.dataset.promoText; });
    $$("[data-no-promo]", document).forEach(function (el) { el.hidden = true; });
  }

  // ---------- Step navigation ----------
  function show(name, remember) {
    if (remember && current) history.push(current);
    current = name;
    $$(".step").forEach(function (s) { s.classList.toggle("active", s.dataset.step === name); });
    var n = Number($('.step[data-step="' + name + '"]').dataset.n);
    $("#step-label").textContent = name === "book" ? "Last step" : "Step " + n + " of 6";
    $$(".progress span").forEach(function (bar, i) { bar.classList.toggle("on", i < n); });
    if (name === "cars") limitCars();
    if (name === "vehicles") renderVehicles();
    if (name === "hardwire") prepareHardwire();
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
    if (travelFee(a)) {
      var fee = document.createElement("span");
      fee.className = "sub";
      fee.textContent = "+" + money(travelFee(a)) + " travel fee";
      b.appendChild(fee);
    }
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
        show("cars", true);
      }
    });
  });

  // ---------- 3. Cars ----------
  // The car limit is maxCars in config.js. Buttons over it are hidden; an area
  // with its own lower maxCars shows them as "Not available".
  function limitCars() {
    var a = areaById(state.area);
    var max = (a && a.maxCars) || cfg.maxCars;
    $("[data-cars]").parentNode.classList.toggle("choices-3", cfg.maxCars >= 3);
    $$("[data-cars]").forEach(function (b) {
      b.hidden = Number(b.dataset.cars) > cfg.maxCars;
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
      show("vehicles", true);
    });
  });

  // ---------- 4. Which car(s) ----------
  // One row per car: year, make and model. Makes and models are in js/cars.js.
  var CARS = window.KBA_CARS || {};
  var MAKES = Object.keys(CARS);
  var OLDER = "Pre-" + cfg.oldestYear;
  var vehicleRows = $("#vehicle-rows");
  var vehiclesNext = $("#vehicles-next");

  function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }

  // True for a car we don't hardwire: its whole make, or that make and model (see config.js).
  function noHardwire(make, model) {
    var rules = cfg.noHardwire || {};
    var mk = norm(make);
    var md = norm(model);
    if (md.indexOf(mk) === 0) md = md.slice(mk.length); // "Ford Fusion" typed as the model
    if (!mk) return false;
    if ((rules.makes || []).some(function (m) { return norm(m) === mk; })) return true;
    var byMake = rules.models || {};
    return Object.keys(byMake).some(function (m) {
      return norm(m) === mk && byMake[m].some(function (x) { return md.indexOf(norm(x)) === 0; });
    });
  }

  function addOptions(sel, items) {
    items.forEach(function (it) {
      var o = document.createElement("option");
      o.value = it[0];
      o.textContent = it[1];
      sel.appendChild(o);
    });
  }
  function pairs(list) { return list.map(function (x) { return [x, x]; }); }

  function fieldHtml(id, label, control, cls) {
    return '<div class="field ' + (cls || "") + '" id="' + id + '-wrap"><label for="' + id + '">' + label + "</label>" + control + "</div>";
  }

  // The car as typed or picked: { year, make, model, name, done, blocked }.
  function vehicleOf(v) {
    var make = v.makeSel === OTHER ? v.makeOther.trim() : v.makeSel;
    var model = (v.makeSel === OTHER || v.modelSel === OTHER) ? v.modelOther.trim() : v.modelSel;
    return {
      year: v.year, make: make, model: model,
      name: [v.year, make, model].join(" "),
      done: Boolean(v.year && make && model),
      blocked: noHardwire(make, model)
    };
  }

  function vehicleRow(i, count) {
    var v = state.vehicles[i] || (state.vehicles[i] = { year: "", makeSel: "", makeOther: "", modelSel: "", modelOther: "" });
    var id = "car" + (i + 1);
    var box = document.createElement("div");
    box.className = "vehicle";
    box.innerHTML = (count > 1 ? "<h4>Car " + (i + 1) + "</h4>" : "") +
      '<div class="vehicle-fields">' +
        fieldHtml(id + "-year", "Year", '<select id="' + id + '-year"></select>') +
        fieldHtml(id + "-make", "Make", '<select id="' + id + '-make"></select>') +
        fieldHtml(id + "-model", "Model", '<select id="' + id + '-model"></select>', "wide model-field") +
        fieldHtml(id + "-make-other", "Which make?", '<input type="text" id="' + id + '-make-other" maxlength="40" placeholder="e.g. Hyundai">', "wide") +
        fieldHtml(id + "-model-other", "Which model?", '<input type="text" id="' + id + '-model-other" maxlength="40" placeholder="e.g. Elantra">', "wide") +
      "</div>" +
      '<div class="note" hidden>We don\'t hardwire this car. It gets a standard install.</div>';

    var year = $("#" + id + "-year", box);
    var make = $("#" + id + "-make", box);
    var model = $("#" + id + "-model", box);
    var makeOther = $("#" + id + "-make-other", box);
    var modelOther = $("#" + id + "-model-other", box);
    var note = $(".note", box);

    var years = [["", "Year"]];
    for (var y = new Date().getFullYear() + 1; y >= cfg.oldestYear; y--) years.push([String(y), String(y)]);
    years.push([OLDER, "Before " + cfg.oldestYear]);
    addOptions(year, years);

    addOptions(make, [["", "Make"]]);
    var popular = (cfg.popularMakes || []).filter(function (m) { return CARS[m]; });
    if (popular.length) {
      var g1 = document.createElement("optgroup");
      g1.label = "Popular";
      addOptions(g1, pairs(popular));
      make.appendChild(g1);
    }
    var g2 = document.createElement("optgroup");
    g2.label = "All makes";
    addOptions(g2, pairs(MAKES));
    make.appendChild(g2);
    addOptions(make, [[OTHER, "Other (type it)"]]);

    function fillModels() {
      model.innerHTML = "";
      var list = CARS[v.makeSel];
      model.disabled = !list;
      addOptions(model, [["", list ? "Model" : "Pick the make first"]]);
      if (list) addOptions(model, pairs(list).concat([[OTHER, "Other (type it)"]]));
      if (v.modelSel && (v.modelSel === OTHER || (list && list.indexOf(v.modelSel) !== -1))) model.value = v.modelSel;
      else v.modelSel = "";
    }

    function update() {
      $("#" + id + "-model-wrap", box).hidden = v.makeSel === OTHER;
      $("#" + id + "-make-other-wrap", box).hidden = v.makeSel !== OTHER;
      $("#" + id + "-model-other-wrap", box).hidden = !(v.makeSel === OTHER || v.modelSel === OTHER);
      var car = vehicleOf(v);
      note.hidden = !(car.make && car.model && car.blocked);
      $$(".field.missing", box).forEach(function (f) { if (!isEmpty(f)) markMissing(f, false); });
    }

    year.value = v.year;
    make.value = v.makeSel;
    makeOther.value = v.makeOther;
    modelOther.value = v.modelOther;
    fillModels();

    year.addEventListener("change", function () { v.year = year.value; update(); });
    make.addEventListener("change", function () { v.makeSel = make.value; fillModels(); update(); });
    model.addEventListener("change", function () { v.modelSel = model.value; update(); });
    makeOther.addEventListener("input", function () { v.makeOther = makeOther.value; update(); });
    modelOther.addEventListener("input", function () { v.modelOther = modelOther.value; update(); });

    box._update = update;
    return box;
  }

  function currentVehicles() {
    return state.vehicles.slice(0, state.cars).map(vehicleOf);
  }
  function markMissing(box, missing) {
    var p = $(".field-error", box);
    box.classList.toggle("missing", missing);
    if (missing && !p) {
      p = document.createElement("p");
      p.className = "field-error";
      p.textContent = "Please fill this in.";
      box.appendChild(p);
    } else if (!missing && p) {
      box.removeChild(p);
    }
  }
  function isEmpty(field) { return !field.hidden && !$("select, input", field).value.trim(); }
  // Marks the empty boxes and scrolls to the first one. True if nothing is missing.
  function vehiclesDone() {
    var empty = $$(".field", vehicleRows).filter(function (f) {
      markMissing(f, isEmpty(f));
      return isEmpty(f);
    });
    if (empty.length) empty[0].scrollIntoView({ block: "center", behavior: "smooth" });
    return !empty.length;
  }
  function renderVehicles() {
    $("#vehicles-title").textContent = state.cars === 1 ? "What car is it?" : "What cars are they?";
    vehicleRows.innerHTML = "";
    for (var i = 0; i < state.cars; i++) {
      var row = vehicleRow(i, state.cars);
      vehicleRows.appendChild(row);
      row._update();
    }
  }
  vehiclesNext.addEventListener("click", function () {
    if (!vehiclesDone()) return;
    state.list = currentVehicles();
    state.hwCars = state.list.filter(function (c) { return !c.blocked; }).length;
    if (state.hwCars === 0) {
      // We don't hardwire any of their cars: skip the hardwire question.
      state.hardwire = false;
      state.kit = false;
      show("book", true);
    } else {
      show("hardwire", true);
    }
  });

  // "the 2016 Ford Fusion", "the 2016 Ford Fusion or the 2020 Ferrari 488"
  function carNames(list, joiner) {
    return list.map(function (c) { return "the " + c.name; }).join(joiner);
  }

  // ---------- 5. Hardwire ----------
  function prepareHardwire() {
    var blocked = state.list.filter(function (c) { return c.blocked; });
    var limited = $("#hw-limited");
    limited.hidden = !blocked.length;
    if (blocked.length) {
      limited.textContent = "We don't hardwire " + carNames(blocked, " or ") + ", so " +
        (blocked.length === 1 ? "it gets" : "they get") + " a standard install. Hardwire is only for your other " +
        (state.hwCars === 1 ? "car." : "cars.");
    }
    $("#hw-yes-sub").textContent = promo ? "Included" : blocked.length
      ? "+$30 × " + state.hwCars + (state.hwCars === 1 ? " car" : " cars")
      : "+$30 per car";
  }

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
        kitError(false);
      }
    });
  });
  // The message goes under the kit checkbox.
  function kitError(missing) {
    var check = $(".check", kitWrap);
    var p = $(".field-error", kitWrap);
    check.classList.toggle("missing", missing);
    if (!p) {
      p = document.createElement("p");
      p.className = "field-error";
      p.style.margin = "0 0 12px";
      p.textContent = "Check this box if you have a kit, or pick the standard install.";
      check.insertAdjacentElement("afterend", p);
    }
    p.hidden = !missing;
    if (missing) kitWrap.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  kit.addEventListener("change", function () { kitError(false); });
  hwNext.addEventListener("click", function () {
    if (!kit.checked) { kitError(true); return; }
    state.kit = true;
    show("book", true);
  });

  // ---------- 6. Summary and calendar ----------
  function renderBooking() {
    var a = areaById(state.area);
    var p = prices;
    var install = state.cars * p.perCar;
    var hw = state.hardwire ? state.hwCars * p.hardwirePerCar : 0;
    var blockedCount = state.cars - state.hwCars;
    var installText;
    if (state.hardwire) {
      installText = blockedCount
        ? "Hardwire for " + state.hwCars + (state.hwCars === 1 ? " car" : " cars") + " (you have the kit), standard for " + blockedCount
        : "Hardwire (you have the kit)";
    } else {
      installText = blockedCount === state.cars
        ? "Standard (we don't hardwire " + (state.cars === 1 ? "this car)" : "these cars)")
        : "Standard";
    }
    var travel = travelFee(a);
    var total = install + hw + travel;

    $("#book-hint").textContent = "Showing open times for " + a.label + " (New York time).";

    var rows = [
      ["Area", a.label],
      ["Cars", state.cars + (state.cars === 1 ? " car" : " cars") + " (about " + (state.cars * cfg.minutesPerCar / 60) + " hours)"],
      [state.cars === 1 ? "Car" : "Your cars", state.list.map(function (c) { return c.name; }).join("\n")],
      ["Install", installText]
    ];
    $("#summary-list").innerHTML = rows.map(function (r) {
      return "<dt>" + r[0] + "</dt><dd>" + escapeHtml(r[1]).replace(/\n/g, "<br>") + "</dd>";
    }).join("");

    var bill = [
      ["Install, " + state.cars + " × " + money(p.perCar) + (promo ? " (" + promo.code + ")" : ""), money(install), ""]
    ];
    if (state.hardwire && promo) bill.push(["Hardwire", "Included", ""]);
    else if (state.hardwire) bill.push(["Hardwire, " + state.hwCars + " × " + money(p.hardwirePerCar), money(hw), ""]);
    if (travel) bill.push(["Travel fee, " + a.label, money(travel), ""]);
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
    c[f.cars] = String(state.cars);
    c[f.vehicles] = state.list.map(function (car, i) {
      var line = (state.cars > 1 ? "Car " + (i + 1) + ": " : "") + car.name;
      return car.blocked ? line + " (no hardwire on this car)" : line;
    }).join("\n");
    c[f.hardwire] = state.hardwire ? "Yes" : "No";
    if (state.kit) c[f.hardwireKit] = "true";
    if (promo) c[f.promo] = promo.code + " (" + money(promo.perCar) + " per car)";
    return c;
  }

  // ---------- Inside the calendar ----------
  // The form and the deposit page belong to Cal.com, so this page can't see into
  // them. It goes by what the calendar reports: its height, and when it moves on.
  var calNote = document.getElementById("cal-note");
  // pinned: stays on screen while they scroll, with a button up to the red boxes.
  function setCalNote(text, pinned) {
    if (!calNote) return; // an older saved copy of the page
    calNote.textContent = text;
    calNote.hidden = !text;
    calNote.classList.toggle("pinned", Boolean(pinned));
    if (!pinned) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "link-btn";
    b.textContent = "Show me";
    b.addEventListener("click", scrollToForm);
    calNote.appendChild(b);
  }
  // The top of what the calendar shows, just under the site header and the note.
  function scrollToForm() {
    var note = calNote && !calNote.hidden ? calNote.offsetHeight + 14 : 0;
    var top = document.getElementById("cal-embed").getBoundingClientRect().top;
    window.scrollTo({ top: top + window.pageYOffset - note - 76, behavior: "smooth" });
  }
  // The bottom of the deposit page, where the ways to pay and "Pay now" are. It
  // waits a moment because the calendar resizes, and scrolls, on its own first.
  var payScroll;
  function scrollToPay() {
    clearTimeout(payScroll);
    payScroll = setTimeout(function () {
      var frame = document.querySelector("#cal-embed iframe");
      if (!frame) return;
      var bottom = frame.getBoundingClientRect().bottom + window.pageYOffset;
      window.scrollTo({ top: bottom - window.innerHeight + 16, behavior: "smooth" });
    }, 350);
  }
  function watchCalendar(cal) {
    var ERROR_LINE = 24; // px each "This field is required." adds to the form
    var height = 0;
    var movedAt = 0;     // last time the calendar changed day, screen or times
    var missing = 0;     // red "required" lines showing now
    var paying = false;  // on the deposit page
    var loaded = false;  // the deposit page has stopped loading
    var quiet;
    function moved() { movedAt = Date.now(); }
    // Loaded = nothing has changed for 4 seconds.
    function payLoading() {
      clearTimeout(quiet);
      quiet = setTimeout(function () { loaded = true; }, 4000);
    }
    function on(action, fn) {
      cal("on", { action: action, callback: function (e) { fn((e && e.detail && e.detail.data) || {}); } });
    }
    function newPage() {
      moved();
      missing = 0;
      if (!paying) {
        setCalNote("");
      } else if (loaded) { // paid or canceled: show the next page from its top
        paying = false;
        clearTimeout(payScroll);
        scrollToForm();
      } else {
        payLoading();
        scrollToPay();
      }
    }
    on("__routeChanged", newPage);
    on("__iframeReady", newPage);
    on("slotsFetched", moved);
    on("navigatedToBooker", function () {
      moved();
      height = missing = 0;
      paying = false;
      setCalNote("");
    });
    on("__dimensionChanged", function (d) {
      var grew = d.iframeHeight - height;
      var first = !height;
      height = d.iframeHeight;
      if (paying) {
        // While it loads, and when they switch between card, Apple Pay and so on.
        if (!loaded || Math.abs(grew) > 80) scrollToPay();
        if (!loaded) payLoading();
        return;
      }
      if (first || Date.now() - movedAt < 1000) return;
      var lines = Math.round(grew / ERROR_LINE);
      if (!lines || Math.abs(lines) > 6 || Math.abs(grew - lines * ERROR_LINE) > 2) return;
      var before = missing;
      missing = Math.max(0, missing + lines);
      if (missing && !before) {
        // Everything they fill in is at the top of the form, so go there.
        setCalNote("Something's missing. Fill in the boxes marked in red. ", true);
        scrollToForm();
      } else if (!missing && before) {
        setCalNote("Thanks, that's everything. Now press Pay to book.");
      }
    });
    on("bookingSuccessfulV2", function (d) {
      if (d.paymentRequired === false) return;
      paying = true;
      loaded = false;
      clearTimeout(quiet);
      setCalNote("");
    });
  }
  var calLoaded = false;
  function mountCalendar(a) {
    var box = document.getElementById("cal-embed");
    box.innerHTML = "";
    setCalNote("");
    var calLink = cfg.calUsername + "/" + a.id + (promo ? cfg.promo.calSuffix : "");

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
      window.Cal.ns.kba("ui", { hideEventTypeDetails: true, layout: "month_view", theme: "light", cssVarsPerTheme: { light: { "cal-brand": "#0a0a0a" } } });
      watchCalendar(window.Cal.ns.kba);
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
