"""Draw the main holiday feed as a single A-series sheet."""
import calendar
from xml.sax.saxutils import escape

from build import OUT, records

ink, green, rust, muted = "#133831", "#006755", "#a53e1a", "#526762"
svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1697" viewBox="0 0 1200 1697">',
       '<title>Kerala government holidays 2027</title>',
       '<rect width="1200" height="1697" fill="#faf8ef"/>',
       '<g font-family="Arial, sans-serif">']


def text(x, y, label, size=16, color=ink, bold=False, align="start"):
    svg.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" '
               f'font-weight="{700 if bold else 400}" text-anchor="{align}">{escape(str(label))}</text>')


def rule(x, y, width):
    svg.append(f'<path d="M{x} {y}h{width}" stroke="#acbdb4"/>')


def dot(x, y, color, radius=7):
    svg.append(f'<circle cx="{x}" cy="{y}" r="{radius}" fill="{color}"/>')


text(52, 79, "Kerala", 68, green, True)
text(55, 118, "GOVERNMENT OFFICE HOLIDAYS", 19, ink, True)
text(1148, 113, "2027", 114, green, True, "end")
dot(63, 163, green)
text(80, 169, "Public holiday", 18)
dot(260, 163, rust)
text(277, 169, "Occasion on a regular closure", 18)
text(586, 169, "*  Moon-dependent", 18)
text(1147, 169, "11–15 SEP   /   Five consecutive days closed", 17, green, True, "end")
events = {r["date"]: r for r in records() if r["id"][0] in "PW"}
for m in range(1, 13):
    x, y = 54 + (m-1) % 3 * 376, 202 + (m-1) // 3 * 358
    rule(x, y, 340)
    text(x, y+34, calendar.month_name[m], 26, ink, True)
    text(x+335, y+32, f"{m:02}", 17, muted, True, "end")
    for col, day in enumerate("MTWTFSS"):
        text(x+21+col*49, y+63, day, 14, muted, True, "middle")
    labels = []
    for week, days in enumerate(calendar.monthcalendar(2027, m)):
        for col, d in enumerate(days):
            if not d:
                continue
            cx, cy = x+21+col*49, y+90+week*28
            event = events.get(f"2027-{m:02}-{d:02}")
            if event:
                color = rust if event["regular_closure"] else green
                dot(cx, cy-6, color, 13)
                label = event["name"].split(" (Birthday")[0]
                labels.append((d, label + (" *" if event["moon_dependent"] else ""), color))
            text(cx, cy, d, 16, "white" if event else ink, bool(event), "middle")
    for i, (d, label, color) in enumerate(labels):
        text(x+6, y+252+i*19, f"{d:02}", 15, color, True)
        text(x+40, y+252+i*19, label, 15, ink)
    if not labels:
        text(x+6, y+252, "No named holidays", 15, muted)
rule(54, 1634, 1092)
text(54, 1668, "Regular closures include every Sunday and second Saturday.", 16)
text(1146, 1668, "Kerala Gazette   /   No. 2800   /   18 Oct 2026", 16, muted, False, "end")
(OUT / "planner.svg").write_text("\n".join(svg + ["</g></svg>"]) + "\n", encoding="utf8")
