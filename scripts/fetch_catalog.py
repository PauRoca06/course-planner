"""Download Stanford's public course catalog for one year into catalog.json.

Usage: python3 scripts/fetch_catalog.py 2026        (2026 means 2026-27)
Source: the XML view of explorecourses.stanford.edu. Uses only the standard library.
"""
import json, pathlib, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

YEAR = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
BASE = "https://explorecourses.stanford.edu/"
OUT = pathlib.Path(__file__).resolve().parent.parent / "catalog.json"
QUARTERS = {"Autumn": 0, "Winter": 1, "Spring": 2, "Summer": 3}
DAYS = {"Monday": 0, "Tuesday": 1, "Wednesday": 2, "Thursday": 3, "Friday": 4}


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=120) as r:
                return ET.fromstring(r.read().strip())
        except Exception as e:
            err = e
            time.sleep(3 * (attempt + 1))
    raise SystemExit(f"Could not read {url}: {err}")


def minutes(text):
    m = re.match(r"(\d+):(\d+)(?::\d+)?\s*([AP]M)", text or "")
    return None if not m else (int(m[1]) % 12 + (12 if m[3] == "PM" else 0)) * 60 + int(m[2])


def section(s):
    meets = []
    for m in s.iter("schedule"):
        days = [DAYS[d] for d in (m.findtext("days") or "").split() if d in DAYS]
        a, b = minutes(m.findtext("startTime")), minutes(m.findtext("endTime"))
        if days and a and b and [days, a, b] not in meets:
            meets.append([days, a, b])
    return [s.findtext("sectionNumber"), s.findtext("component"), meets]


courses = {}
subjects = [d.get("name") for d in get(BASE + "?view=xml-20140630").iter("department")]
for n, subject in enumerate(subjects, 1):
    q = urllib.parse.urlencode({
        "view": "xml-20140630", "academicYear": f"{YEAR}{YEAR + 1}", "q": subject,
        f"filter-departmentcode-{subject}": "on", "filter-coursestatus-Active": "on"})
    for c in get(BASE + "search?" + q).iter("course"):
        code = f"{c.findtext('subject')} {c.findtext('code')}"
        if c.findtext("subject") != subject or code in courses:
            continue
        terms = {}
        for s in c.iter("section"):
            term = (s.findtext("term") or "").split(" ")[-1]
            if term in QUARTERS:
                terms.setdefault(QUARTERS[term], []).append(section(s))
        ways = [w.replace("A-II", "AII") for w in re.findall(r"WAY-([A-Z-]+)", c.findtext("gers") or "")]
        # code, title, min units, max units, ways, {quarter: [[section, type, [[days, start, end]]]]}
        courses[code] = [code, c.findtext("title"), int(c.findtext("unitsMin") or 0),
                         int(c.findtext("unitsMax") or 0), ways, terms]
    print(f"{n}/{len(subjects)} {subject}: {len(courses)} courses", flush=True)
    time.sleep(0.3)

if len(courses) < 1000:
    raise SystemExit("Too few courses came back; catalog.json was left unchanged.")
rows = ",\n".join(json.dumps(courses[k], separators=(",", ":"), ensure_ascii=False) for k in sorted(courses))
OUT.write_text(f'{{"year":{YEAR},"courses":[\n{rows}\n]}}\n', encoding="utf-8")
print("Saved", len(courses), "courses,", OUT.stat().st_size // 1024, "KB")
