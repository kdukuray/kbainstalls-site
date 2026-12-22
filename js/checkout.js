/* KBA Installs checkout: pick a day and time, enter details, pay the deposit.
   Nothing is saved for anyone until their card is approved. The backend (KBA_CONFIG.api)
   checks the price, the time and the payment, then books it in Cal.com. */
window.KBA_CHECKOUT = (function () {
  "use strict";

  var cfg = window.KBA_CONFIG;
  var API = cfg.api || "";
  var TZ = "America/New_York";
  var SAVED = "kba-details"; // name, phone, etc., kept for this visit only

  var root, order, onDone;
  var days = {};             // { "2027-01-02": [start times] }
  var day = null, start = null;
  var waysToPay = null;      // the list of payment types kept in Stripe
  var stripe = null, elements = null, payBox = null, paidFor = 0;
  var last = null;           // the payment from the last try, if it wasn't used
  var busy = false;

  function $(sel) { return root.querySelector(sel); }
  function money(n) { return "$" + n; }
  function fmt(iso, opts) { opts.timeZone = TZ; return new Intl.DateTimeFormat("en-US", opts).format(new Date(iso)); }
  function clock(iso) { return fmt(iso, { hour: "numeric", minute: "2-digit" }); }
  function longDay(iso) { return fmt(iso, { weekday: "long", month: "long", day: "numeric" }); }
  function ends(iso, minutes) { return new Date(new Date(iso).getTime() + minutes * 60000).toISOString(); }

  function api(path, body) {
    var opts = body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {};
    return fetch(API + path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        data.ok = r.ok;
        return data;
      });
    });
  }

  // ---------- Stripe ----------
  var stripeReady = null;
  function loadStripe() {
    if (stripeReady) return stripeReady;
    stripeReady = Promise.all([
      api("/api/setup"),
      new Promise(function (ok, fail) {
        if (window.Stripe) return ok();
        var s = document.createElement("script");
        s.src = "https://js.stripe.com/v3/";
        s.onload = ok;
        s.onerror = fail;
        document.head.appendChild(s);
      })
    ]).then(function (r) {
      if (!r[0].stripeKey) throw new Error("no key");
      waysToPay = r[0].waysToPay;
      stripe = window.Stripe(r[0].stripeKey);
      return stripe;
    });
    stripeReady.catch(function () { stripeReady = null; });
    return stripeReady;
  }

  function mountPayment() {
    if (elements && paidFor === order.deposit) return;
    loadStripe().then(function () {
      if (payBox) payBox.destroy();
      elements = stripe.elements({
        mode: "payment", amount: order.deposit * 100, currency: "usd", captureMethod: "manual",
        paymentMethodConfiguration: waysToPay,
        appearance: {
          theme: "stripe",
          variables: { colorPrimary: "#0a0a0a", colorText: "#0a0a0a", colorDanger: "#b3261e", borderRadius: "10px", fontSizeBase: "16px" }
        }
      });
      payBox = elements.create("payment", {
        layout: { type: "accordion", defaultCollapsed: false, radios: true, spacedAccordionItems: false },
        paymentMethodOrder: ["apple_pay", "google_pay", "card", "cashapp"],
        fields: { billingDetails: { email: "never", phone: "never" } },
        wallets: { link: "never" }, // Link's sign-up box asks for their email and phone all over again
        business: { name: "KBA Installs" }
      });
      paidFor = order.deposit;
      payBox.on("loaderror", function () { say("The payment box didn't load. Reload the page and try again."); });
      payBox.on("change", function () { if (!busy) say(""); });
      payBox.mount($("#co-pay"));
    }).catch(function () { say("The payment box didn't load. Check your connection and reload the page."); });
  }

  // ---------- Day and time ----------
  function loadTimes(keepDay) {
    var q = new URLSearchParams({ area: order.area, cars: order.cars });
    if (order.promo) q.set("promo", order.promo);
    $("#co-days").innerHTML = '<p class="muted">Loading open times…</p>';
    $("#co-times-block").hidden = true;
    return api("/api/times?" + q).then(function (r) {
      if (!r.ok) throw new Error("times");
      days = r.days || {};
      renderDays();
      if (keepDay && days[keepDay]) pickDay(keepDay);
    }).catch(function () {
      $("#co-days").innerHTML = "";
      var p = document.createElement("p");
      p.className = "note";
      p.textContent = "We couldn't load the open times. ";
      p.appendChild(button("link-btn", "Try again", function () { loadTimes(); }));
      $("#co-days").appendChild(p);
    });
  }
  function button(cls, text, fn) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = text;
    b.addEventListener("click", fn);
    return b;
  }
  function renderDays() {
    var box = $("#co-days");
    var list = Object.keys(days).filter(function (d) { return days[d].length; }).sort();
    box.innerHTML = "";
    if (!list.length) {
      var p = document.createElement("p");
      p.className = "note";
      p.textContent = "No open times in " + order.areaLabel + " right now. Message us on Instagram or TikTok (@kbainstalls) and we'll let you know when more open up.";
      box.appendChild(p);
      return;
    }
    var month = "", grid;
    list.forEach(function (d) {
      var iso = days[d][0];
      var m = fmt(iso, { month: "long", year: "numeric" });
      if (m !== month) {
        month = m;
        var h = document.createElement("p");
        h.className = "co-month";
        h.textContent = m;
        box.appendChild(h);
        grid = document.createElement("div");
        grid.className = "co-days";
        box.appendChild(grid);
      }
      var b = button("co-day", "", function () { pickDay(d); });
      b.dataset.day = d;
      b.setAttribute("aria-label", longDay(iso));
      b.innerHTML = "<span>" + fmt(iso, { weekday: "short" }) + "</span><strong>" + fmt(iso, { day: "numeric" }) + "</strong>";
      grid.appendChild(b);
    });
  }
  function press(sel, match) {
    Array.prototype.forEach.call(root.querySelectorAll(sel), function (b) { b.setAttribute("aria-pressed", String(match(b))); });
  }
  function pickDay(d) {
    day = d;
    pickTime(null);
    press(".co-day", function (b) { return b.dataset.day === d; });
    $("#co-times-title").textContent = "Pick a time on " + longDay(days[d][0]);
    var box = $("#co-times");
    box.innerHTML = "";
    days[d].forEach(function (iso) {
      var b = button("co-time", clock(iso), function () { pickTime(iso); });
      b.dataset.start = iso;
      box.appendChild(b);
    });
    $("#co-times-block").hidden = false;
  }
  function pickTime(iso) {
    start = iso;
    say("");
    press(".co-time", function (b) { return b.dataset.start === iso; });
    $("#co-form").hidden = !iso;
    if (!iso) return;
    $("#co-when").textContent = longDay(iso) + ", " + clock(iso) + " to " + clock(ends(iso, order.minutes)) + " in " + order.areaLabel;
    mountPayment();
  }

  // ---------- Details ----------
  var FIELDS = ["name", "phone", "email", "address", "notes"];
  function input(id) { return $("#co-" + id); }
  function saveDetails() {
    var d = {};
    FIELDS.forEach(function (f) { d[f] = input(f).value; });
    d.cam = input("cam").checked;
    try { window.sessionStorage.setItem(SAVED, JSON.stringify(d)); } catch (e) { /* storage is off */ }
  }
  function restoreDetails() {
    var d = {};
    try { d = JSON.parse(window.sessionStorage.getItem(SAVED)) || {}; } catch (e) { /* nothing saved */ }
    FIELDS.forEach(function (f) { if (d[f] && !input(f).value) input(f).value = d[f]; });
    if (d.cam) input("cam").checked = true;
  }
  var CHECKS = {
    name: function (v) { return v.trim().length > 1 || "Enter your name."; },
    phone: function (v) { return v.replace(/\D/g, "").length >= 10 || "Enter a phone number we can call or text."; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v.trim()) || "Enter your email address."; },
    address: function (v) { return v.trim().length > 4 || "Enter the address where we'll do the install."; }
  };
  function mark(id, message) {
    var box = id === "cam" ? input("cam").closest(".check") : input(id).closest(".field");
    var p = document.getElementById("co-" + id + "-error");
    box.classList.toggle("missing", Boolean(message));
    p.textContent = message || "";
    p.hidden = !message;
    input(id).setAttribute("aria-invalid", String(Boolean(message)));
  }
  function check(id) {
    var ok = id === "cam" ? input("cam").checked || "Check this box. You need to have your dash cam before you book." : CHECKS[id](input(id).value);
    mark(id, ok === true ? "" : ok);
    return ok === true;
  }
  // Marks what's missing and goes to the first one. True if everything is filled in.
  function detailsDone() {
    var bad = ["name", "phone", "email", "address", "cam"].filter(function (id) { return !check(id); });
    if (bad.length) goTo(bad[0]);
    return !bad.length;
  }
  function goTo(id) {
    input(id).scrollIntoView({ block: "center", behavior: "smooth" });
    input(id).focus({ preventScroll: true });
  }

  // ---------- Pay and book ----------
  function say(message) {
    var p = $("#co-error");
    p.textContent = message || "";
    p.hidden = !message;
  }
  function working(text) {
    busy = Boolean(text);
    var b = $("#co-submit");
    b.disabled = busy;
    b.textContent = text || "Pay " + money(order.deposit) + " and book";
  }
  var FIELD_IDS = { name: "name", phone: "phone", email: "email", address: "address", camInHand: "cam" };
  var NOT_CHARGED = " You weren't charged.";

  function timeTaken() {
    var was = day;
    loadTimes(was).then(function () { $("#co-days-title").scrollIntoView({ block: "center", behavior: "smooth" }); });
    pickTime(null);
    var p = $("#co-taken");
    p.textContent = "Sorry, someone just booked that time." + NOT_CHARGED + " Please pick another one.";
    p.hidden = false;
  }

  function pay(e) {
    e.preventDefault();
    if (busy || !start) return;
    say("");
    $("#co-taken").hidden = true;
    if (!detailsDone()) return;
    if (!elements) { say("The payment box is still loading. Try again in a moment."); return; }
    saveDetails();
    working("One moment…");

    elements.submit().then(function (r) {
      if (r.error) return stop(r.error.message);
      return api("/api/start", {
        area: order.area, cars: order.cars, vehicles: order.vehicles, hardwire: order.hardwire, kit: order.kit, promo: order.promo,
        start: start, previous: last,
        name: input("name").value, phone: input("phone").value, email: input("email").value,
        address: input("address").value, notes: input("notes").value, camInHand: input("cam").checked
      }).then(function (s) {
        if (!s.ok) {
          working("");
          if (s.code === "taken") return timeTaken();
          if (s.code === "field" && FIELD_IDS[s.field]) { mark(FIELD_IDS[s.field], s.error); return goTo(FIELD_IDS[s.field]); }
          return say(s.error || "Something went wrong. Please try again.");
        }
        if (s.state) return handle(s); // the last try went through after all
        last = { id: s.id, secret: s.secret };
        working("Paying…");
        return stripe.confirmPayment({
          elements: elements, clientSecret: s.secret, redirect: "if_required",
          confirmParams: {
            return_url: window.location.origin + window.location.pathname + "?paid=1" + (order.promo ? "&promo=" + encodeURIComponent(order.promo) : ""),
            payment_method_data: { billing_details: { email: input("email").value.trim(), phone: input("phone").value.trim() } }
          }
        }).then(function (c) {
          if (c.error && (c.error.type === "card_error" || c.error.type === "validation_error")) return stop(c.error.message);
          // Any other error can also mean the connection dropped after the card was approved, so ask the backend.
          working("Booking your time…");
          return finish(s.id, s.secret).then(handle);
        });
      });
    }).catch(function () {
      stop("We lost the connection. Before you try again, check your email. If you got a booking email from us, you're all set.");
    });
  }
  function stop(message) { working(""); say(message); }

  // Asks the backend to book. Tries again if the connection drops.
  function finish(id, secret, tries) {
    tries = tries || 0;
    return api("/api/finish", { id: id, secret: secret }).then(function (r) {
      if (!r.ok && r.code === "problem") throw new Error("try again");
      return r;
    }).catch(function (e) {
      if (tries >= 4) throw e;
      return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return finish(id, secret, tries + 1); });
    });
  }

  function handle(r) {
    working("");
    if (r.state === "booked") {
      try { window.sessionStorage.removeItem(SAVED); } catch (e) { /* storage is off */ }
      last = null;
      return onDone(r.booking);
    }
    if (r.state === "unpaid") return say("The payment didn't go through. Please try again.");
    last = null;
    if (r.why === "taken") return timeTaken();
    if (r.why === "email") { mark("email", "This email address can't get mail. Check it and try again." + NOT_CHARGED); return goTo("email"); }
    if (r.why === "already") return say("You already have a booking at this time, so we didn't charge you again. Check your email for it.");
    say("We couldn't finish your booking." + NOT_CHARGED + " Please try again.");
  }

  // ---------- Start ----------
  function mount(el, theOrder, done) {
    root = el;
    var first = !root.dataset.ready;
    root.dataset.ready = "1";
    order = theOrder;
    onDone = done;
    start = day = null;
    $("#co-form").hidden = true;
    $("#co-taken").hidden = true;
    say("");
    working("");
    if (first) {
      $("#co-form").addEventListener("submit", pay);
      ["name", "phone", "email", "address"].forEach(function (id) {
        input(id).addEventListener("input", function () { if (input(id).closest(".field").classList.contains("missing")) check(id); });
      });
      input("cam").addEventListener("change", function () { mark("cam", ""); });
      restoreDetails();
    }
    loadTimes();
    loadStripe().catch(function () { /* shown when they pick a time */ });
  }

  // Cash App and some banks send people away to pay, then back here.
  function returning() {
    var q = new URLSearchParams(window.location.search);
    if (!q.get("paid") || !q.get("payment_intent")) return null;
    var id = q.get("payment_intent"), secret = q.get("payment_intent_client_secret");
    window.history.replaceState(null, "", window.location.pathname);
    return finish(id, secret);
  }

  return { mount: mount, returning: returning, clock: clock, longDay: longDay, ends: ends };
})();
