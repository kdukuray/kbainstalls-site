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
  minutesPerCar: 90,
  maxCars: 3,

  // Order here is the order customers see. The hours for each area are set in
  // Cal.com only. maxCars lowers the car limit for an area whose hours are too
  // short for 3 cars (4.5 hours).
  areas: [
    { id: "bronx",       label: "Bronx" },
    { id: "manhattan",   label: "Manhattan" },
    { id: "new-jersey",  label: "New Jersey", maxCars: 2 },
    { id: "queens",      label: "Queens" },
    { id: "long-island", label: "Long Island" },
    { id: "brooklyn",    label: "Brooklyn", maxCars: 2 }
  ],

  // Dash cam dropdown. "Other" (with a text box) is always added at the end.
  // The 3 we recommend (dashcams.html) come first.
  dashcams: [
    "VIOFO A229 Plus",
    "Vantrue S1 Pro Max",
    "WOLFBOX G850 Pro (mirror)",
    "VIOFO A229 Pro",
    "VIOFO A119 Mini 2",
    "Garmin (any model)",
    "Nextbase (any model)",
    "Vantrue N4 Pro / N4",
    "REDTIGER (any model)",
    "Rove R2-4K / R3",
    "70mai (any model)",
    "BlackVue (any model)",
    "Wolfbox (any model)"
  ],

  // Identifiers of the booking questions on each Cal.com link. The answers from
  // the questions on this site are pre-filled into them.
  calFields: {
    dashcam: "dashcam",
    cars: "cars",
    hardwire: "hardwire",
    camInHand: "cam-in-hand",
    hardwireKit: "hardwire-kit"
  }
};
