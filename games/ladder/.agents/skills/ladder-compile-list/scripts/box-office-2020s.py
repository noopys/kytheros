"""Merge six frozen Box Office Mojo worldwide charts (2020-2025) into one 2020s answer bank.

Usage: python3 box-office-2020s.py DIR > data/box-office-2020s.mjs
DIR holds 2020.html ... 2025.html from
https://www.boxofficemojo.com/year/world/YEAR/?grossesOption=totalGrosses
Pass --roster to print the source roster (one row per release group, with exclusions).
"""
from hashlib import sha256
from pathlib import Path
import html
import json
import re
import sys
import unicodedata

SNAPSHOTS = {  # Fetched 2026-12-15.
    2020: '8f5b4a85340631d2743de92b3d1d5996e69b909e1b4c2799c2aaa3f0081b8b9b',
    2021: 'b4a817bbb3e5cfa4a2c1946ad1899b1138672a8c98996cd5cf10fec8e45b319e',
    2022: '3d3a96956911be904b00f86297c1d06dfedfd559591ae1b7623e3f83e7e414d3',
    2023: 'd3a2ffa8bbfb13ec8a43e1d25280e9e48de82f9162683df52f41b93e0a172e50',
    2024: 'e1d797244d4b31377632e9230bc69624ae810fb7f75cb21a2448f86eb17483de',
    2025: 'ff709b21645703e3fc9f85a379634a0a135ddd57213a4322bb7ba471a08895fa',
}
HERE = Path(__file__).parent
args = [a for a in sys.argv[1:] if not a.startswith('--')]
source = Path(args[0])

rows = []
for year, digest in SNAPSHOTS.items():
    raw = (source / f'{year}.html').read_bytes()
    if sha256(raw).hexdigest() != digest:
        sys.exit(f'Different {year} snapshot. Reconcile before replacing the published data.')
    table = re.findall(r'<tr>(.*?)</tr>', raw.decode('utf8'), re.S)[1:]
    assert len(table) == 200, year
    for rank, tr in enumerate(table, 1):
        assert re.search(r'mojo-field-type-rank[^>]*>(\d+)<', tr).group(1) == str(rank)
        group, name = re.search(r'href="/releasegroup/(gr\d+)/[^"]*">(.*?)</a>', tr).groups()
        gross = re.search(r'mojo-field-type-money">\$([\d,]+)</td>', tr).group(1)
        rows.append({'id': group, 'year': year, 'name': html.unescape(name).strip(), 'value': int(gross.replace(',', ''))})
assert len(rows) == 1200 and len({r['id'] for r in rows}) == 1200

# A 2020s movie, counted once at its original release. Older films brought back,
# and later re-runs of 2020s films, are separate Mojo release groups.
RERELEASE = re.compile(r're-?release|anniversary|studio ghibli fest|undated france release', re.I)
NOT_RERELEASE = {'gr4072034821'}  # Arashi Anniversary Tour 5 x 20 Film (2021 concert film)
ALSO_RERELEASE = {'Kill Bill: The Whole Bloody Affair': '2025 cut of the 2003-04 films'}
for r in rows:
    if r['id'] not in NOT_RERELEASE and RERELEASE.search(r['name']):
        r['exclude'] = 're-release'
    elif r['name'] in ALSO_RERELEASE:
        r['exclude'] = 're-release: ' + ALSO_RERELEASE[r['name']]

# Same printed title, different films. The bare title asks which one.
QUALIFIERS = {
    'gr2854113797': 'Nobody (2021)', 'gr897012485': 'Nobody (2025)',
    'gr4005450245': 'Beast (Idris Elba)', 'gr2307478021': 'Beast (Vijay)',
}
for r in rows:
    r['name'] = QUALIFIERS.get(r['id'], re.sub(r'\s+', ' ', r['name']))

if '--roster' in sys.argv:
    print(json.dumps([{k: r[k] for k in ('id', 'name', 'value', 'exclude') if k in r} for r in rows], ensure_ascii=False, indent=0))
    sys.exit()

entries = sorted((r for r in rows if 'exclude' not in r), key=lambda r: (-r['value'], r['name']))
hand = json.loads((HERE / 'box-office-2020s-aliases.json').read_text())
names = {r['name'] for r in entries}
assert not set(hand) - names, set(hand) - names


def key(s):  # Mirrors worker.mjs normalize().
    s = ''.join(c for c in unicodedata.normalize('NFKD', s) if not unicodedata.combining(c)).lower()
    return re.sub(r'[\W_]+', ' ', re.sub(r"['’‘]", '', s)).strip()


NUM = {'2': ['II', 'Two'], '3': ['III', 'Three'], '4': ['IV', 'Four'], '5': ['V', 'Five'], '6': ['VI', 'Six']}
ROMAN = {'II': '2', 'III': '3', 'IV': '4', 'V': '5', 'VI': '6'}
GENERIC = re.compile(r'^(the )?(movie|film|the movie|part (one|two|i+|\d)|chapter \w+|vol\.? \d+|episode \w+|live|(the )?musical|\d+)$', re.I)
SEP = re.compile(r': | - ')


def generated(name):
    # Subtitles only. A franchise head ("Minions", "Joker") usually names an older
    # film, so heads come from the hand list when they are safe.
    out = set()
    base = re.sub(r' \([^()]+\)$', '', name)
    parts = [p.strip() for p in SEP.split(base) if p.strip()]
    if len(parts) > 1:
        for t in (parts[-1], ' '.join(parts[1:])):
            bare = re.sub(r'^The ', '', t)
            if len(bare.split()) >= 2 and not GENERIC.match(t):
                out.update({t, bare})
    if base.startswith('The '):
        out.add(base[4:])
    for form in list(out) + [base]:
        if '&' in form:
            out.add(form.replace('&', 'and'))
        m = re.match(r'^(.*\S) (\d|II|III|IV|V|VI)$', form)
        if m and m.group(2) in NUM:
            out.update(m.group(1) + ' ' + n for n in NUM[m.group(2)])
        elif m and m.group(2) in ROMAN:
            n = ROMAN[m.group(2)]
            out.update([m.group(1) + ' ' + n] + [m.group(1) + ' ' + x for x in NUM[n] if x != m.group(2)])
    return out


owner = {}
for r in entries:
    owner[key(r['name'])] = r['name']
for name, aliases in hand.items():
    for a in aliases:
        k = key(a)
        assert k and owner.setdefault(k, name) == name, f'Hand alias {a} for {name} collides with {owner.get(k)}'
auto = {r['name']: {a for a in generated(r['name']) if key(a)} for r in entries}
claims = {}
for name, aliases in auto.items():
    for a in aliases:
        claims.setdefault(key(a), set()).add(name)
lines = ['// Generated by ladder-compile-list/scripts/box-office-2020s.py. One row per Mojo release group.', 'export default [']
for r in entries:
    name, seen = r['name'], {key(r['name'])}
    chosen = []
    for a in hand.get(name, []) + sorted(auto[name]):
        k = key(a)
        if k in seen or owner.get(k, name) != name or len(claims.get(k, {name}) | {owner.get(k, name)}) > 1:
            continue
        seen.add(k)
        chosen.append(a)
    row = {'name': name, 'value': r['value']}
    if chosen:
        row['aliases'] = chosen
    lines.append('  ' + json.dumps(row, ensure_ascii=False, separators=(',', ':')) + ',')
lines.append('];')
print('\n'.join(lines))
