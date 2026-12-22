/*
 * KBA Installs site settings. This is the one file to edit for prices, areas,
 * the dash cam list and the Cal.com account.
 */
window.KBA_CONFIG = {
  // Cal.com account username (cal.com/<username>). Each area is its own Cal.com
  // link: cal.com/<username>/<slug>.
  calUsername: "kbainstalls",
  calOrigin: "https://app.cal.com",
  // true: show the live Cal.com calendar. false: show a placeholder box instead.
  calReady: true,

  prices: { perCar: 100, hardwirePerCar: 30, deposit: 30 },

  // Promo codes, typed in the "Book with a promo code" box or sent as a link,
  // e.g. kbainstalls.com/?promo=EOY60. A code replaces the per-car price and the
  // deposit. Hardwire is included and there's no travel fee.
  // Promo bookings use the area's own promo link in Cal.com (cal.com/<username>/
  // <area>-promo), because the deposit amount is set there. If you change the
  // deposit here, change it in Cal.com too. To end the promo, empty "codes": the
  // promo code button disappears too.
  promo: {
    codes: { EOY60: 60, EOY65: 65, EOY70: 70, EOY75: 75 },
    deposit: 25,
    calSuffix: "-promo"
  },

  minutesPerCar: 120,
  // 3 cars (6 hours) just fits the morning areas' hours in Cal.com (8 AM - 2 PM).
  // If those hours get shorter, lower this to 2.
  maxCars: 3,

  // Order here is the order customers see. The hours for each area are set in
  // Cal.com only. An area can have its own lower maxCars if its hours are
  // shorter. travelFee is added once per booking and paid at the install (it is
  // also written in index.html under Prices and in that area's Cal.com link).
  areas: [
    { id: "bronx",       label: "Bronx" },
    { id: "manhattan",   label: "Manhattan" },
    { id: "new-jersey",  label: "New Jersey", travelFee: 20 },
    { id: "queens",      label: "Queens" },
    { id: "long-island", label: "Long Island", travelFee: 20 },
    { id: "brooklyn",    label: "Brooklyn" }
  ],

  // Dash cam dropdown. "Other" (with a text box) is always added at the end.
  // The ones we recommend (dashcams.html) come first.
  dashcams: [
    "VIOFO A229 Plus",
    "Vantrue S1 Pro Max",
    "WOLFBOX G850 Pro (mirror)",
    "REDTIGER F7NP",
    "REDTIGER F17 (with inside camera)",
    "VIOFO A229 Pro",
    "VIOFO A119 Mini 2",
    "Garmin (any model)",
    "Nextbase (any model)",
    "Vantrue N4 Pro / N4",
    "REDTIGER (other model)",
    "Rove R2-4K / R3",
    "70mai (any model)",
    "BlackVue (any model)",
    "Wolfbox (any model)"
  ],

  // Car question. The full list of makes and models is in js/cars.js. These
  // makes are also shown at the top of the make dropdown.
  popularMakes: [
    "Toyota", "Honda", "Ford", "Chevrolet", "Nissan", "Hyundai", "Kia", "Jeep",
    "Tesla", "BMW", "Mercedes-Benz", "Lexus", "Audi", "Acura", "Subaru",
    "Volkswagen", "Mazda", "Dodge", "Ram", "GMC"
  ],
  oldestYear: 1990, // older cars pick "Before 1990"

  // Cars we don't hardwire. They can still book a standard install.
  // makes: every model of that make. models: only those models of that make.
  // Names must match js/cars.js (capitals, spaces and dashes don't matter).
  noHardwire: {
    makes: [
      "Rolls-Royce", "Lamborghini", "Ferrari", "Bentley", "McLaren", "Bugatti",
      "Aston Martin", "Maybach", "Pagani", "Koenigsegg"
    ],
    models: {
      "Ford": ["Fusion"]
    }
  },

  // Identifiers of the booking questions on each Cal.com link. The answers from
  // the questions on this site are pre-filled into them.
  calFields: {
    dashcam: "dashcam",
    cars: "cars",
    vehicles: "vehicles",
    hardwire: "hardwire",
    camInHand: "cam-in-hand",
    hardwireKit: "hardwire-kit",
    promo: "promo" // only on the promo links
  }
};
