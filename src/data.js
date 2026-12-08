// Illustrative mock data. Replace with an API in production.

export const services = [
  { icon: "box", title: "Express parcel", text: "Door-to-door parcels with same-day and next-day SLAs, live tracking and OTP handover.", tag: "Up to 30 kg" },
  { icon: "truck", title: "FTL & LTL freight", text: "Full and part truckloads on fixed lanes with load consolidation and e-way bill support.", tag: "Up to 18 t" },
  { icon: "warehouse", title: "Warehousing & fulfilment", text: "Inbound, put-away, pick-pack and dispatch with inventory visibility by SKU.", tag: "WMS-linked" },
  { icon: "snow", title: "Cold chain", text: "2–8 °C and frozen transport with continuous temperature logging attached to the POD.", tag: "GDP-aligned" },
  { icon: "bolt", title: "EV last-mile", text: "Electric 2W, 3W and mini-trucks for dense urban zones, with charging built into dispatch.", tag: "Zero tailpipe" },
  { icon: "return", title: "Reverse logistics", text: "Scheduled pickups for returns, RTO handling, QC checks and restock or refurbish flows.", tag: "Returns & RTO" },
];

export const steps = [
  { t: "Book", d: "Order via app, API or EDI. Rate, vehicle and promised delivery window are confirmed upfront." },
  { t: "First-mile pickup", d: "The nearest verified driver collects at the slot. Weight and count are captured and scanned." },
  { t: "Hub sort", d: "Parcels are scanned in, sorted by destination and consolidated into line-haul loads." },
  { t: "Line-haul", d: "Hub-to-hub trunk movement with geofenced milestones and predictive ETA." },
  { t: "Last-mile", d: "Route-optimised runs by delivery zone, with the customer notified before arrival." },
  { t: "Proof of delivery", d: "OTP, photo and signature are captured. Failed attempts are logged with a reason code." },
];

const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const days7 = ["Tue","Wed","Thu","Fri","Sat","Sun","Mon"];
const days30 = Array.from({ length: 30 }, (_, i) => `D${i + 1}`);

const wave = (n, base, amp, seed) =>
  Array.from({ length: n }, (_, i) => +(base + Math.sin(i * 0.9 + seed) * amp + Math.cos(i * 0.37 + seed) * amp * 0.5).toFixed(1));

export const periods = {
  "7d": {
    label: "last 7 days",
    labels: days7,
    otd: [95.8, 96.2, 96.9, 95.4, 94.9, 96.6, 97.1],
    kpis: {
      deliveries: { value: 298400, delta: 4.1, spark: [41, 43, 44, 42, 38, 40, 46] },
      otd: { value: 96.2, delta: 0.8, spark: [95.8, 96.2, 96.9, 95.4, 94.9, 96.6, 97.1] },
      avgtime: { value: 38, delta: -3.2, spark: [41, 40, 39, 40, 41, 38, 37] },
      util: { value: 83, delta: 1.9, spark: [79, 82, 84, 83, 78, 81, 85] },
    },
  },
  "30d": {
    label: "last 30 days",
    labels: days30,
    otd: wave(30, 96.2, 1.1, 1),
    kpis: {
      deliveries: { value: 1284000, delta: 8.4, spark: wave(12, 40, 6, 2) },
      otd: { value: 96.4, delta: 1.2, spark: wave(12, 96.2, 0.9, 1) },
      avgtime: { value: 38, delta: -5.0, spark: wave(12, 40, 2.5, 3) },
      util: { value: 82, delta: 2.6, spark: wave(12, 80, 3, 4) },
    },
  },
  "12m": {
    label: "last 12 months",
    labels: months,
    otd: [93.1, 93.8, 94.2, 94.0, 94.9, 95.3, 95.1, 95.8, 96.0, 96.2, 96.4, 96.6],
    kpis: {
      deliveries: { value: 14120000, delta: 31.7, spark: [8.2, 8.9, 9.6, 10.1, 10.4, 11.0, 11.6, 12.0, 12.6, 13.1, 13.6, 14.1] },
      otd: { value: 95.1, delta: 3.5, spark: [93.1, 93.8, 94.2, 94.0, 94.9, 95.3, 95.1, 95.8, 96.0, 96.2, 96.4, 96.6] },
      avgtime: { value: 41, delta: -14.6, spark: [52, 51, 49, 48, 47, 46, 45, 44, 43, 42, 41, 41] },
      util: { value: 79, delta: 9.3, spark: [68, 70, 71, 73, 74, 75, 77, 78, 78, 79, 80, 82] },
    },
  },
};

