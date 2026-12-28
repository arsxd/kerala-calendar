"""Run with uv run --with icalendar==7.3.3 verify.py."""
from datetime import date, timedelta
from html import escape
from xml.etree import ElementTree
import csv
import json
from pathlib import Path
from urllib.parse import unquote

from icalendar import Calendar

root = Path("2027")
events = json.loads((root / "calendar.json").read_text(encoding="utf8"))["events"]
by_day = {date.fromisoformat(e["date"]): e for e in events}
assert len(by_day) == len(events) == 89
assert sum(bool(e["malayalam"] and e["saka"]) for e in events) == 28
moon = {date(2027, m, d) for m, d in [(3, 10), (5, 17), (6, 15)]}
uids = {}
feeds = {}
for key, count in dict(holidays=28, office=85, restricted=3, delhi=1, complete=89).items():
    raw = (root / f"{key}.ics").read_bytes()
    assert raw.endswith(b"\r\n") and raw.count(b"\r\n") == raw.count(b"\n")
    assert all(len(line) <= 75 and line.decode() for line in raw.splitlines())
    cal = Calendar.from_ical(raw)
    assert str(cal["COLOR"]) == "red"
    assert str(cal["X-APPLE-CALENDAR-COLOR"]) == "#FF0000"
    items = cal.walk("VEVENT")
    with (root / f"{key}.csv").open(encoding="utf8", newline="") as f:
        rows = list(csv.DictReader(f))
    assert len(items) == len(rows) == count and not cal.walk("VALARM")
    days = feeds[key] = set()
    for item, row in zip(items, rows):
        day = item.decoded("DTSTART")
        assert type(day) is date and day.year == 2027 and day not in days
        days.add(day)
        assert not item.errors and item.decoded("DTEND") == day + timedelta(days=1)
        assert str(item["COLOR"]) == "red"
        assert item["TRANSP"] == "TRANSPARENT"
        assert item["STATUS"] == ("TENTATIVE" if day in moon else "CONFIRMED")
        assert uids.setdefault(day, str(item["UID"])) == str(item["UID"])
        assert str(item["SUMMARY"]) == row["Subject"] == by_day[day]["title"]
        repo = "https://github.com/arsxd/kerala-calendar"
        assert str(item["URL"]) == repo
        assert str(item.get("DESCRIPTION", "")) == row["Description"] == by_day[day]["description"]
        assert "compose.kerala.gov.in" not in row["Description"]
        assert row["Start Date"] == row["End Date"] == day.strftime("%m/%d/%Y")
        assert row["All Day Event"] == "True"
    print(key, count)
assert len(set(uids.values())) == 89
regular = {date(2027, 1, 3) + timedelta(weeks=i) for i in range(52)}
regular.update(date(2027, m, d) for m, d in enumerate([9,13,13,10,8,12,10,14,11,9,13,11], 1))
assert feeds["office"] == regular | feeds["holidays"]
assert feeds["complete"] == feeds["office"] | feeds["restricted"] | feeds["delhi"]
assert feeds["delhi"] == {date(2027, 3, 23)}
assert feeds["restricted"] == {date(2027, m, d) for m, d in [(3,4), (8,17), (9,17)]}

# Each rolling calendar must contain exactly the union of its annual editions.
years = json.loads(Path("data/years.json").read_text(encoding="utf8"))
for key in feeds:
    def components(path):
        parsed = Calendar.from_ical(path.read_bytes())
        return [e.to_ical() for e in parsed.walk("VEVENT")]

    annual = [event for y in sorted(years)
              if not years[y].get("fixed_only") or key in ("holidays", "complete")
              for event in components(Path(y, key+".ics"))]
    rolling = components(Path("feeds", key+".ics"))
    assert annual == rolling
    ids = [line for event in rolling for line in event.splitlines() if line.startswith(b"UID:")]
    assert len(ids) == len(set(ids)) == len(rolling)
print("Rolling feeds match all published years")

# Verify every printed date against the office calendar and Sunday-first weeks.
import xml.etree.ElementTree as ET

sheet = ET.parse(root / "planner.svg")
cells = [t for t in sheet.iter("{http://www.w3.org/2000/svg}text") if t.get("font-size") == "16" and t.text.isdecimal()]
dots = {(int(c.get("cx")), int(c.get("cy")) + 6) for c in sheet.iter("{http://www.w3.org/2000/svg}circle") if c.get("fill") == "#bc1826"}
assert len(cells) == 365
for i, t in enumerate(cells):
    d = date(2027, 1, 1) + timedelta(days=i)
    x, y = int(t.get("x")), int(t.get("y"))
    assert int(t.text) == d.day and x == 75 + (d.month-1) % 3 * 376 + d.isoweekday() % 7 * 49
    assert ((x, y) in dots) == (d in feeds["holidays"])
    assert (t.get("fill") == "#bc1826" or (x, y) in dots) == (d in feeds["office"])
print("All 365 planner dates and 85 red closures checked")

