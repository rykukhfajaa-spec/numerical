#!/usr/bin/env python3
"""Turn the exam page's data into site/js/data.js.

    curl -o /tmp/exams.html https://delta-ai-exams.surge.sh/
    python3 -I tools/build_data.py /tmp/exams.html

The timetable, rooms and room sheets are written as they are. Student names are not: each student's
record (name, sheets, number on each sheet) is encrypted with a key made from the student's own ID, so
neither a name nor an ID can be read out of the published file. This stops casual copying and search
engines. It is not strong protection: IDs are short numbers, and anyone who knows one can open its record.
Do not commit the downloaded page: it holds every name in the clear, and this repository is public.
"""
import base64
import datetime
import hashlib
import json
import multiprocessing
import pathlib
import re
import struct
import sys
from collections import Counter, defaultdict

ROUNDS = 12000
SALT = hashlib.sha256(b"makanak / delta ai / fall 2026-2027").digest()
OUT = pathlib.Path(__file__).resolve().parent.parent / "site/js/data.js"
DAYS = ["الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]  # Monday first, as in date.weekday()


def read_page(path):
    page = pathlib.Path(path).read_text(encoding="utf-8")
    found = {}
    for name in ["EXAMS", "ROOMS", "COURSES", "PLACES", "COMMITTEES", "NAMES"]:
        start = re.search(r"const " + name + r"\s*=\s*", page).end()
        found[name], _ = json.JSONDecoder().raw_decode(page[start:])
    return found


def minutes(text):
    h, m, half = re.match(r"\s*(\d+):(\d+)\s*(AM|PM)\s*$", text).groups()
    return int(h) % 12 * 60 + int(m) + (720 if half == "PM" else 0)


def span(text):
    return [minutes(t) for t in text.split("-")]


def running_total(text):
    """Sheets store the first ID, then the step to each next one."""
    out = []
    for step in map(int, text.split(":")):
        out.append(out[-1] + step if out else step)
    return [str(i) for i in out]


def clean(name):
    # The lists came out of PDFs with U+06BE where Arabic names are spelled with U+0647.
    return " ".join(name.replace("\u06be", "\u0647").split())


def same_room(timetable, sheet):
    """Room numbers match, or the timetable names one end of a range the sheet writes, such as 208-217."""
    return timetable == sheet or ("-" in sheet and timetable in sheet.split("-") and len(sheet.split("-")[1]) == 3)


# ------------------------------------------------------------------ encryption; js/vault.js is the other half
def mix(state, a, b):
    return hashlib.sha256(state + struct.pack(">2I", a, b)).digest()


def seal(job):
    sid, payload = job
    a, b = struct.unpack(">2I", sid.encode().ljust(8, b"\0"))
    key = SALT
    for _ in range(ROUNDS):
        key = mix(key, a, b)
    tag = mix(key, 0, 0xFFFFFFFF)[:4]
    stream = b"".join(mix(key, i + 1, 0xFFFFFFFF) for i in range(len(payload) // 32 + 1))
    return tag + bytes([len(payload)]) + bytes(x ^ y for x, y in zip(payload, stream))


def main():
    raw = read_page(sys.argv[1])
    rooms = {code: [r["num"], r["fac"]] for code, r in raw["ROOMS"].items()}
    names = {sid: clean(n) for sid, n in raw["NAMES"].items()}

    # ---- timetable
    exams, at = [], {}
    for e in raw["EXAMS"]:
        day = datetime.date.fromisoformat(e["date"])
        assert DAYS[day.weekday()] == e["dayAr"], (e["id"], e["dayAr"])
        sessions = [[*span(s["time"]), s["students"], 0, s["places"]] for s in e["sessions"]]
        for i, s in enumerate(sessions):
            assert (e["code"], e["date"], s[0]) not in at or e["type"] == "discussion", e["id"]
            at[e["code"], e["date"], s[0]] = (len(exams), i)
        exams.append([e["id"], e["code"], " ".join(e["title"].split()), e["date"], e["type"], sessions])

    # ---- sheets: exam, session, place, students, first number, room code in the timetable, other room it may be
    places, place_no, sheets, seats = [], {}, [], defaultdict(list)
    by_session = defaultdict(list)
    for n, (course, date, time, place, ids, serials) in enumerate(raw["COMMITTEES"]):
        exam, session = at[raw["COURSES"][course], date, span(time)[0]]
        assert exams[exam][5][session][:2] == span(time), n
        label, num, faculty, _ = raw["PLACES"][place]
        spot = (label, num, faculty.replace("كلية ", "", 1))
        if spot not in place_no:
            place_no[spot] = len(places)
            places.append(list(spot))
        ids = running_total(ids)
        numbers = list(map(int, serials.split(","))) if serials else list(range(1, len(ids) + 1))
        assert numbers == list(range(numbers[0], numbers[0] + len(ids))), n
        for sid, number in zip(ids, numbers):
            seats[sid].append((n, number))
        sheets.append([exam, session, place_no[spot], len(ids), numbers[0], "", ""])
        by_session[exam, session].append(n)

    clashes = 0
    for (exam, session), members in by_session.items():
        listed = exams[exam][5][session]
        listed[3] = listed[2] - sum(sheets[n][3] for n in members)  # students counted in the timetable, on no sheet
        assert listed[3] >= 0
        free, lost = list(listed[4]), []
        for n in members:
            _, num, faculty = places[sheets[n][2]]
            hit = next((c for c in free if same_room(rooms[c][0], num) and rooms[c][1] == faculty), None)
            if hit:
                sheets[n][5] = hit
                free.remove(hit)
            else:
                lost.append(n)
        if lost:
            assert len(lost) == len(free) == 1, (exams[exam][0], lost, free)
            sheets[lost[0]][6] = free[0]
            clashes += 1
        elif free and listed[3]:
            listed.append(free)  # rooms in the timetable that have no sheet, where the missing students may be

    # ---- how many IDs start with each prefix, for the crowd that thins out as you type
    order = sorted(seats)
    rank = {sid: i for i, sid in enumerate(order)}
    assert set(order) == set(names) and len(order) < 65536 and len(sheets) < 65536
    prefixes = {}
    for depth in range(1, 7):
        for i, sid in enumerate(order):
            p = sid[:depth]
            if depth == 6 and any(len(o) == 7 for o in order[prefixes[p[:5]][0]:sum(prefixes[p[:5]])]):
                continue  # keep at least a hundred possible IDs behind the deepest prefix
            prefixes.setdefault(p, [i, 0])[1] += 1

    # ---- student records
    words = [w for w, n in Counter(w for name in names.values() for w in name.split()).most_common(120) if n >= 30]
    letters = "".join(sorted({c for name in names.values() for c in name if c != " "}))
    assert len(letters) < 127 and len(words) <= 128

    def pack(name):
        out, spelled = bytearray(), False
        for w in name.split():
            if w in words:
                out.append(128 + words.index(w))
                spelled = False
            else:
                if spelled:
                    out.append(0)
                out += bytes(letters.index(c) + 1 for c in w)
                spelled = True
        return bytes(out)

    jobs = []
    for sid in order:
        mine = sorted(seats[sid], key=lambda s: (exams[sheets[s[0]][0]][3], exams[sheets[s[0]][0]][5][sheets[s[0]][1]][0]))
        jobs.append((sid, struct.pack(">HB", rank[sid], len(mine)) + b"".join(struct.pack(">HB", *s) for s in mine) + pack(names[sid])))
    with multiprocessing.Pool() as pool:
        records = pool.map(seal, jobs, 64)
    assert len({r[:4] for r in records}) == len(records)
    records.sort()  # by tag, so the order says nothing about the IDs

    data = {
        "asOf": "2026-12-21", "students": len(order), "exams": exams, "rooms": rooms, "places": places, "sheets": sheets,
        "prefixes": prefixes,
    }
    vault = {"salt": SALT.hex(), "rounds": ROUNDS, "words": words, "letters": letters, "sealed": base64.b64encode(b"".join(records)).decode()}
    dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    text = (
        "'use strict';\n/* Written by tools/build_data.py. Do not edit by hand.\n"
        "   exams: [id, code, title, date, type, [[from, to, students, students on no sheet, [rooms], [rooms with no sheet]]]] (minutes after midnight)\n"
        "   sheets: [exam, session, place, students, first number, room code in the timetable, room the timetable names instead]\n"
        "   VAULT.sealed: one encrypted record per student, opened by js/vault.js with the student's ID */\n"
        "const DATA = {\n" + ",\n".join(f"{json.dumps(k)}:" + ("[\n" + ",\n".join(map(dump, v)) + "\n]" if k in ("exams", "sheets") else dump(v)) for k, v in data.items())
        + "\n};\nconst VAULT = " + dump(vault) + ";\n"
    )
    leaked = [sid for sid in order if sid in text] + [n for n in names.values() if len(n.split()) > 2 and n in text]
    assert not leaked, "a name or an ID would be readable in the output"
    OUT.write_text(text, encoding="utf-8")
    print(f"{len(order)} students, {len(exams)} exams, {len(sheets)} sheets, {clashes} sheets whose room differs from the timetable")
    print(f"{sum(s[3] for e in exams for s in e[5] if s[3] and e[4] != 'discussion')} students in the timetable are on no sheet")
    print(f"{OUT.name}: {len(text.encode()) // 1024} KB, {len(prefixes)} prefixes, {len(words)} common words, {len(letters)} letters")


if __name__ == "__main__":
    main()
