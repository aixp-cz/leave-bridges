// Český kalendář dnů klidu a „mostů“ (1–2 pracovní dny mezi dny klidu).
// Data jsou v UTC, aby posun pásma neposunul datum.
// Obal je funkce, aby šlo soubor otevřít jako obyčejný skript z file://.

globalThis.Svatky = (() => {
const MONTHS = [
  "ledna", "února", "března", "dubna", "května", "června",
  "července", "srpna", "září", "října", "listopadu", "prosince",
];

const WEEKDAYS = ["neděle", "pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota"];

function dayNumber(year, month, day) {
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

function parts(n) {
  const dt = new Date(n * 86400000);
  return {
    y: dt.getUTCFullYear(),
    m: dt.getUTCMonth() + 1,
    d: dt.getUTCDate(),
    wd: dt.getUTCDay(),
  };
}

function isWeekend(n) {
  const wd = parts(n).wd;
  return wd === 0 || wd === 6;
}

// Meeus / Jones / Butcher, gregoriánské velikonoce (západní).
function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return dayNumber(year, month, day);
}

function fixedHolidays(year, goodFriday) {
  const easter = easterSunday(year);
  const list = [
    [dayNumber(year, 1, 1), "Nový rok"],
    [easter + 1, "Velikonoční pondělí"],
    [dayNumber(year, 5, 1), "Svátek práce"],
    [dayNumber(year, 5, 8), "Den vítězství"],
    [dayNumber(year, 7, 5), "Cyril a Metoděj"],
    [dayNumber(year, 7, 6), "Jan Hus"],
    [dayNumber(year, 9, 28), "Den české státnosti"],
    [dayNumber(year, 10, 28), "Vznik Československa"],
    [dayNumber(year, 11, 17), "17. listopad"],
    [dayNumber(year, 12, 24), "Štědrý den"],
    [dayNumber(year, 12, 25), "1. svátek vánoční"],
    [dayNumber(year, 12, 26), "2. svátek vánoční"],
  ];
  if (goodFriday) list.push([easter - 2, "Velký pátek"]);
  return list;
}

function modeOf(name) {
  if (name === "zakon") return { id: "zakon", goodFridayFrom: 2016, substitute: false };
  if (name === "s-patkem") return { id: "s-patkem", goodFridayFrom: 0, substitute: false };
  if (name === "nahrada") return { id: "nahrada", goodFridayFrom: 2016, substitute: true };
  throw new Error(`neznámý režim: ${name}`);
}

function holidayMap(year, mode) {
  const map = new Map();
  const friday = year >= mode.goodFridayFrom;
  for (const [day, name] of fixedHolidays(year, friday)) {
    map.set(day, { name, substitute: false });
  }
  return map;
}

function restMap(centerYear, mode) {
  const map = new Map();
  for (const year of [centerYear - 1, centerYear, centerYear + 1]) {
    for (const [day, info] of holidayMap(year, mode)) map.set(day, info);
  }
  if (mode.substitute) {
    const original = [...map.keys()].sort((a, b) => a - b);
    for (const day of original) {
      if (!isWeekend(day)) continue;
      let d = day + 1;
      while (isWeekend(d) || map.has(d)) d += 1;
      const src = map.get(day);
      map.set(d, { name: `Náhradní volno za ${src.name}`, substitute: true, forDay: day });
    }
  }
  return map;
}

function kindOf(day, holidays) {
  if (holidays.has(day)) return holidays.get(day).substitute ? "substitute" : "holiday";
  if (isWeekend(day)) return "weekend";
  return "work";
}

function runsBetween(from, to, holidays) {
  const runs = [];
  let cur = null;
  for (let d = from; d <= to; d += 1) {
    const kind = kindOf(d, holidays);
    const rest = kind !== "work";
    if (!cur || cur.rest !== rest) {
      cur = { rest, from: d, to: d };
      runs.push(cur);
    } else {
      cur.to = d;
    }
  }
  return runs;
}

function formatDay(n) {
  const p = parts(n);
  return `${WEEKDAYS[p.wd]} ${p.d}. ${MONTHS[p.m - 1]} ${p.y}`;
}

function formatSpan(from, to) {
  const a = parts(from);
  const b = parts(to);
  if (from === to) return formatDay(from);
  const left = `${WEEKDAYS[a.wd]} ${a.d}. ${MONTHS[a.m - 1]}`;
  const right = `${WEEKDAYS[b.wd]} ${b.d}. ${MONTHS[b.m - 1]}`;
  if (a.y === b.y) return `${left} – ${right} ${a.y}`;
  return `${left} ${a.y} – ${right} ${b.y}`;
}

function longestOverlap(runs, start, end) {
  let best = null;
  for (const run of runs) {
    if (!run.rest) continue;
    if (run.to < start || run.from >= end) continue;
    const length = run.to - run.from + 1;
    if (
      !best
      || length > best.length
      || (length === best.length && run.from < best.from)
    ) {
      best = {
        from: run.from,
        to: run.to,
        length,
        crosses: run.from < start || run.to >= end,
      };
    }
  }
  return best;
}

function analyzeYear(year, modeName) {
  const mode = typeof modeName === "string" ? modeOf(modeName) : modeName;
  const holidays = restMap(year, mode);
  const start = dayNumber(year, 1, 1);
  const end = dayNumber(year + 1, 1, 1);
  const scanFrom = dayNumber(year - 1, 1, 1);
  const scanTo = dayNumber(year + 1, 12, 31);
  const runs = runsBetween(scanFrom, scanTo, holidays);

  const offers = [];
  for (let i = 1; i < runs.length - 1; i += 1) {
    const run = runs[i];
    if (run.rest) continue;
    const cost = run.to - run.from + 1;
    if (cost > 2) continue;
    if (!runs[i - 1].rest || !runs[i + 1].rest) continue;
    if (run.from < start || run.from >= end) continue;
    const streakFrom = runs[i - 1].from;
    const streakTo = runs[i + 1].to;
    const days = [];
    for (let d = run.from; d <= run.to; d += 1) days.push(d);
    offers.push({
      cost,
      from: run.from,
      to: run.to,
      days,
      streakFrom,
      streakTo,
      streak: streakTo - streakFrom + 1,
    });
  }
  offers.sort(compareOffers);

  const bought = new Set();
  for (const offer of offers) {
    if (offer.cost !== 1) continue;
    for (const d of offer.days) bought.add(d);
  }
  const withBought = new Map(holidays);
  for (const d of bought) {
    if (!withBought.has(d)) withBought.set(d, { name: "Dovolená", substitute: false, leave: true });
  }
  const boughtRunList = runsBetween(scanFrom, scanTo, withBought);

  let weekdayHolidays = 0;
  let weekendHolidays = 0;
  let substitutes = 0;
  const holidayList = [];
  for (let d = start; d < end; d += 1) {
    const info = holidays.get(d);
    if (!info) continue;
    const p = parts(d);
    const row = { day: d, name: info.name, wd: p.wd, substitute: info.substitute };
    holidayList.push(row);
    if (info.substitute) substitutes += 1;
    else if (isWeekend(d)) weekendHolidays += 1;
    else weekdayHolidays += 1;
  }

  let restDays = 0;
  for (let d = start; d < end; d += 1) {
    if (kindOf(d, holidays) !== "work") restDays += 1;
  }

  const best = offers[0] ?? null;
  const tied = best
    ? offers.filter((o) => o.streak === best.streak && Math.abs(offerRate(o) - offerRate(best)) < 1e-9)
    : [];

  return {
    year,
    mode: mode.id,
    daysInYear: end - start,
    weekdayHolidays,
    weekendHolidays,
    substitutes,
    restDays,
    holidayList,
    offers,
    best,
    tied,
    naturalLongest: longestOverlap(runs, start, end),
    boughtCost: bought.size,
    boughtLongest: longestOverlap(boughtRunList, start, end),
    holidays,
  };
}

function offerRate(offer) {
  return offer.streak / offer.cost;
}

function compareOffers(a, b) {
  const rate = offerRate(b) - offerRate(a);
  if (Math.abs(rate) > 1e-9) return rate;
  if (b.streak !== a.streak) return b.streak - a.streak;
  return a.from - b.from;
}

function sweep(from, to, modeName) {
  const rows = [];
  for (let year = from; year <= to; year += 1) rows.push(analyzeYear(year, modeName));
  return rows;
}

function calendarDays(year, analysis) {
  const start = dayNumber(year, 1, 1);
  const end = dayNumber(year + 1, 1, 1);
  const bridge = new Set();
  const bestDays = new Set();
  for (const offer of analysis.offers) {
    for (const d of offer.days) bridge.add(d);
  }
  for (const offer of analysis.tied ?? []) {
    for (const d of offer.days) bestDays.add(d);
  }
  const days = [];
  for (let d = start; d < end; d += 1) {
    const p = parts(d);
    const info = analysis.holidays.get(d);
    let kind = "work";
    if (info?.substitute) kind = "substitute";
    else if (info) kind = "holiday";
    else if (isWeekend(d)) kind = "weekend";
    else if (bridge.has(d)) kind = "bridge";
    days.push({
      day: d,
      y: p.y,
      m: p.m,
      d: p.d,
      wd: p.wd,
      kind,
      best: bestDays.has(d),
      name: info?.name ?? (kind === "bridge" ? "Most k vybrání dovolenou" : ""),
    });
  }
  return days;
}

const CZECH = { MONTHS, WEEKDAYS };

return {
  analyzeYear,
  calendarDays,
  dayNumber,
  easterSunday,
  formatDay,
  formatSpan,
  modeOf,
  offerRate,
  parts,
  sweep,
  CZECH,
};
})();
