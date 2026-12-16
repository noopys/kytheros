"""Convert the frozen 2025 CSV to the minimal server-side Ladder answer bank."""
import csv
from hashlib import sha256
from pathlib import Path
from decimal import Decimal
import json
import re
import sys

# Compare with the publisher's announced population before using any row.
source = Path(sys.argv[1])
if sha256(source.read_bytes()).hexdigest() != '7471718bb5887a40857a945ed1f175af3c446f27fc08fb20ce335c1ae7e3a2af':
    sys.exit('Different snapshot. Reconcile before replacing the published data.')
with source.open(encoding='utf8',newline='') as file:
    rows = list(csv.reader(file))[1:]
assert len(rows) == 3028

# Same printed name, different people. Keep both identities and give a typing cue.
qualifiers = {
    '549':'New Balance', '865':'Staffing', '1518':'Electrical equipment',
    '2634':'Carbon fiber', '2313':'Medical equipment', '2576':'Pharmaceuticals'
}
extras = {
    'Elon Musk':['Elon'], 'Mark Zuckerberg':['Zuck','Mark Zuck'],
    'Jeff Bezos':['Jeffrey Bezos'], 'Larry Ellison':['Lawrence Ellison'],
    'Bernard Arnault':['Bernard Arnault and family','Bernard Arnault & family'],
    'Warren Buffett':['Warren Buffet','Buffet'], 'Larry Page':['Lawrence Page'],
    'Sergey Brin':['Sergei Brin'], 'Amancio Ortega':['Amancio Ortega Gaona'],
    'Steve Ballmer':['Steven Ballmer'], 'Bill Gates':['William Gates','Bill Gates III'],
    'Melinda French Gates':['Melinda Gates'], 'Michael Bloomberg':['Mike Bloomberg'],
    'Philip Anschutz':['Phil Anschutz'], 'Rob Walton':['S Robson Walton','Robson Walton'],
    'Michael Jordan':['MJ','Michael Jeffrey Jordan'], 'LeBron James':['LeBron','Le Bron James'],
    'Oprah Winfrey':['Oprah'], 'Jay-Z':['JayZ','Shawn Carter'], 'Rihanna':['Robyn Fenty'],
    'Donald Trump':['Donald J Trump'], 'Taylor Swift':['Taylor Alison Swift'],
    'Jack Ma':['Ma Yun'], 'Pony Ma':['Ma Huateng'], 'Kim Kardashian':['Kim Kardashian West'],
    'Husnu Ozyegin':['Hüsnü Özyeğin'], 'Jensen Huang':['Jen-Hsun Huang']
}

# Only allow hand-selected short names. Block shared family names even when
# relatives have middle names, titles or suffixes. Avoid inferring surnames from
# position in scripts where the family name can come first.
short = set('Musk Zuckerberg Bezos Ellison Arnault Buffett Page Brin Ballmer Bloomberg Anschutz Swift Spielberg Winfrey Schwarzenegger Seinfeld Kardashian Thiel Trump'.split())
def clean(name):
    return re.sub(r',? (Jr\.?|Sr\.?|II|III\.?)$','',name.replace(' & Family',''))
def tokens(name):
    return re.findall(r"[^\W_]+",name.lower())

# Printed Forbes labels on the 206-person lead table differ from the CSV.
family_names = ['Bernard Arnault & family', 'Rob Walton & family', 'Jim Walton & family', 'Carlos Slim Helu & family', 'Francoise Bettencourt Meyers & family', 'Julia Koch & family', 'Charles Koch & family', 'Tadashi Yanai & family', 'Savitri Jindal & family', 'Phil Knight & family', 'Reinhold Wuerth & family', 'Miriam Adelson & family', 'Marilyn Simons & family', 'Germán Larrea Mota Velasco & family', 'Alexey Mordashov & family', 'Leonid Mikhelson & family', 'Elaine Marshall & family', 'Iris Fontbona & family', 'Thomas Frist Jr & family', 'He Xiangjian & family', 'Lyndal Stephens Greth & family', 'Rupert Murdoch & family', 'François Pinault & family', 'Vicky Safra & family', 'Harold Hamm & family', 'Renata Kellnerova & family', 'Andreas von Bechtolsheim & family', 'Andrey Melnichenko & family', 'Jorge Paulo Lemann & family', 'Jerry Jones & family', 'Suleiman Kerimov & family', 'Zheng Shuliang & family', 'Hasso Plattner & family', 'Theo Albrecht Jr & family', 'Karl Albrecht Jr. & family', 'Charlene de Carvalho-Heineken & family', 'Andrew Forrest & family', 'Johann Rupert & family', 'Judy Love & family', 'Qi Shi & family', 'Wang Liping & family', 'Wei Jianjun & family', 'Antonia Ax:son Johnson & family', 'Rick Cohen & family']
entries = []
total = Decimal()
for i,(rank,raw,amount,country,business,industry) in enumerate(rows,1):
    assert int(rank) == i
    total += Decimal(amount)
    value = float(amount)
    assert value >= 1 and (not entries or entries[-1]['value'] >= value)
    name = raw.strip()
    aliases = list(extras.get(name,[]))
    if name+' & family' in family_names or name.replace(',','').replace('.','')+' & family' in family_names:
        aliases.extend([name+' & family',name+' and family'])
    if rank in qualifiers:
        tag = qualifiers[rank]
        assert business.lower().startswith(tag.lower())
        name += ' ('+tag+')'
        aliases.append(raw+' '+business)
    elif clean(name) != name:
        reduced = clean(name)
        if sum(clean(r[1])==reduced for r in rows)==1:
            aliases.append(reduced)
    for token in short.intersection(name.split()):
        if sum(token.lower() in tokens(r[1]) for r in rows)==1:
            aliases.append(token)
    entry = dict(name=name,value=value)
    aliases = sorted(set(aliases)-{name})
    if aliases:
        entry['aliases'] = aliases
    entries.append(entry)
assert len({row['value'] for row in entries}) == 247
assert total == Decimal('16088.65')
print('// Generated by ladder-compile-list/scripts/forbes-2025.py. One row per source identity.')
print('export default [')
for row in entries:
    print('  '+json.dumps(row,ensure_ascii=False,separators=(',',':'))+',')
print('];')
