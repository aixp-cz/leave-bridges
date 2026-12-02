import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const source = readFileSync(new URL("../docs/svatky.js", import.meta.url));
const wrapped = Buffer.concat([source, Buffer.from("\nexport default globalThis.Svatky;\n")]);
const { default: api } = await import(`data:text/javascript;base64,${wrapped.toString("base64")}`);
const { analyzeYear, dayNumber, easterSunday, parts, sweep } = api;

const failures = [];
function assert(cond, msg) {
  if (!cond) failures.push(msg);
}

const knownEaster = {
  2000: [4, 23],
  2016: [3, 27],
  2020: [4, 12],
  2024: [3, 31],
  2025: [4, 20],
  2026: [4, 5],
  2027: [3, 28],
};
for (const [year, [month, day]] of Object.entries(knownEaster)) {
  const n = easterSunday(Number(year));
  const p = parts(n);
  assert(p.m === month && p.d === day, `Velikonoce ${year}: ${p.d}.${p.m}. místo ${day}.${month}.`);
}

const y2016 = analyzeYear(2016, "zakon");
assert(y2016.holidayList.length === 13, `2016 má mít 13 svátků, má ${y2016.holidayList.length}`);
const y2015 = analyzeYear(2015, "zakon");
assert(y2015.holidayList.length === 12, `2015 má mít 12 svátků, má ${y2015.holidayList.length}`);
assert(!y2015.holidayList.some((h) => h.name === "Velký pátek"), "2015 nemá mít Velký pátek");
assert(y2016.holidayList.some((h) => h.name === "Velký pátek"), "2016 má mít Velký pátek");

const jul4 = dayNumber(2016, 7, 4);
const julyBridge = y2016.offers.find((o) => o.from === jul4);
assert(julyBridge && julyBridge.cost === 1 && julyBridge.streak === 5, "4. 7. 2016 má být most za 5 dní");

const nov18 = dayNumber(2016, 11, 18);
const novBridge = y2016.offers.find((o) => o.from === nov18);
assert(novBridge && novBridge.cost === 1 && novBridge.streak === 4, "18. 11. 2016 má být most za 4 dny");

assert(y2016.weekendHolidays >= 1, "2016 má víkendový svátek");
assert(!y2016.offers.some((o) => o.from === dayNumber(2016, 5, 2)), "2. 5. 2016 není most");
assert(y2016.best.cost === 1 && y2016.best.streak === 5 && y2016.best.from === jul4, "nejlepší výměna 2016 je 4. 7.");

const y2018 = analyzeYear(2018, "zakon");
assert(
  y2018.best.cost === 2 && y2018.best.streak === 9 && y2018.best.from === dayNumber(2018, 12, 27),
  "nejlepší výměna 2018 jsou 27.–28. 12.",
);
const y2019 = analyzeYear(2019, "zakon");
assert(y2019.best.cost === 1 && y2019.best.streak === 6, "2019 má výměnu 1 → 6");
assert(y2019.tied.length === 2, "2019 má dvě rovnocenné výměny");
assert(y2019.boughtLongest.length === 9, "oba mosty 2019 dají 9 dní");

const y2026 = analyzeYear(2026, "zakon");
assert(y2026.daysInYear - y2026.restDays === 250, `2026 má mít 250 pracovních dnů, má ${y2026.daysInYear - y2026.restDays}`);
assert(y2026.weekendHolidays === 2 && y2026.weekdayHolidays === 11, "2026: 11 svátků ve všední den, 2 o víkendu");

const expected = { 0: 5, 1: 4.5, 2: 6, 3: 4.5, 4: 4, 5: 4, 6: 5 };
const long = sweep(2016, 2300, "zakon");
for (const row of long) {
  assert(row.naturalLongest.length <= 5, `${row.year}: přirozené volno delší než 5`);
  const wd = parts(dayNumber(row.year, 12, 24)).wd;
  const rate = row.best.streak / row.best.cost;
  assert(Math.abs(rate - expected[wd]) < 1e-9, `${row.year}: poměr ${rate} místo ${expected[wd]} pro Štědrý den wd=${wd}`);
}
assert(long.every((row) => row.year < 2016 || row.naturalLongest.length >= 4), "chybí přirozené volno");

