"""Build the 2027 calendars from the Gazette transcription."""
import calendar
import csv
import json
from datetime import date, timedelta
from pathlib import Path

REPOSITORY = "https://github.com/arsxd/kerala-holidays"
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


def fixed_records(year):
    for original in records(2027):
        name = original["name"]
        if name not in FIXED:
            continue
        day = date.fromisoformat(f"{year}-{FIXED[name]}")
        assert original["date"][5:] == FIXED[name]
        notes = [original["malayalam_name"], f"{day:%A, %d %B %Y}",
                 YEARS[str(year)]["source"], f"\nShare this calendar\n{REPOSITORY}"]
        yield dict(original, id=f"F{day:%m%d}", date=str(day), weekday=day.strftime("%A"),
                   category="Fixed-date observance", regular_closure=None,
                   malayalam=None, saka=None, reference=None, description="\n".join(notes))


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
        notes = [ml] if ml else []
        if short:
            notes.append(f"{alias} · {r['name']}" if alias else r["name"])
            if translation and translation["title_suffix"] not in ml:
                notes.append(translation["title_suffix"])
        if r.get("moon"):
            notes.append("Date subject to change depending on the appearance of the Moon.")
        if kind in "RD":
            notes.append(KINDS[kind] + " · " + r["eligibility"])
        elif closure:
            notes.append(f"Kerala government offices closed · {closure}.")
            if kind == "W":
                notes.append("Already a closed day under the regular schedule.")
        else:
            notes.append("Public holiday for Kerala government offices.")
        notes.append(f"{day:%A, %d %B %Y}")
        if r.get("malayalam"):
            notes.append(f"Malayalam {r['malayalam']}  ·  Saka {r['saka']}\n(day–month–year)")
        ref = "p. 2" if kind in "PC" else "p. 3"
        if kind in "PWR":
            ref += f", {KINDS[kind].lower()} #{int(r['id'][1:])}"
        notes.append(f"\n{meta['source']} · {ref}")
        notes.append(f"\nShare this calendar or view the Gazette\n{REPOSITORY}")
        yield dict(id=r["id"], date=str(day), weekday=day.strftime("%A"), name=r["name"],
                   **({"short_name": short, "local_name": translation["title_suffix"]} if short else {}),
                   **({"alias": alias} if alias else {}),
                   malayalam_name=ml, title=title, category=KINDS[kind], regular_closure=closure or None,
                   moon_dependent=bool(r.get("moon")), eligibility=r.get("eligibility") or None,
                   malayalam=r.get("malayalam") or None, saka=r.get("saka") or None,
                   reference=ref, description="\n".join(notes))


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
            location = "New Delhi, India" if r["id"][0] == "D" else "Kerala, India"
            writer.writerow([r["title"], d.strftime("%m/%d/%Y"), d.strftime("%m/%d/%Y"),
                             "True", r["description"], location])
            uid = r["id"]
            if d.year >= 2028 and r["name"] in FIXED:
                uid = "F" + FIXED[r["name"]].replace("-", "")
            lines.extend(["BEGIN:VEVENT", f"UID:{d.year}-{uid}@arsxd.github.io",
                          f"DTSTAMP:{meta['timestamp']}", f"SEQUENCE:{meta['sequence']}",
                          f"DTSTART;VALUE=DATE:{d:%Y%m%d}",
                          f"DTEND;VALUE=DATE:{d + timedelta(days=1):%Y%m%d}",
                          "COLOR:red", "SUMMARY:" + escape(r["title"]), "DESCRIPTION:" + escape(r["description"]),
                          "LOCATION:" + escape(location), "URL:" + REPOSITORY,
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


if __name__ == "__main__":
    all_rows = []
    for year, meta in sorted(YEARS.items()):
        rows = list(records(int(year)))
        publish(rows, int(year))
        data = dict(source=meta["source"], qr_url=meta.get("url"), era_date_format="day-month-year", events=rows)
        (Path(year) / "calendar.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
        all_rows.extend(rows)
    publish(all_rows)