export const kpiMeta = {
  deliveries: {
    name: "Deliveries completed", unit: "", good: "up",
    def: "Shipments with a confirmed proof of delivery in the period.",
  },
  otd: {
    name: "On-time delivery rate", unit: "%", good: "up", decimals: 1, target: "Target 95%",
    def: "OTD = deliveries made within the promised window ÷ total deliveries.",
  },
  avgtime: {
    name: "Avg last-mile time", unit: " min", good: "down",
    def: "Average minutes from out-for-delivery scan to proof of delivery.",
  },
  util: {
    name: "Fleet utilisation", unit: "%", good: "up", target: "Target 80%",
    def: "Vehicle hours on active trips ÷ available vehicle hours.",
  },
};

export const hourly = [12, 8, 5, 4, 6, 14, 38, 74, 118, 142, 151, 138, 126, 132, 140, 148, 129, 104, 82, 56, 38, 27, 20, 15];

export const fleet = [
  { label: "In transit", value: 412, cls: "teal" },
  { label: "Loading / unloading", value: 96, cls: "navy" },
  { label: "Charging", value: 74, cls: "amber" },
  { label: "Idle", value: 58, cls: "grey" },
  { label: "Maintenance", value: 31, cls: "red" },
];

export const fails = [
  { label: "Customer unavailable", value: 38 },
  { label: "Address incorrect / incomplete", value: 24 },
  { label: "Refused / COD not ready", value: 17 },
  { label: "Access / society restriction", value: 11 },
  { label: "Other", value: 10 },
];

export const mini = [
  ["First-attempt success", "92.7%", "FADS"],
  ["Cost per delivery", "₹41.8", "all-in"],
  ["Avg hub dwell time", "3.1 h", "scan-in to dispatch"],
  ["POD capture rate", "99.2%", "OTP / photo"],
  ["Damage & claims", "0.18%", "of shipments"],
  ["Load factor", "78%", "capacity filled"],
  ["CO₂ per parcel", "0.21 kg", "–47% vs diesel"],
  ["EV share of km", "71%", "network-wide"],
];

export const regions = [
  { name: "Bengaluru", deliveries: 412000, otd: 97.4, fads: 94.1, time: 34, util: 86 },
  { name: "Hyderabad", deliveries: 238000, otd: 96.1, fads: 92.8, time: 39, util: 83 },
  { name: "Chennai", deliveries: 196000, otd: 95.6, fads: 92.0, time: 40, util: 81 },
  { name: "Mumbai", deliveries: 224000, otd: 94.2, fads: 90.3, time: 46, util: 79 },
  { name: "Pune", deliveries: 118000, otd: 96.8, fads: 93.5, time: 36, util: 82 },
  { name: "Delhi NCR", deliveries: 96000, otd: 92.6, fads: 88.7, time: 52, util: 74 },
];

export const hubs = [
  { name: "Bengaluru", x: 300, y: 330, main: true },
  { name: "Hyderabad", x: 330, y: 240 },
  { name: "Chennai", x: 400, y: 345 },
  { name: "Mumbai", x: 170, y: 220 },
  { name: "Pune", x: 200, y: 255 },
  { name: "Delhi NCR", x: 270, y: 70 },
  { name: "Ahmedabad", x: 120, y: 160 },
  { name: "Kolkata", x: 500, y: 150 },
  { name: "Kochi", x: 250, y: 410 },
];

export const routes = [
  [0, 1], [0, 2], [0, 4], [0, 8], [1, 3], [1, 5], [1, 7], [3, 4], [3, 6], [5, 6], [5, 7], [2, 1],
];

export const faqs = [
  ["How is on-time delivery measured?", "A shipment counts as on time when proof of delivery is captured inside the promised window. We report OTD per lane, hub and customer."],
  ["What is first-attempt delivery success?", "The share of shipments delivered on the first try, without a reattempt. Slot booking, OTP handover and address validation are the main levers."],
  ["Can you handle temperature-controlled freight?", "Yes. Cold-chain vehicles log temperature continuously, and the record is attached to the proof of delivery."],
  ["Do you integrate with our systems?", "Rates, booking, tracking webhooks and invoicing are available by REST API, and EDI is supported for larger shippers."],
  ["How do you reduce emissions?", "An electric-first urban fleet, load consolidation to raise fill, and route optimisation to cut empty kilometres."],
];
