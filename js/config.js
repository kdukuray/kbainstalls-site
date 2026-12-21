/*
 * KBA Installs site settings. This is the one file to edit for prices, areas,
 * the dash cam list and the Cal.com account.
 */
window.KBA_CONFIG = {
  // Cal.com account username (cal.com/<username>). Each area is its own Cal.com
  // link: cal.com/<username>/<slug>.
  calUsername: "kbainstalls",
  calOrigin: "https://app.cal.com",
  // false: show a placeholder box instead of the Cal.com calendar (before the
  // Cal.com links exist). Set to true once they do.
  calReady: false,

  prices: { perCar: 100, hardwirePerCar: 30, deposit: 30 },
  minutesPerCar: 90,

  // Order here is the order customers see.
  areas: [
    { id: "bronx",       label: "Bronx",       when: "Saturdays, 8 AM to 1 PM", short: "Sat 8 AM–1 PM" },
    { id: "manhattan",   label: "Manhattan",   when: "Saturdays, 8 AM to 1 PM", short: "Sat 8 AM–1 PM" },
    { id: "new-jersey",  label: "New Jersey",  when: "Saturdays, 2 PM to 6 PM", short: "Sat 2 PM–6 PM" },
    { id: "queens",      label: "Queens",      when: "Sundays, 8 AM to 1 PM",   short: "Sun 8 AM–1 PM" },
    { id: "long-island", label: "Long Island", when: "Sundays, 8 AM to 1 PM",   short: "Sun 8 AM–1 PM" },
    { id: "brooklyn",    label: "Brooklyn",    when: "Sundays, 2 PM to 6 PM",   short: "Sun 2 PM–6 PM" }
  ],

  // Dash cam dropdown. "Other" (with a text box) is always added at the end.
  dashcams: [
    "VIOFO A229 Pro",
    "VIOFO A229 Plus",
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
