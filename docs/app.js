(() => {
const {
  analyzeYear,
  calendarDays,
  dayNumber,
  formatDay,
  formatSpan,
  parts,
  sweep,
  CZECH,
} = globalThis.Svatky;

const FROM = 1993;
const TO = 2100;
const LAW_FROM = 2016;
const WEEK_SHORT = ["ne", "po", "út", "st", "čt", "pá", "so"];
const WEEK_WHERE = ["v neděli", "v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek", "v sobotu"];
const ORDER = [2, 6, 0, 1, 3, 4, 5];

const lawRows = sweep(LAW_FROM, TO, "zakon");

const els = {
  lead: document.querySelector("#lead"),
  board: document.querySelector("#board"),
  rok: document.querySelector("#rok"),
  rokValue: document.querySelector("#rok-value"),
  prev: document.querySelector("#prev"),
  next: document.querySelector("#next"),
  rezim: document.querySelector("#rezim"),
  yearLead: document.querySelector("#year-lead"),
  offers: document.querySelector("#offers"),
  months: document.querySelector("#months"),
  status: document.querySelector("#status"),
};

function countDays(n) {
  if (n === 1) return "1 den";
  if (n >= 2 && n <= 4) return `${n} dny`;
  return `${n} dní`;
}

function exchange(offer) {
  return `${countDays(offer.cost)} dovolené, ${countDays(offer.streak)} v kuse`;
}

function wdOfChristmas(year) {
  return parts(dayNumber(year, 12, 24)).wd;
}

function bridgeKey(row) {
  const days = row.tied.flatMap((offer) => offer.days.map((d) => {
    const p = parts(d);
    return `${p.m}.${p.d}`;
  }));
  return [...new Set(days)].sort().join(" ");
}

function leapYear(year) {
  return parts(dayNumber(year, 2, 29)).m === 2;
}

function czechDate(token) {
  const [month, day] = token.split(".").map(Number);
  return `${day}. ${CZECH.MONTHS[month - 1]}`;
}

function svatku(n) {
  if (n === 1) return "1 svátek";
  if (n >= 2 && n <= 4) return `${n} svátky`;
  return `${n} svátků`;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null) continue;
    if (key === "class") node.className = value;
    else node.setAttribute(key, String(value));
  }
  for (const child of children) node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function syncRange(input) {
  const min = Number(input.min);
  const max = Number(input.max);
  const value = Number(input.value);
  const pct = ((value - min) / (max - min)) * 100;
  input.style.setProperty("--control-value", `${pct}%`);
  input.setAttribute("aria-valuetext", `rok ${value}`);
  els.rokValue.textContent = String(value);
}

function explainJuly(analysis) {
  const from = analysis.best.streakFrom;
  const to = analysis.best.streakTo;
  let inJuly = false;
  for (let day = from; day <= to; day += 1) {
    if (parts(day).m === 7) inJuly = true;
    if (parts(day).m === 12) return "";
  }
  if (!inJuly) return "";
  const holidays = [];
  for (let day = from; day <= to; day += 1) {
    const info = analysis.holidays.get(day);
    if (!info || info.substitute) continue;
    const p = parts(day);
    const line = `${CZECH.WEEKDAYS[p.wd]} ${p.d}. ${CZECH.MONTHS[p.m - 1]} je ${info.name}`;
    holidays.push(line.charAt(0).toUpperCase() + line.slice(1));
  }
  const leave = analysis.best.cost === 1
    ? formatDay(analysis.best.from)
    : formatSpan(analysis.best.from, analysis.best.to);
  return `Čísla v pásu jsou dny v červenci. Dovolená připadá na ${leave}. ${holidays.join(". ")}. Řádek se jmenuje podle Štědrého dne, protože pátý a šestý červenec jsou pevné svátky a mezi nimi a 24. prosincem není přestupný den. Den v týdnu u Štědrého dne proto určí i tenhle červenec.`;
}

function clusters(offers) {
  const items = offers.map((offer) => ({ offer, from: offer.streakFrom, to: offer.streakTo }));
  items.sort((a, b) => a.from - b.from);
  const groups = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (!last || item.from > last.to) groups.push({ from: item.from, to: item.to, offers: [item.offer] });
    else {
      last.to = Math.max(last.to, item.to);
      last.offers.push(item.offer);
    }
  }
  return groups;
}

