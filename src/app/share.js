// Draws a day or a month as an image and hands it to the phone's share menu.
const PAPER = "#f5f0e3", LEAF = "#fbf8ef", INK = "#1f1b16", INK2 = "#574e42", RED = "#b3221a", SOFT = "#f3d9cf", RULE = "#d6ccb5", BIND = "#2b2520";
const SANS = '"Anek Malayalam Variable", sans-serif', SERIF = '"Noto Serif Malayalam Variable", serif';
const SITE = "arsxd.github.io/kerala-calendar";
const W = 1080;

function pen(height) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const c = canvas.getContext("2d");
  const text = (str, x, y, size, { color = INK, weight = 500, family = SANS, align = "center", max, narrow } = {}) => {
    c.fillStyle = color;
    c.textAlign = align;
    if ("fontStretch" in c) c.fontStretch = narrow ? "condensed" : "normal";
    // Shrink long Malayalam names until they fit.
    let px = size;
    do c.font = `${weight} ${px}px ${family}`;
    while (max && c.measureText(str).width > max && --px > 14);
    c.fillText(str, x, y);
  };
  const box = (x, y, w, h, color, radius = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    c.fill();
  };
  return { canvas, c, text, box };
}

function footer({ text, box }, height, name) {
  box(0, height - 100, W, 100, INK);
  text(name, 60, height - 38, 36, { color: PAPER, weight: 700, family: SERIF, align: "left" });
  text(SITE, W - 60, height - 40, 28, { color: "#d9d0bd", align: "right" });
}

function dayImage(P, iso, { lang, cal, words }) {
  const H = 1350, g = pen(H), d = P.day(iso);
  const off = P.officeClosed(iso), hijri = cal === "hijri";
  g.box(0, 0, W, H, PAPER);
  g.box(60, 50, W - 120, 80, BIND, [20, 20, 4, 4]);
  for (const x of [340, 740]) g.box(x - 17, 73, 34, 34, PAPER, 17);
  g.box(60, 130, W - 120, 1090, LEAF);
  const red = off ? RED : INK;
  g.text((lang === "ml" ? P.weekMl : P.weekEn)[P.wd(iso)], W / 2, 215, 52, { weight: 700, family: SERIF });
  g.text(String(P.dom(iso)), W / 2, 540, 380, { weight: 800, color: red, narrow: true });
  g.text(`${(lang === "ml" ? P.monthMl : P.monthEn)[P.mon(iso)]} ${P.year(iso)}`, W / 2, 625, 54, { weight: 700 });
  if (off) g.text(P.closedReason(iso, lang), W / 2, 705, 46, { weight: 700, color: RED, max: 880 });
  g.c.strokeStyle = RULE;
  g.c.lineWidth = 4;
  g.c.setLineDash([18, 14]);
  g.c.beginPath();
  g.c.moveTo(60, 750);
  g.c.lineTo(W - 60, 750);
  g.c.stroke();
  g.c.setLineDash([]);
  const x = P.alt(iso, cal, lang);
  g.text(`${x.month} ${x.day}`, W / 2, 860, 88, { weight: 700, family: SERIF, max: 880 });
  g.text(`${P.calendars[cal][lang]} ${x.year}`, W / 2, 915, 36, { color: INK2 });
  if (hijri) {
    Object.entries(d.prayer).forEach(([k, v], i) => {
      const cx = 160 + i * 190;
      g.text(lang === "ml" ? P.prayerMl[k] : k, cx, 1030, 36, { color: INK2, max: 170 });
      g.text(v.replace(/ [AP]M/, ""), cx, 1095, 54, { weight: 800, narrow: true });
    });
    g.text(P.townName === "here" ? words.prayer : `${words.prayer} · ${P.town(lang)}`, W / 2, 1175, 32, { color: INK2 });
  } else {
    [[words.star, P.star(d.star, lang)], [words.rise, P.time(d.sunrise, lang)], [words.set, P.time(d.sunset, lang)]].forEach(([label, value], i) => {
      const cx = 240 + i * 300;
      g.text(label, cx, 1040, 34, { color: INK2, max: 280 });
      g.text(value, cx, 1100, 46, { weight: 700, max: 285 });
    });
  }
  footer(g, H, words.app);
  return g.canvas;
}

function monthImage(P, [y, m], { lang, cal, words }) {
  const cells = P.weeks(y, m), days = cells.filter(Boolean), rows = cells.length / 7;
  const notes = days.filter((d) => P.hol(d) || P.secondSat(d));
  const top = 330, row = 140, listTop = top + rows * row + 70;
  const H = listTop + notes.length * 58 + 140;
  const g = pen(H), col = (W - 80) / 7;
  g.box(0, 0, W, H, PAPER);
  g.text(`${(lang === "ml" ? P.monthMl : P.monthEn)[m]} ${y}`, W / 2, 120, 96, { weight: 800, narrow: true, max: 960 });
  const a = P.alt(days[0], cal, lang), b = P.alt(days.at(-1), cal, lang);
  g.text(`${a.month === b.month ? a.month : `${a.month} – ${b.month}`} ${b.year}`, W / 2, 185, 38, { color: INK2, family: SERIF, max: 960 });
  g.box(40, 222, W - 80, 4, INK);
  for (let i = 0; i < 7; i++) g.text(P.wShort(i, lang), 40 + col * (i + 0.5), 280, 34, { weight: 700, color: i ? INK2 : RED });
  g.box(40, 305, W - 80, 2, RULE);
  cells.forEach((iso, i) => {
    if (!iso) return;
    const x = 40 + col * (i % 7), yy = top + Math.floor(i / 7) * row, cx = x + col / 2;
    const off = P.officeClosed(iso), alt = P.alt(iso, cal, lang);
    if (P.hol(iso)) g.box(x + 3, yy - 18, col - 6, row - 6, SOFT, 12);
    g.text(String(P.dom(iso)), cx, yy + 40, 62, { weight: 700, color: off ? RED : INK, narrow: true });
    g.text(alt.day === 1 ? alt.month : String(alt.day), cx, yy + 74, 26, { color: INK2, max: col - 8 });
    if (cal !== "hijri") g.text(P.star(P.day(iso).star, lang), cx, yy + 104, 24, { color: INK2, max: col - 8, narrow: true });
    g.box(x, yy + row - 24, col, 2, RULE);
  });
  notes.forEach((iso, i) => {
    const yy = listTop + i * 58, color = P.hol(iso) ? RED : INK2;
    g.text(String(P.dom(iso)).padStart(2, "0"), 60, yy, 40, { weight: 800, color, align: "left", narrow: true });
    g.text(P.closedReason(iso, lang), 150, yy, 36, { color, align: "left", max: 870 });
  });
  footer(g, H, words.app);
  return g.canvas;
}

/** what: an ISO date, or [year, month] */
export async function shareImage(P, what, options) {
  await Promise.all([document.fonts.load(`700 40px ${SANS}`, "കA1"), document.fonts.load(`700 40px ${SERIF}`, "കA1")]);
  const day = typeof what === "string";
  const canvas = day ? dayImage(P, what, options) : monthImage(P, what, options);
  const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
  const name = `kerala-calendar-${day ? what : `${what[0]}-${String(what[1] + 1).padStart(2, "0")}`}.png`;
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `https://${SITE}/` });
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // closed the share menu
    }
  }
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
