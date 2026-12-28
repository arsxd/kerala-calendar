# Kerala holidays · 2027

[Download the 28 named holidays](https://raw.githubusercontent.com/arsxd/kerala-holidays/main/2027/holidays.ics) · [Print the A4 planner](output/pdf/kerala-2027.pdf) · [Browse the data](data/2027.csv)

For personal planning, choose **Holidays**. It includes the 21 public holidays and all seven occasions that fall on a Sunday or second Saturday, including First Onam and Thiruvonam.

**11–15 September** gives Kerala government offices five consecutive closed days, from First Onam through Sree Narayana Guru Jayanthi.

## Choose a calendar

Pick one main calendar to avoid duplicates. Add restricted or New Delhi dates separately if relevant.

| Calendar | Dates | Coverage | Files |
| --- | ---: | --- | --- |
| Holidays | 28 | Named holidays and weekend occasions | [ICS](https://raw.githubusercontent.com/arsxd/kerala-holidays/main/2027/holidays.ics) · [CSV](2027/holidays.csv) |
| Office closures | 85 | Holidays plus every Sunday and second Saturday, counted once | [ICS](https://raw.githubusercontent.com/arsxd/kerala-holidays/main/2027/office.ics) · [CSV](2027/office.csv) |
| Restricted | 3 | Eligibility in each event description | [ICS](https://raw.githubusercontent.com/arsxd/kerala-holidays/main/2027/restricted.ics) · [CSV](2027/restricted.csv) |
| New Delhi | 1 | Holi on 23 March for Kerala government offices including PSUs in New Delhi | [ICS](https://raw.githubusercontent.com/arsxd/kerala-holidays/main/2027/delhi.ics) · [CSV](2027/delhi.csv) |
| Complete Gazette | 89 | All entries, including conditional and location-specific dates. Use alone. | [ICS](https://raw.githubusercontent.com/arsxd/kerala-holidays/main/2027/complete.ics) · [CSV](2027/complete.csv) |

**Moon-dependent dates** are marked tentative in ICS and flagged in the title. Check later government notices for Id-ul-Fitr (10 March), Id-ul-Ad’ha (17 May) and Muharram (15 June).

## Import or subscribe

For a one-time copy, download an ICS file and import it into a separate calendar so you can hide or replace it easily. [Google Calendar import guide](https://support.google.com/calendar/answer/37118?hl=en).

For a subscription, copy the ICS link from the table. The personal calendar URL is

```text
https://raw.githubusercontent.com/arsxd/kerala-holidays/main/2027/holidays.ics
```

- [Apple Calendar on Mac](https://support.apple.com/guide/calendar/share-calendars-icl32362/mac) — File → New Calendar Subscription. Paste the URL and choose a refresh interval.
- [Google Calendar on desktop](https://support.google.com/calendar/answer/37100?hl=en) — Other calendars → + → From URL. Paste the URL and add the calendar.

Subscriptions can pick up edits published here. There is no automatic monitoring of government orders. Client refresh timing and support for GitHub raw links may vary.

ICS events use all-day dates, stable identifiers, free availability and no embedded alarms. Each description cites the Gazette page and includes Malayalam and Saka dates where supplied. CSV uses MM/DD/YYYY and omits calendar-specific settings. [JSON](2027/calendar.json) uses ISO Gregorian dates and preserves printed era dates as day-month-year.

![Year planner with monthly lists of Kerala holidays](2027/planner.svg)

## Source and scope

Independent transcription of **Kerala Gazette Extraordinary, Vol. XV, No. 2800**, published 18 October 2026. Government of Keralam, General Administration (Co-ordination) Department, G.O. (P) No. 22/2026/GAD dated 1 October 2026. The schedule covers government public offices. Bank, school and private employer schedules may differ.

[Gazette QR link](https://compose.kerala.gov.in/GazetteDownload?gazetteNO=2800&gazetteYear=2026&req=3) · [COMPOSE portal](https://compose.kerala.gov.in/). The QR link returned HTML during preparation. The supplied PDF was used for transcription. Its digital signature and subsequent amendments have not been independently verified.

Source PDF SHA-256: `fe93e10e72d8cb37b105db8e6d135984a0e3d6daea78421891cc0ea8757a4994`

## Rebuild and verify

Run from the repository root with Python 3 and uv.

```sh
python3 build.py
python3 planner.py
uv run --with icalendar==7.3.3 verify.py
```

The source rows use P for page 2 public holidays, W for page 3 weekend occasions, R for restricted holidays and D for the New Delhi note. C rows are generated from the weekly closure rules. Preserve row IDs when correcting dates. Update the event revision timestamp and sequence when publishing changes. The PDF is a print of the SVG on portrait A4 with zero margins and browser headers disabled.
