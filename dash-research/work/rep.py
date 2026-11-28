import json,urllib.parse
E=json.load(open('entries.json'));B=json.load(open('births.json'))
for e in E:
    t=urllib.parse.unquote(e['href'].split('/wiki/')[1]).replace('_',' ') if e['href'] and e['href'].startswith('/wiki/') else None
    q,b=B.get(t,(None,None)) if t else (None,None)
    e['title']=t;e['qid']=q;e['births']=b
    yrs={int(x[0][1:5]) for x in (b or []) if x[0]}
    e['years']=sorted(yrs)
json.dump(E,open('entries2.json','w'),indent=0,ensure_ascii=False)
import sys
for e in E:
    if any(1968<=y<=1977 for y in e['years']) or not e['years'] or len(e['years'])>1:
        print(('[s] ' if e['small'] else '')+e['country'],'|',e['post'],'|',e['name'],'|',e['births'])
