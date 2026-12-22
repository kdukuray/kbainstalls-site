/*
 * KBA Installs site settings. This is the one file to edit for prices, areas and
 * promo codes. The booking backend reads it too, so publish both after a change. After changing any .js or .css file, raise its
 * ?v= number in index.html so browsers don't keep using their saved copy.
 */
window.KBA_CONFIG = {
  // Address of the booking backend. The test page has its own, at the same address as the page.
  api: /(^|\.)kbainstalls\.com$/.test(window.location.hostname) ? "https://kba-booking.kbainstalls.workers.dev" : "",

  prices: { perCar: 100, hardwirePerCar: 30, deposit: 30 },

  // Promo codes, typed in the "Book with a promo code" box or sent as a link,
  // e.g. kbainstalls.com/?promo=EOY60. A code replaces the per-car price and the
  // deposit. Hardwire is included and there's no travel fee.
  // To end the promo, empty "codes": the promo code button disappears too.
  promo: {
    codes: { EOY60: 60, EOY65: 65, EOY70: 70, EOY75: 75 },
    deposit: 25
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
  }
};