const sub = analyzeYear(2016, "nahrada");
const subDays = new Set(sub.holidayList.filter((h) => h.substitute).map((h) => h.day));
assert(subDays.has(dayNumber(2016, 5, 2)), "náhrada za 1. 5. 2016 je 2. 5.");
assert(subDays.has(dayNumber(2016, 5, 9)), "náhrada za 8. 5. 2016 je 9. 5.");
assert(subDays.has(dayNumber(2016, 12, 27)), "náhrada za Štědrý den 2016 je 27. 12.");
assert(subDays.has(dayNumber(2016, 12, 28)), "náhrada za Boží hod 2016 je 28. 12.");

const rows = sweep(1993, 2100, "zakon");
const modern = rows.filter((r) => r.year >= 2016);
function maxBy(list, fn) {
  return list.reduce((a, b) => (fn(b) > fn(a) ? b : a));
}
function minBy(list, fn) {
  return list.reduce((a, b) => (fn(b) < fn(a) ? b : a));
}

const bestRow = maxBy(modern, (r) => r.best?.streak ?? 0);
const worstGift = minBy(modern, (r) => r.weekdayHolidays);
const bestGift = maxBy(modern, (r) => r.weekdayHolidays);
const streak6 = modern.filter((r) => r.best && r.best.cost === 1 && r.best.streak === 6).map((r) => r.year);
const never6 = modern.filter((r) => (r.best?.streak ?? 0) < 6);

const summary = {
  range: [1993, 2100],
  bestDeal: {
    year: bestRow.year,
    streak: bestRow.best.streak,
    cost: bestRow.best.cost,
    span: [bestRow.best.streakFrom, bestRow.best.streakTo],
    bridge: bestRow.best.from,
  },
  yearsWithStreak6: streak6,
  yearsWithout6: never6.length,
  maxWeekdayHolidays: { year: bestGift.year, n: bestGift.weekdayHolidays, weekend: bestGift.weekendHolidays },
  minWeekdayHolidays: { year: worstGift.year, n: worstGift.weekdayHolidays, weekend: worstGift.weekendHolidays },
  sample2026: pack(analyzeYear(2026, "zakon")),
  sample2027: pack(analyzeYear(2027, "zakon")),
  sample2016: pack(y2016),
};

function pack(r) {
  return {
    year: r.year,
    weekdayHolidays: r.weekdayHolidays,
    weekendHolidays: r.weekendHolidays,
    restDays: r.restDays,
    natural: r.naturalLongest && {
      length: r.naturalLongest.length,
      from: parts(r.naturalLongest.from),
      to: parts(r.naturalLongest.to),
    },
    best: r.best && {
      cost: r.best.cost,
      streak: r.best.streak,
      bridge: parts(r.best.from),
      from: parts(r.best.streakFrom),
      to: parts(r.best.streakTo),
    },
    boughtCost: r.boughtCost,
    boughtLongest: r.boughtLongest.length,
    offers: r.offers.map((o) => ({
      cost: o.cost,
      streak: o.streak,
      bridge: `${parts(o.from).d}.${parts(o.from).m}.`,
    })),
    holidays: r.holidayList.map((h) => `${h.d ?? parts(h.day).d}.${parts(h.day).m}. ${["ne","po","út","st","čt","pá","so"][h.wd]} ${h.name}`),
  };
}

mkdirSync(new URL("../results/", import.meta.url), { recursive: true });
writeFileSync(new URL("../results/summary.json", import.meta.url), JSON.stringify(summary, null, 2));

const lines = [];
lines.push(`selhání: ${failures.length}`);
for (const f of failures) lines.push(`  ${f}`);
lines.push(`nejdelší koupený most 2016–2100: ${bestRow.year} za ${bestRow.best.cost} → ${bestRow.best.streak}`);
lines.push(`roků s výměnou 1 den za 6 dní: ${streak6.length} (${streak6.join(", ")})`);
lines.push(`nejvíc svátků ve všední den: ${bestGift.year} = ${bestGift.weekdayHolidays}, víkend ${bestGift.weekendHolidays}`);
lines.push(`nejmíň svátků ve všední den: ${worstGift.year} = ${worstGift.weekdayHolidays}, víkend ${worstGift.weekendHolidays}`);
lines.push("--- 2026 ---");
lines.push(JSON.stringify(summary.sample2026, null, 2));
lines.push("--- 2027 ---");
lines.push(JSON.stringify(summary.sample2027, null, 2));
console.log(lines.join("\n"));
if (failures.length) process.exit(1);
