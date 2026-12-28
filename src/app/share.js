// Draws a day or a month as an image and hands it to the phone's share menu.
const PAPER = "#f5f0e3", LEAF = "#fbf8ef", INK = "#1f1b16", INK2 = "#574e42", RED = "#b3221a", DEEP = "#8d1812", SOFT = "#f3d9cf", RULE = "#d6ccb5", BIND = "#2b2520", GOLD = "#c99a2e", CREAM = "#fbe9d0";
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
    return c.measureText(str).width;
  };
  const box = (x, y, w, h, color, radius = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    c.fill();
  };
  // Red wall with a soft light from the top.
  const light = c.createRadialGradient(W / 2, 0, 80, W / 2, 0, height);
  light.addColorStop(0, "#c62f23");
  light.addColorStop(1, DEEP);
  box(0, 0, W, height, light);
  return { canvas, c, text, box };
}

/** A paper page with a shadow and the dark binding of a wall calendar. */
function sheet({ c, box }, y, height) {
  c.save();
  c.shadowColor = "rgba(40, 8, 4, .45)";
  c.shadowBlur = 50;
  c.shadowOffsetY = 22;
  box(56, y, W - 112, height, LEAF, 26);
  c.restore();
  box(56, y, W - 112, 74, BIND, [26, 26, 0, 0]);
  for (const x of [320, 760]) {
    box(x - 17, y + 20, 34, 34, PAPER, 17);
    box(x - 7, y - 34, 14, 74, GOLD, 7);
  }
}

/** The gold double line of a kasavu border. */
function kasavu({ box }, y) {
  box(56, y, W - 112, 22, GOLD);
  box(56, y + 32, W - 112, 7, GOLD);
}

function brand({ c, text, box }, y, name, icon) {
  if (icon) {
    box(60, y - 58, 88, 88, LEAF, 20);
    c.drawImage(icon, 64, y - 54, 80, 80);
  }
  const x = icon ? 172 : 60;
  text(name, x, y - 14, 40, { color: LEAF, weight: 700, family: SERIF, align: "left" });
  text(SITE, x, y + 28, 28, { color: CREAM, align: "left" });
}

/** A rounded label centred on x. */
function pill(g, label, x, y, size, fill, color, max = 820) {
  const width = Math.min(g.text(label, x, -100, size, { weight: 700, max }), max) + 70;
  g.box(x - width / 2, y - size - 6, width, size + 34, fill, 60);
  g.text(label, x, y + 4, size, { weight: 700, color, max });
}

function dayImage(P, iso, { lang, cal, words, icon }) {
  const H = 1350, g = pen(H), d = P.day(iso);
  const off = P.officeClosed(iso), hijri = cal === "hijri";
  sheet(g, 70, 1130);
  g.text((lang === "ml" ? P.weekMl : P.weekEn)[P.wd(iso)], W / 2, 228, 54, { weight: 700, family: SERIF });
  g.text(String(P.dom(iso)), W / 2, 545, 390, { weight: 800, color: off ? RED : INK, narrow: true });
  g.text(`${(lang === "ml" ? P.monthMl : P.monthEn)[P.mon(iso)]} ${P.year(iso)}`, W / 2, 628, 56, { weight: 700 });
  if (off) pill(g, P.closedReason(iso, lang), W / 2, 708, 42, RED, LEAF);
  const tear = off ? 762 : 690;
  g.c.strokeStyle = RULE;
  g.c.lineWidth = 4;
  g.c.setLineDash([18, 14]);
  g.c.beginPath();
  g.c.moveTo(80, tear);
  g.c.lineTo(W - 80, tear);
  g.c.stroke();
  g.c.setLineDash([]);
  const x = P.alt(iso, cal, lang), mid = off ? 0 : -36;
  g.text(`${x.month} ${x.day}`, W / 2, 880 + mid, 94, { weight: 700, family: SERIF, max: 860 });
  g.text(`${P.calendars[cal][lang]} ${x.year}`, W / 2, 940 + mid, 36, { color: INK2 });
  const facts = hijri
    ? Object.entries(d.prayer).map(([k, v]) => [lang === "ml" ? P.prayerMl[k] : k, v.replace(/ [AP]M/, "")])
    : [[words.star, P.star(d.star, lang)], [words.rise, P.time(d.sunrise, lang)], [words.set, P.time(d.sunset, lang)]];
  const width = (W - 180 - (facts.length - 1) * 14) / facts.length;
  facts.forEach(([label, value], i) => {
    const left = 90 + i * (width + 14), cx = left + width / 2;
    g.box(left, 988, width, 128, PAPER, 18);
    g.text(label, cx, 1036, 30, { color: INK2, max: width - 16 });
    g.text(value, cx, 1092, hijri ? 48 : 42, { weight: 800, max: width - 16, narrow: hijri });
  });
  if (hijri) g.text(P.townName === "here" ? words.prayer : `${words.prayer} · ${P.town(lang)}`, W / 2, 1144, 26, { color: INK2 });
  kasavu(g, 1154);
  brand(g, 1282, words.app, icon);
  return g.canvas;
}

