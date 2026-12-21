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
  minutesPerCar: 120,
  // 3 cars (6 hours) doesn't fit any area's hours, so the limit is 2. To allow
  // 3, make the hours in Cal.com longer first, then set this to 3.
  maxCars: 2,

  // Order here is the order customers see. The hours for each area are set in
  // Cal.com only. An area can have its own lower maxCars if its hours are
  // shorter.
  areas: [
    { id: "bronx",       label: "Bronx" },
    { id: "manhattan",   label: "Manhattan" },
    { id: "new-jersey",  label: "New Jersey" },
    { id: "queens",      label: "Queens" },
    { id: "long-island", label: "Long Island" },
    { id: "brooklyn",    label: "Brooklyn" }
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
    hardwireKit: "hardwire-kit"
  }
};
