const JOB_COUNT = 24;
const LABOR_RATE = 128;
const TOWNS = [
  { name: "El Cajon", drive: 14 },
  { name: "Santee", drive: 18 },
  { name: "La Mesa", drive: 18 },
  { name: "Lakeside", drive: 20 },
  { name: "Lemon Grove", drive: 22 },
  { name: "Spring Valley", drive: 22 },
  { name: "Alpine", drive: 28 },
  { name: "Jamul", drive: 30 }
];
const WORK = {
  HVAC: [
    "AC repair",
    "Condenser replace",
    "Furnace tune-up",
    "Mini-split install",
    "Duct seal",
    "Thermostat swap",
    "Coil clean",
    "Blower motor"
  ],
  Plumbing: [
    "Water heater swap",
    "Slab leak repair",
    "Repipe section",
    "Main line clear",
    "Shower valve",
    "Hose bib replace",
    "Pressure regulator",
    "Toilet reset"
  ]
};
function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = state + 1831565813 >>> 0;
    let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function townRoster(rnd, count) {
  const roster = [];
  while (roster.length < count) {
    roster.push(...TOWNS);
  }
  roster.length = count;
  for (let i = roster.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    const a = roster[i];
    const b = roster[j];
    roster[i] = b;
    roster[j] = a;
  }
  return roster;
}
function pick(rnd, items) {
  const item = items[Math.floor(rnd() * items.length)];
  if (item === void 0) {
    throw new Error("pick called with an empty list");
  }
  return item;
}
function dollars(value) {
  return Math.round(value);
}
function buildBook(seed) {
  const rnd = makeRandom(seed);
  const jobs = [];
  const firstInvoice = 4100 + Math.floor(rnd() * 800);
  const towns = townRoster(rnd, JOB_COUNT);
  for (let i = 0; i < JOB_COUNT; i += 1) {
    const trade = rnd() < 0.55 ? "HVAC" : "Plumbing";
    const town = towns[i];
    const work = pick(rnd, WORK[trade]);
    const laborHours = Math.round((2.5 + rnd() * 7) * 4) / 4;
    const materials = dollars(130 + laborHours * 44 + rnd() * 640);
    const parts = dollars(materials * (0.985 + rnd() * 0.03));
    const permits = dollars(40 + rnd() * 58);
    const driveMinutes = Math.round(town.drive + (rnd() - 0.5) * 8);
    jobs.push({
      id: `${firstInvoice + i * 3}`,
      work,
      trade,
      town: town.name,
      laborHours,
      materials,
      parts,
      permits,
      driveMinutes,
      total: dollars(laborHours * LABOR_RATE + materials + permits)
    });
  }
  const oddIndex = 3 + Math.floor(rnd() * (JOB_COUNT - 6));
  const plantedLine = rnd() < 0.5 ? "permits" : "materials";
  const base = jobs[oddIndex];
  if (base === void 0) {
    throw new Error("the generator picked a row that does not exist");
  }
  if (plantedLine === "permits") {
    const permits = dollars(300 + rnd() * 110);
    jobs[oddIndex] = {
      ...base,
      permits,
      total: dollars(base.laborHours * LABOR_RATE + base.materials + permits)
    };
  } else {
    const materials = dollars(2400 + rnd() * 1300);
    const parts = dollars(materials * (0.985 + rnd() * 0.03));
    jobs[oddIndex] = {
      ...base,
      materials,
      parts,
      total: dollars(base.laborHours * LABOR_RATE + materials + base.permits)
    };
  }
  return { jobs, plantedId: base.id, plantedLine };
}
export {
  JOB_COUNT,
  buildBook
};