function cellFor(day, analysis) {
  const info = analysis.holidays.get(day);
  const p = parts(day);
  const vacation = analysis.tied.some((offer) => offer.days.includes(day));
  let kind = "work";
  let tag = "";
  if (vacation) {
    kind = "vacation";
    tag = "dovolená";
  } else if (info?.substitute) {
    kind = "substitute";
    tag = "náhrada";
  } else if (info) {
    kind = "holiday";
    tag = "svátek";
  } else if (p.wd === 0 || p.wd === 6) {
    kind = "weekend";
    tag = "víkend";
  }
  const shortTag = { dovolená: "dov", svátek: "sv", víkend: "vík", náhrada: "náhr" };
  const label = `${WEEK_SHORT[p.wd]} ${p.d}. ${CZECH.MONTHS[p.m - 1]}, ${tag || "pracovní den"}${info ? `, ${info.name}` : ""}`;
  const node = el("div", { class: `chip ${kind}`, title: label }, [
    el("span", { class: "chip-wd" }, [WEEK_SHORT[p.wd]]),
    el("span", { class: "chip-num" }, [`${p.d}. ${p.m}.`]),
    el("span", { class: "chip-tag" }, [shortTag[tag] ?? ""]),
  ]);
  node.setAttribute("aria-label", label);
  return node;
}

