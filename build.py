"""Build the 2027 calendars from the Gazette transcription."""
import calendar
import csv
import json
from datetime import date, timedelta
from pathlib import Path

OUT = Path("2027")
SOURCE = "Kerala Gazette Extraordinary No. 2800, 18 October 2026 · G.O. (P) No. 22/2026/GAD, 1 October 2026"
URL = "https://compose.kerala.gov.in/GazetteDownload?gazetteNO=2800&gazetteYear=2026&req=3"
KINDS = dict(P="Public holiday", W="Weekend occasion", R="Restricted holiday",
             D="New Delhi only", C="Regular closure")
FEEDS = {
    "holidays": ("Holidays", "PW", 28),
    "office": ("Office closures", "PWC", 85),
    "restricted": ("Restricted holidays", "R", 3),
    "delhi": ("New Delhi offices", "D", 1),
    "complete": ("Complete Gazette", "PWRDC", 89),
}


def records():
    with open("data/2027.csv", encoding="utf8") as f:
        rows = list(csv.DictReader(f))
    by_date = {r["date"]: r for r in rows}
    assert len(rows) == len(by_date) == 32
    for i in range(365):
        day = date(2027, 1, 1) + timedelta(days=i)
        closure = "Sunday" if day.weekday() == 6 else (
            "Second Saturday" if day.weekday() == 5 and 8 <= day.day <= 14 else "")
        r = by_date.get(str(day))
        if not r and not closure:
            continue
        if r:
            assert r["day"] == day.strftime("%a")
            assert bool(closure) == r["id"].startswith("W")
        else:
            r = dict(id=f"C{day:%m%d}", name=closure, date=str(day))
        kind = r["id"][0]
        title = r["name"]
        if kind in "RD":
            title += " · " + ("Restricted" if kind == "R" else "New Delhi only")
        if r.get("moon"):
            title += " (moon-dependent)"
        if kind == "C":
            title += " · Kerala offices closed"
        notes = []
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
        notes.append(f"\n{SOURCE} · {ref}")
        yield dict(id=r["id"], date=str(day), weekday=day.strftime("%A"), name=r["name"],
                   title=title, category=KINDS[kind], regular_closure=closure or None,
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


def export(key, label, events):
    name = f"Kerala · {label} 2027"
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//arsxd//Kerala Holidays 2027//EN",
             "CALSCALE:GREGORIAN", "NAME:" + name, "X-WR-CALNAME:" + name,
             "X-WR-CALDESC:" + escape(SOURCE), "X-WR-TIMEZONE:Asia/Kolkata"]
    with (OUT / f"{key}.csv").open("w", encoding="utf8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["Subject", "Start Date", "End Date", "All Day Event", "Description", "Location"])
        for r in events:
            d = date.fromisoformat(r["date"])
            location = "New Delhi, India" if r["id"][0] == "D" else "Kerala, India"
            writer.writerow([r["title"], d.strftime("%m/%d/%Y"), d.strftime("%m/%d/%Y"),
                             "True", r["description"] + "\n" + URL, location])
            lines.extend(["BEGIN:VEVENT", f"UID:2027-{r['id']}@arsxd.github.io",
                          "DTSTAMP:20261228T074711Z", "SEQUENCE:0",
                          f"DTSTART;VALUE=DATE:{d:%Y%m%d}",
                          f"DTEND;VALUE=DATE:{d + timedelta(days=1):%Y%m%d}",
                          "SUMMARY:" + escape(r["title"]), "DESCRIPTION:" + escape(r["description"]),
                          "LOCATION:" + escape(location), "URL:" + URL,
                          "CATEGORIES:Kerala," + r["category"], "TRANSP:TRANSPARENT",
                          "STATUS:" + ("TENTATIVE" if r["moon_dependent"] else "CONFIRMED"),
                          "END:VEVENT"])
    lines.append("END:VCALENDAR")
    (OUT / f"{key}.ics").write_bytes(b"".join(part + b"\r\n" for line in lines for part in fold(line)))


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    rows = list(records())
    for key, (label, kinds, count) in FEEDS.items():
        selected = [r for r in rows if r["id"][0] in kinds]
        assert len(selected) == count
        export(key, label, selected)
    data = dict(source=SOURCE, qr_url=URL, era_date_format="day-month-year", events=rows)
    (OUT / "calendar.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
