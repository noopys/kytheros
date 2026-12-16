"""Run with the PubChem JSON, CIAAW HTML and a private roster output path."""
import json, re, sys
from pathlib import Path

raw, reference, out = map(Path, sys.argv[1:])
table = json.loads(raw.read_text())['Table']
assert table['Columns']['Column'][:3] == ['AtomicNumber','Symbol','Name']
rows = [row['Cell'][:3] for row in table['Row']]
official = re.findall(r'<tr><td>(\d+)</td><td>(\w+)</td><td>(?:<[^>]+>)?(\w+)',reference.read_text())
assert len(official) == len(rows) == 118
spellings = {'Aluminium':'Aluminum','Caesium':'Cesium'}
roster = [dict(id=symbol,name=spellings.get(name.title(),name.title()),value=int(z)) for z,symbol,name in official]
out.write_text(json.dumps(roster))
print('export default [')
for i,(z,symbol,name) in reversed(list(enumerate(rows))):
    assert int(z)==i+1 and roster[i]==dict(id=symbol,name=name,value=int(z))
    variants = {13:['Aluminium'],16:['Sulphur'],55:['Caesium'],74:['Wolfram']}.get(int(z),[])
    print('  '+json.dumps(dict(name=name,value=int(z),aliases=[symbol]+variants))+',')
print('];')