function renderBoard() {
  clear(els.board);
  const tuesday = lawRows.filter((row) => wdOfChristmas(row.year) === 2);
  const next = tuesday.find((row) => row.year >= 2026);
  const previous = [...tuesday].reverse().find((row) => row.year < 2026);
  els.lead.append(
    el("p", {}, [
      "Šest dní v kuse za jeden den dovolené vychází, právě když je Štědrý den v úterý. Mezi lety 2016 a 2100 je takových roků ",
      String(tuesday.length),
      ". Naposledy ",
      String(previous.year),
      ", příště ",
      String(next.year),
      ". Bez dovolené se ve stejném období nedá získat víc než pět dní v kuse, a pět jen když Štědrý den padne na pondělí nebo na středu.",
    ]),
    el("p", {}, [
      "Poměr je délka souvislého volna dělená počtem vybraných dnů. Den dovolené se do délky počítá, protože se v něm nepracuje. Není to den volna navíc zdarma. Stejné pořadí poměrů drží každý rok 2016 až 2300. Velikonoce ho v tom rozsahu nepřebily.",
    ]),
  );

  for (const wd of ORDER) {
    const members = lawRows.filter((row) => wdOfChristmas(row.year) === wd);
    const groups = new Map();
    for (const row of members) {
      const key = bridgeKey(row);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    const ranked = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
    const main = ranked[0][1][0];
    const article = el("article", { class: "pattern" });
    article.append(
      el("h3", {}, [`Štědrý den ${WEEK_WHERE[wd]}`]),
      el("p", { class: "exchange" }, [exchange(main.best)]),
    );
    if (main.tied.length > 1 && main.tied.every((offer) => offer.cost === 1)) {
      const together = main.boughtLongest.length > main.best.streak;
      const text = together
        ? `Stačí kterýkoli jeden z označených dnů. Oba naráz dají ${countDays(main.boughtLongest.length)}: ${formatSpan(main.boughtLongest.from, main.boughtLongest.to)}. Poměr je horší.`
        : "Označené dny mají stejný poměr. Jsou od sebe daleko, jeden druhý neprodlužuje.";
      article.append(el("p", { class: "note" }, [text]));
    }
    const groupNodes = el("div", { class: "strips" });
    for (const group of clusters(main.tied)) {
      const span = formatSpan(group.from, group.to);
      const strip = el("div", { class: "strip", role: "img", "aria-label": span });
      for (let day = group.from; day <= group.to; day += 1) strip.append(cellFor(day, main));
      groupNodes.append(el("p", { class: "note" }, [span.charAt(0).toUpperCase() + span.slice(1)]), strip);
    }
    article.append(groupNodes);
    const july = explainJuly(main);
    if (july) article.append(el("p", { class: "note" }, [july]));
    for (const [, extraRows] of ranked.slice(1)) {
      const sample = extraRows[0];
      const leap = extraRows.filter((row) => leapYear(row.year)).length > extraRows.length / 2;
      const mainTokens = new Set(bridgeKey(main).split(" "));
      const extraTokens = new Set(bridgeKey(sample).split(" "));
      const added = [...extraTokens].filter((token) => !mainTokens.has(token)).map(czechDate);
      const missing = [...mainTokens].filter((token) => !extraTokens.has(token)).map(czechDate);
      let sentence = `Část roků, například ${sample.year}, má jiný den se stejným poměrem.`;
      if (leap && missing.length && !added.length) sentence = `V přestupném roce, například ${sample.year}, ${missing.join(" a ")} vypadne. Poměr zůstane.`;
      else if (leap && added.length) sentence = `V přestupném roce, například ${sample.year}, je stejně dobrý i ${added.join(" a ")}.`;
      else if (!leap && added.length) sentence = `Mimo přestupný rok, například ${sample.year}, je stejně dobrý i ${added.join(" a ")}.`;
      article.append(el("p", { class: "note" }, [sentence]));
    }
    const years = members.map((row) => row.year);
    const jump = el("p", { class: "years" }, ["Roky: "]);
    years.forEach((year, index) => {
      if (index) jump.append(document.createTextNode(" "));
      const button = el("button", { type: "button", class: "year-jump" }, [String(year)]);
      button.addEventListener("click", () => setYear(year));
      jump.append(button);
    });
    article.append(jump);
    els.board.append(article);
  }
}

function renderYear() {
  const year = Number(els.rok.value);
  const mode = els.rezim.value;
  const analysis = analyzeYear(year, mode);
  const workDays = analysis.daysInYear - analysis.restDays;
  clear(els.yearLead);
  clear(els.offers);
  clear(els.months);

  const weekendText = analysis.weekendHolidays === 0
    ? "žádný svátek nepadne na víkend"
    : analysis.weekendHolidays === 1
      ? "1 svátek padne na víkend a propadne"
      : analysis.weekendHolidays < 5
        ? `${svatku(analysis.weekendHolidays)} padnou na víkend a propadnou`
        : `${svatku(analysis.weekendHolidays)} padne na víkend a propadne`;
  const bits = [
    `${year} má ${svatku(analysis.weekdayHolidays)} ve všední den`,
    weekendText,
    `${workDays} pracovních dnů při týdnu od pondělí do pátku`,
  ];
  if (analysis.substitutes) bits.push(`${analysis.substitutes} ${analysis.substitutes === 1 ? "náhradní den" : "náhradní dny"} za víkendový svátek`);
  els.yearLead.append(el("p", {}, [bits.join(", ") + "."]));

  if (mode === "zakon" && year < LAW_FROM) {
    els.yearLead.append(el("p", { class: "note" }, ["Velký pátek ještě není svátek. Tabulka nahoře popisuje až roky od 2016."]));
  }
  if (mode !== "zakon") {
    els.yearLead.append(el("p", { class: "note" }, ["Tabulka nahoře platí pro zákon, jak je napsaný. Tady je vybraný model."]));
  }

  if (!analysis.best) {
    els.yearLead.append(el("p", {}, ["V tomhle roce model nenašel most z jednoho nebo dvou pracovních dnů."]));
  } else {
    const same = analysis.tied.length > 1
      ? ` Stejný poměr mají ${analysis.tied.length} nabídky.`
      : "";
    els.yearLead.append(el("p", {}, [
      `Nejlepší výměna: ${exchange(analysis.best)}, ${formatSpan(analysis.best.streakFrom, analysis.best.streakTo)}.${same}`,
    ]));
    if (analysis.boughtLongest && analysis.boughtLongest.length > analysis.best.streak) {
      els.yearLead.append(el("p", {}, [
        `Když se vyberou všechny jednodenní mosty (${countDays(analysis.boughtCost)}), nejdelší souvislé volno má ${countDays(analysis.boughtLongest.length)}: ${formatSpan(analysis.boughtLongest.from, analysis.boughtLongest.to)}. Poměr je horší než u jediné nejlepší nabídky.`,
      ]));
    }
    els.yearLead.append(el("p", {}, [
      `Bez dovolené je nejdelší volno ${countDays(analysis.naturalLongest.length)}: ${formatSpan(analysis.naturalLongest.from, analysis.naturalLongest.to)}.`,
    ]));
  }

  const table = el("table", {}, [
    el("caption", {}, ["Mosty, jeden nebo dva pracovní dny mezi dny klidu"]),
  ]);
  const head = el("tr", {}, [
    el("th", { scope: "col" }, ["Dovolená"]),
    el("th", { scope: "col" }, ["Cena"]),
    el("th", { scope: "col" }, ["Volno v kuse"]),
  ]);
  table.append(el("thead", {}, [head]));
  const body = el("tbody");
  for (const offer of analysis.offers) {
    const best = analysis.tied.includes(offer);
    body.append(el("tr", { class: best ? "is-best" : "" }, [
      el("td", {}, [formatSpan(offer.from, offer.to)]),
      el("td", {}, [countDays(offer.cost)]),
      el("td", {}, [`${countDays(offer.streak)}, ${formatSpan(offer.streakFrom, offer.streakTo)}`]),
    ]));
  }
  if (!analysis.offers.length) {
    body.append(el("tr", {}, [el("td", { colspan: "3" }, ["Žádný most."])]));
  }
  table.append(body);
  els.offers.append(table);

  const days = calendarDays(year, analysis);
  const byMonth = new Map();
  for (const day of days) {
    if (!byMonth.has(day.m)) byMonth.set(day.m, []);
    byMonth.get(day.m).push(day);
  }
  const today = parts(Math.floor(Date.now() / 86400000));
  for (const [month, monthDays] of byMonth) {
    const caption = el("caption", {}, [monthName(month)]);
    const monthTable = el("table", { class: "month" }, [caption]);
    monthTable.append(el("thead", {}, [
      el("tr", {}, WEEK_SHORT.slice(1).concat(WEEK_SHORT[0]).map((name) => el("th", { scope: "col" }, [name]))),
    ]));
    const bodyRow = el("tbody");
    let row = el("tr");
    const lead = (monthDays[0].wd + 6) % 7;
    for (let i = 0; i < lead; i += 1) row.append(el("td", { class: "empty" }, [""]));
    let column = lead;
    for (const day of monthDays) {
      if (column === 7) {
        bodyRow.append(row);
        row = el("tr");
        column = 0;
      }
      const isToday = day.y === today.y && day.m === today.m && day.d === today.d;
      const tag = tagOf(day);
      const td = el("td", { class: `day ${day.kind}${day.best ? " best" : ""}${isToday ? " today" : ""}`, title: dayTitle(day) }, [
        el("span", { class: "num" }, [String(day.d)]),
        el("span", { class: "tag" }, [tag]),
      ]);
      row.append(td);
      column += 1;
    }
    while (column > 0 && column < 7) {
      row.append(el("td", { class: "empty" }, [""]));
      column += 1;
    }
    bodyRow.append(row);
    monthTable.append(bodyRow);
    els.months.append(monthTable);
  }

  const bestText = analysis.best
    ? `Nejlepší výměna je ${exchange(analysis.best)}.`
    : "Žádný most.";
  els.status.textContent = `Rok ${year}. ${workDays} pracovních dnů. ${bestText}`;
}

function monthName(month) {
  const names = ["Leden", "Únor", "Březen", "Duben", "Květen", "Červen", "Červenec", "Srpen", "Září", "Říjen", "Listopad", "Prosinec"];
  return names[month - 1];
}

function tagOf(day) {
  if (day.best) return "dov";
  if (day.kind === "holiday") return "sv";
  if (day.kind === "substitute") return "náhr";
  if (day.kind === "bridge") return "most";
  if (day.kind === "weekend") return "";
  return "";
}

function dayTitle(day) {
  const bits = [`${day.d}. ${CZECH.MONTHS[day.m - 1]}`, WEEK_SHORT[day.wd]];
  if (day.name) bits.push(day.name);
  else if (day.kind === "weekend") bits.push("víkend");
  else if (day.kind === "bridge") bits.push("most, není to nejlepší výměna");
  else bits.push("pracovní den");
  if (day.best) bits.push("nejlepší výměna");
  return bits.join(", ");
}

function setYear(year) {
  const next = Math.min(TO, Math.max(FROM, year));
  els.rok.value = String(next);
  syncRange(els.rok);
  if (location.hash !== `#${next}`) location.hash = String(next);
  renderYear();
}

function init() {
  const fromHash = Number(location.hash.slice(1));
  const start = fromHash >= FROM && fromHash <= TO ? fromHash : 2026;
  els.rok.min = String(FROM);
  els.rok.max = String(TO);
  els.rok.value = String(start);
  syncRange(els.rok);
  renderBoard();
  renderYear();
  els.rok.addEventListener("input", () => {
    syncRange(els.rok);
    renderYear();
  });
  els.rok.addEventListener("change", () => {
    const next = `#${els.rok.value}`;
    if (location.hash !== next) location.hash = els.rok.value;
  });
  els.prev.addEventListener("click", () => setYear(Number(els.rok.value) - 1));
  els.next.addEventListener("click", () => setYear(Number(els.rok.value) + 1));
  els.rezim.addEventListener("change", renderYear);
}

init();
})();
