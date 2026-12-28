"""Build the 2027 calendars from the Gazette transcription."""
import calendar
import csv
import json
from datetime import date, timedelta
from pathlib import Path
from html import escape as html
from string import Template

SITE = "https://arsxd.github.io/kerala-calendar/"

REPOSITORY = "https://github.com/arsxd/kerala-calendar"
YEARS = json.loads(Path("data/years.json").read_text(encoding="utf8"))
OUT = Path("2027")  # Original print edition
SHORT_NAMES = {
    "Id-ul-Fitr (Ramzan)": "Eid-ul-Fitr",
    "Id-ul-Ad’ha (Bakrid)": "Bakrid",
    "Milad-i-Sherif (Birthday of Prophet Muhammed)": "Milad-i-Sherif",
}
KINDS = dict(P="Public holiday", W="Weekend occasion", R="Restricted holiday",
             D="New Delhi only", C="Regular closure")
FEEDS = {
    "holidays": ("Holidays", "PW", 28),
    "office": ("Office closures", "PWC", 85),
    "restricted": ("Restricted holidays", "R", 3),
    "delhi": ("New Delhi offices", "D", 1),
    "complete": ("Complete Gazette", "PWRDC", 89),
}


# Gregorian observances, independent of a year's office closure schedule.
FIXED = {
    "Mannam Jayanthi": "01-02",
    "Republic Day": "01-26",
    "Dr. B.R. Ambedkar Jayanthi": "04-14",
    "May Day": "05-01",
    "Independence Day": "08-15",
    "Ayyan Kali Jayanthi": "08-28",
    "Gandhi Jayanthi": "10-02",
    "Christmas": "12-25",
}


def event_description(notes):
    return "\n".join([*notes, "", REPOSITORY]) if notes else ""


def fixed_records(year):
    for original in records(2027):
        name = original["name"]
        if name not in FIXED:
            continue
        day = date.fromisoformat(f"{year}-{FIXED[name]}")
        assert original["date"][5:] == FIXED[name]
        notes = [original["malayalam_name"], "Office closure not yet verified."]
        yield dict(original, id=f"F{day:%m%d}", date=str(day), weekday=day.strftime("%A"),
                   category="Fixed-date observance", regular_closure=None,
                   malayalam=None, saka=None, reference=None, description=event_description(notes))


def records(year=2027):
    meta = YEARS[str(year)]
    if meta.get("fixed_only"):
        yield from fixed_records(year)
        return
    if set(meta["regular"]) != {"Sunday", "Second Saturday"}:
        raise ValueError("Review weekly rules before publishing this year")
    with open(f"data/{year}.csv", encoding="utf8") as f:
        rows = list(csv.DictReader(f))
    with open("data/malayalam.csv", encoding="utf8") as f:
        names = {entry["name"]: entry for entry in csv.DictReader(f)}
    by_date = {r["date"]: r for r in rows}
    assert rows and len(rows) == len(by_date) == len({r["id"] for r in rows})
    for r in rows:
        assert date.fromisoformat(r["date"]).year == year
        assert r["id"][0] in "PWRD" and r["moon"] in ("", "yes")
        assert r["name"] and (r["id"][0] in "PW" or r["eligibility"])
    for i in range(365 + calendar.isleap(year)):
        day = date(year, 1, 1) + timedelta(days=i)
        closure = "Sunday" if day.weekday() == 6 else (
            "Second Saturday" if day.weekday() == 5 and 8 <= day.day <= 14 else "")
        r = by_date.get(str(day))
        if not r and not closure:
            continue
        if r:
            assert r["day"] == calendar.day_abbr[day.weekday()]
            assert bool(closure) == r["id"].startswith("W")
        else:
            r = dict(id=f"C{day:%m%d}", name=closure, date=str(day))
        kind = r["id"][0]
        short = SHORT_NAMES.get(r["name"])
        alias = "Eid-ul-Adha" if short == "Bakrid" else None
        title = short or r["name"]
        translation = names.get(r["name"]) if kind != "C" else None
        ml = translation["malayalam_name"] if translation else None
        if translation and translation["title_suffix"]:
            title += f" ({translation['title_suffix']})"
        if kind in "RD":
            title += " · " + ("Restricted" if kind == "R" else "New Delhi only")
        if kind == "C":
            title += " · Kerala offices closed"
        notes = []
        if ml:
            notes.append(f"{alias} · {ml}" if alias else ml)
        if short and not alias and " (" in r["name"]:
            notes.append(r["name"].split(" (", 1)[1].rstrip(")"))
        if r.get("moon"):
            notes.append("Date may change with moon sighting.")
        if kind in "RD":
            notes.append(r["eligibility"])
        ref = "p. 2" if kind in "PC" else "p. 3"
        if kind in "PWR":
            ref += f", {KINDS[kind].lower()} #{int(r['id'][1:])}"
        yield dict(id=r["id"], date=str(day), weekday=day.strftime("%A"), name=r["name"],
                   **({"short_name": short, "local_name": translation["title_suffix"]} if short else {}),
                   **({"alias": alias} if alias else {}),
                   malayalam_name=ml, title=title, category=KINDS[kind], regular_closure=closure or None,
                   moon_dependent=bool(r.get("moon")), eligibility=r.get("eligibility") or None,
                   malayalam=r.get("malayalam") or None, saka=r.get("saka") or None,
                   reference=ref, description=event_description(notes))