function monthImage(P, [y, m], { lang, cal, words, icon }) {
  const cells = P.weeks(y, m), days = cells.filter(Boolean), rows = cells.length / 7;
  const notes = days.filter((d) => P.hol(d) || P.secondSat(d));
  const top = 470, row = 138, listTop = top + rows * row + 52, line = 58;
  const end = listTop + notes.length * line + 20;
  const H = end + 180;
  const g = pen(H), col = (W - 160) / 7, left = 80;
  sheet(g, 60, end - 14);
  g.text(`${(lang === "ml" ? P.monthMl : P.monthEn)[m]} ${y}`, W / 2, 252, 104, { weight: 800, narrow: true, max: 900, color: RED });
  const a = P.alt(days[0], cal, lang), b = P.alt(days.at(-1), cal, lang);
  g.text(`${a.month === b.month ? a.month : `${a.month} – ${b.month}`} ${b.year}`, W / 2, 318, 38, { color: INK2, family: SERIF, max: 900 });
  g.box(left, 356, W - 160, 58, INK, 14);
  for (let i = 0; i < 7; i++) g.text(P.wShort(i, lang), left + col * (i + 0.5), 397, 32, { weight: 700, color: i ? LEAF : "#ff9d8a" });
  cells.forEach((iso, i) => {
    if (!iso) return;
    const x = left + col * (i % 7), yy = top + Math.floor(i / 7) * row, cx = x + col / 2;
    const off = P.officeClosed(iso), holiday = P.hol(iso), alt = P.alt(iso, cal, lang);
    if (holiday) g.box(x + 3, yy - 46, col - 6, row - 8, RED, 16);
    else if (off) g.box(x + 3, yy - 46, col - 6, row - 8, SOFT, 16);
    g.text(String(P.dom(iso)), cx, yy + 12, 62, { weight: 800, color: holiday ? LEAF : off ? RED : INK, narrow: true });
    const small = holiday ? CREAM : INK2;
    g.text(alt.day === 1 ? alt.month : String(alt.day), cx, yy + 46, 25, { color: small, max: col - 12 });
    if (cal !== "hijri") g.text(P.star(P.day(iso).star, lang), cx, yy + 76, 23, { color: small, max: col - 12, narrow: true });
  });
  if (notes.length) g.box(left, listTop - 46, W - 160, 3, RULE);
  notes.forEach((iso, i) => {
    const yy = listTop + 8 + i * line, holiday = P.hol(iso);
    g.box(left, yy - 36, 62, 48, holiday ? RED : SOFT, 10);
    g.text(String(P.dom(iso)), left + 31, yy, 34, { weight: 800, color: holiday ? LEAF : RED, narrow: true });
    g.text(P.closedReason(iso, lang), left + 84, yy, 36, { align: "left", max: 820, weight: holiday ? 700 : 500, color: holiday ? INK : INK2 });
  });
  kasavu(g, end - 10);
  brand(g, H - 62, words.app, icon);
  return g.canvas;
}

/** A titled list: the holiday page or a search answer. */
function listImage({ title, subtitle, rows }, { words, icon }) {
  const line = 92, top = subtitle ? 330 : 280;
  const end = top + rows.length * line + 10;
  const H = Math.max(end + 180, 1350);
  const g = pen(H);
  sheet(g, 60, H - 194);
  g.text(title, W / 2, 232, 70, { weight: 800, color: RED, max: 900 });
  if (subtitle) g.text(subtitle, W / 2, 292, 34, { color: INK2, max: 900 });
  rows.forEach((r, i) => {
    const y = top + i * line;
    if (r.day) {
      g.box(90, y, 104, 76, r.strong ? RED : SOFT, 14);
      g.text(r.day, 142, y + 42, 40, { weight: 800, color: r.strong ? LEAF : RED, narrow: true });
      g.text(r.month, 142, y + 68, 22, { color: r.strong ? CREAM : INK2, max: 96 });
    }
    const x = r.day ? 216 : 90;
    g.text(r.text, x, y + 36, 36, { weight: 700, align: "left", max: W - 90 - x });
    if (r.sub) g.text(r.sub, x, y + 70, 26, { color: INK2, align: "left", max: W - 90 - x });
  });
  kasavu(g, H - 190);
  brand(g, H - 62, words.app, icon);
  return g.canvas;
}

export const caption = (words) => `${words.sharedBy}: https://${SITE}/`;

/** view: { type: "day", iso } | { type: "month", ym } | { type: "list", title, subtitle, rows }. Returns true when a caption still needs pasting. */
export async function shareImage(P, view, options) {
  const text = caption(options.words);
  // WhatsApp on Apple devices can drop the picture when text comes with it: send the picture alone and keep the caption on the clipboard.
  const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  if (apple) navigator.clipboard?.writeText(text).catch(() => {});
  const icon = new Image();
  icon.src = document.querySelector('link[rel="icon"]').getAttribute("href");
  await Promise.all([document.fonts.load(`700 40px ${SANS}`, "കA1"), document.fonts.load(`700 40px ${SERIF}`, "കA1"), icon.decode().catch(() => {})]);
  const all = { ...options, icon: icon.naturalWidth ? icon : null };
  const canvas = view.type === "day" ? dayImage(P, view.iso, all) : view.type === "month" ? monthImage(P, view.ym, all) : listImage(view, all);
  const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
  const file = new File([blob], `kerala-calendar-${view.type}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share(apple ? { files: [file] } : { files: [file], text });
      return apple;
    } catch (e) {
      if (e.name === "AbortError") return false; // closed the share menu
    }
  }
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return false;
}