named = {e["name"]: e for e in events if not e["id"].startswith("C")}
assert len(named) == 32
assert all(e["malayalam_name"] and e["malayalam_name"] in e["description"] for e in named.values())
assert named["Maundy Thursday"]["title"] == "Maundy Thursday (പെസഹാ വ്യാഴം)"
assert "പെസഹാ വ്യാഴാഴ്ച" in named["Maundy Thursday"]["description"]
assert named["Republic Day"]["title"] == "Republic Day"
assert named["Good Friday"]["title"] == "Good Friday (ദുഃഖവെള്ളി)"
assert {n for n,e in named.items() if any("\u0d00" <= c <= "\u0d7f" for c in e["title"])} == {
    "Good Friday", "Maundy Thursday", "Independence Day",
    "Id-ul-Fitr (Ramzan)", "Id-ul-Ad’ha (Bakrid)", "Milad-i-Sherif (Birthday of Prophet Muhammed)"
}
for eid, title in {
    "P04": "Eid-ul-Fitr (ചെറിയ പെരുന്നാൾ)",
    "P10": "Bakrid (വലിയ പെരുന്നാൾ)",
    "W02": "Milad-i-Sherif (നബിദിനം)",
    "P11": "Muharram",
}.items():
    event = next(e for e in events if e["id"] == eid)
    assert event["title"] == title
    if eid == "P10":
        assert event["alias"] == "Eid-ul-Adha" and event["alias"] in event["description"]
    if eid == "W02":
        assert "Birthday of Prophet Muhammed" in event["description"]
    if event["moon_dependent"]:
        assert "moon sighting" in event["description"]
print("All 32 Malayalam descriptions and selective title rules checked")

if years.get("2028", {}).get("fixed_only"):
    fixed = json.loads(Path("2028/calendar.json").read_text(encoding="utf8"))["events"]
    assert len(fixed) == 8
    for e in fixed:
        assert e["date"] == "2028-" + named[e["name"]]["date"][5:]
        assert not any(e[k] for k in ("malayalam", "saka", "regular_closure", "moon_dependent", "reference"))
        assert e["weekday"] == date.fromisoformat(e["date"]).strftime("%A")
    assert any(e["date"] == "2028-08-15" and e["name"] == "Independence Day" for e in fixed)


assert Path("kerala.ics").read_bytes() == Path("feeds/holidays.ics").read_bytes()
for event in Calendar.from_ical(Path("feeds/complete.ics").read_bytes()).walk("VEVENT"):
    notes = str(event.get("DESCRIPTION", ""))
    assert str(event["URL"]) == repo
    if "-C" in str(event["UID"]):
        assert not notes
    else:
        assert notes.endswith("\n\n" + repo) and notes.count(repo) == 1
        assert notes.splitlines()[0].strip()
    assert "Gazette" not in notes and "Saka" not in notes
    assert ("LOCATION" in event) == ("New Delhi" in str(event["SUMMARY"]))
    assert event.decoded("DTSTART").strftime("%d %B %Y") not in notes

# Every listed year must be readable without the interactive calendar.
site = "https://arsxd.github.io/kerala-calendar/"
years = json.loads(Path("data/years.json").read_text())
# Check public links even inside provider URLs and folded iCalendar lines.
public = [Path(name) for name in ("README.md", "index.html", "apple.html", "assets/app.js", "kerala.ics")]
for folder in ("feeds", *years):
    public.extend(Path(folder).glob("*.*"))
for path in public:
    if path.suffix in {".html", ".md", ".js", ".ics", ".csv", ".json", ".svg"}:
        content = unquote(path.read_text(encoding="utf8").replace("\n ", ""))
        assert "/kerala-holidays" not in content.lower(), f"Outdated link in {path}"

urls = [node.text for node in ElementTree.parse("sitemap.xml").findall(".//{*}loc")]
pages = [site + p for p in json.loads(Path("data/pages.json").read_text())]
assert urls == [site] + [site + y + "/" for y, meta in years.items() if not meta.get("fixed_only")] + pages
for url in pages:
    assert f'<link rel="canonical" href="{url}">' in (Path(url.removeprefix(site)) / "index.html").read_text(encoding="utf8")
for url in urls[: len(urls) - len(pages)]:
    folder = Path(url.removeprefix(site))
    page = (folder / "index.html").read_text(encoding="utf8")
    assert f'<link rel="canonical" href="{url}"' in page
    if url == site:
        continue
    rows = json.loads((folder / "calendar.json").read_text(encoding="utf8"))["events"]
    listed = [r for r in rows if r["id"][0] in "PWR"]
    assert page.count("<time ") == len(listed)
    for row in listed:
        assert f'datetime="{row["date"]}"' in page and escape(row["name"]) in page
        if row["malayalam_name"]:
            assert escape(row["malayalam_name"]) in page
    assert page.count("Date subject to moon sighting.") == sum(r["moon_dependent"] for r in listed)

# Government Diary 2027, p.183: 18 NI Act dates plus regular bank closures.
bank = Calendar.from_ical((root / "bank.ics").read_bytes()).walk("VEVENT")
bank_days = {e.decoded("DTSTART") for e in bank}
weekly = {date(2027,1,1) + timedelta(days=i) for i in range(365)}
weekly = {d for d in weekly if d.weekday() == 6 or (d.weekday() == 5 and (8<=d.day<=14 or 22<=d.day<=28))}
ni = {date.fromisoformat("2027-"+md) for md in
      "01-02 01-26 03-06 03-10 03-25 03-26 04-01 04-14 04-15 05-01 05-17 08-24 08-28 09-15 09-22 10-02 10-28 12-25".split()}
assert bank_days == weekly | ni and len(bank) == len(bank_days) == 92
assert {e.decoded("DTSTART") for e in bank if e["STATUS"] == "TENTATIVE"} == ni & moon
assert all(e["UID"].startswith("2027-B") for e in bank)
subscription = Calendar.from_ical(Path("feeds/bank.ics").read_bytes())
assert [e.to_ical() for e in subscription.walk("VEVENT")] == [e.to_ical() for e in bank]
assert {date.fromisoformat(e["date"]) for e in json.loads((root/"bank.json").read_text())["events"]} == bank_days
print("Separate 2027 bank calendar checked")