def escape(s):
    return s.replace("\\", "\\\\").replace("\n", "\\n").replace(",", "\\,").replace(";", "\\;")


def fold(line):
    buf = bytearray()
    for char in line:
        data = char.encode()
        if len(buf) + len(data) > 75:
            yield bytes(buf)
            buf = bytearray(b" ")
        buf.extend(data)
    yield bytes(buf)


def export(key, label, events, year=None):
    out = Path(str(year)) if year else Path("feeds")
    out.mkdir(exist_ok=True)
    source = YEARS[str(year)]["source"] if year else "Kerala government holidays · All published years"
    if year and YEARS[str(year)].get("fixed_only"):
        label = "Fixed dates"
    if not year and key in ("holidays", "complete"):
        for y, meta in YEARS.items():
            if meta.get("fixed_only"):
                source += f" · {y} fixed dates only"
    if key == "bank":
        source = "Kerala bank holidays · Government Diary 2027, page 183"
    name = f"Kerala · {label}" + (f" {year}" if year else "")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//arsxd//Kerala Holidays//EN",
             "CALSCALE:GREGORIAN", "COLOR:red", "X-APPLE-CALENDAR-COLOR:#FF0000",
             "NAME:" + name, "X-WR-CALNAME:" + name,
             "X-WR-CALDESC:" + escape(source), "X-WR-TIMEZONE:Asia/Kolkata"]
    with (out / f"{key}.csv").open("w", encoding="utf8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["Subject", "Start Date", "End Date", "All Day Event", "Description", "Location"])
        for r in events:
            d = date.fromisoformat(r["date"])
            meta = YEARS[str(d.year)]
            location = "New Delhi, India" if r["id"][0] == "D" else ""
            writer.writerow([r["title"], d.strftime("%m/%d/%Y"), d.strftime("%m/%d/%Y"),
                             "True", r["description"], location])
            uid = r["id"]
            if d.year >= 2028 and r["name"] in FIXED:
                uid = "F" + FIXED[r["name"]].replace("-", "")
            lines.extend(["BEGIN:VEVENT", f"UID:{d.year}-{uid}@arsxd.github.io",
                          f"DTSTAMP:{meta['timestamp']}", f"SEQUENCE:{meta['sequence']}",
                          f"DTSTART;VALUE=DATE:{d:%Y%m%d}",
                          f"DTEND;VALUE=DATE:{d + timedelta(days=1):%Y%m%d}",
                          "COLOR:red", "SUMMARY:" + escape(r["title"]),
                          *(["DESCRIPTION:" + escape(r["description"])] if r["description"] else []),
                          *(["LOCATION:" + escape(location)] if location else []),
                          "URL:" + REPOSITORY,
                          "CATEGORIES:Kerala," + r["category"], "TRANSP:TRANSPARENT",
                          "STATUS:" + ("TENTATIVE" if r["moon_dependent"] else "CONFIRMED"),
                          "END:VEVENT"])
    lines.append("END:VCALENDAR")
    (out / f"{key}.ics").write_bytes(b"".join(part + b"\r\n" for line in lines for part in fold(line)))


def publish(events, year=None):
    for key, (label, kinds, count) in FEEDS.items():
        if key in ("holidays", "complete"):
            kinds += "F"
        elif year and YEARS[str(year)].get("fixed_only"):
            continue
        selected = [r for r in events if r["id"][0] in kinds]
        if year == 2027:
            assert len(selected) == count
        export(key, label, selected, year)


BANK_SOURCE = "https://gad.kerala.gov.in/sites/default/files/inline-files/diary27.pdf#page=183"


def publish_banks(rows):
    """Independent NI Act list (Kerala Government Diary 2027, page 183)."""
    dates = "0102 0126 0306 0310 0325 0326 0401 0414 0415 0501 0517 0824 0828 0915 0922 1002 1028 1225".split()
    by_day = {r["date"]: r for r in rows if r["id"][0] in "PW"}
    banks = []
    for i in range(365):
        d = date(2027, 1, 1) + timedelta(days=i)
        md = d.strftime("%m%d")
        weekly = {6: "Sunday", 5: {1: "Second Saturday", 3: "Fourth Saturday"}.get((d.day-1)//7)}.get(d.weekday())
        if not weekly and md not in dates:
            continue
        original = by_day.get(str(d), {})
        if md in dates and md != "0401":
            assert original["id"].startswith("P")
        name = original.get("name", "Annual closing of bank accounts" if md == "0401" else weekly)
        moon = md in ("0310", "0517")
        notes = ["Date may change with moon sighting."] if moon else []
        banks.append(dict(original, id="B"+md, date=str(d), weekday=d.strftime("%A"), name=name,
                          title=name+" · Kerala banks closed", category="Bank holiday", regular_closure=weekly,
                          moon_dependent=moon, description=event_description(notes)))
    assert len(banks) == 92
    (OUT / "bank.json").write_text(json.dumps(dict(source=BANK_SOURCE, events=banks), ensure_ascii=False, indent=2)+"\n")
    for year in (2027, None):
        export("bank", "Bank holidays", banks, year)


def year_page(year, meta, rows):
    """Publish the full Gazette list as HTML without requiring JavaScript."""
    def entry(row):
        day = date.fromisoformat(row["date"])
        notes = [f'<small lang="ml">{html(row["malayalam_name"])}</small>'] if row["malayalam_name"] else []
        if row["moon_dependent"]:
            notes.append("<small>Date subject to moon sighting.</small>")
        if row["eligibility"]:
            notes.append(f'<small>{html(row["eligibility"])}</small>')
        return (f'<li><time datetime="{day}">{day:%d-%m-%Y}<small>{row["weekday"]}</small></time>'
                f'<div>{html(row["name"])}{"".join(notes)}</div></li>')

    holidays = [r for r in rows if r["id"][0] in "PW"]
    groups = {}
    for row in holidays:
        month = calendar.month_name[date.fromisoformat(row["date"]).month]
        groups.setdefault(month, []).append(row)
    restricted = [r for r in rows if r["id"].startswith("R")]
    if restricted:
        groups["Restricted holidays"] = restricted
    links, sections = [], []
    for name, items in groups.items():
        anchor = name.split()[0].lower()
        links.append(f'<a href="#{anchor}">{name[:3] if name != "Restricted holidays" else "Restricted"}</a>')
        sections.append(f'<h2 id="{anchor}">{name}</h2><ul>' + "".join(map(entry, items)) + "</ul>")

    highlight = ""
    if year == "2027":
        highlight = ('<p><a href="#september">Onam 2027</a> · Thiruvonam falls on Sunday, 12 September. '
                     'Kerala government offices are closed for five consecutive days, 11–15 September.</p>'
                     '<a href="../output/pdf/kerala-2027.pdf">Print the one-page 2027 holiday planner</a>')
    page = Template(Path("src/year.html").read_text(encoding="utf8")).substitute(
        year=year, base=SITE, url=SITE + year + "/", repository=REPOSITORY,
        public=sum(r["id"].startswith("P") for r in holidays),
        weekend=sum(r["id"].startswith("W") for r in holidays),
        source=html(meta["source"]), gazette=html(meta.get("pdf_url") or meta["url"]),
        gazette_label="Gazette PDF" if meta.get("pdf_url") else "Gazette portal",
        links="".join(links), sections="\n    ".join(sections), highlight=highlight)
    (Path(year) / "index.html").write_text(page, encoding="utf8")


def sitemap():
    pages = Path("data/pages.json")  # written by src/pages.mjs
    urls = [SITE] + [SITE + y + "/" for y, meta in YEARS.items() if not meta.get("fixed_only")]
    urls += [SITE + p for p in (json.loads(pages.read_text()) if pages.exists() else [])]
    entries = "".join(f"  <url><loc>{url}</loc></url>\n" for url in urls)
    Path("sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + entries + "</urlset>\n", encoding="utf8")


if __name__ == "__main__":
    all_rows = []
    for year, meta in sorted(YEARS.items()):
        rows = list(records(int(year)))
        publish(rows, int(year))
        if year == "2027":
            publish_banks(rows)
        data = dict(source=meta["source"], qr_url=meta.get("url"), era_date_format="day-month-year", events=rows)
        (Path(year) / "calendar.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
        if not meta.get("fixed_only"):
            year_page(year, meta, rows)
        all_rows.extend(rows)
    sitemap()
    publish(all_rows)
    # Keep the original feed current for existing subscriptions.
    Path("kerala.ics").write_bytes(Path("feeds/holidays.ics").read_bytes())
