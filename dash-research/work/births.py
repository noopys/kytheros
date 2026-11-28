import json,urllib.parse,urllib.request,time
E=json.load(open('entries.json'))
titles=sorted({urllib.parse.unquote(e['href'].split('/wiki/')[1]).replace('_',' ') for e in E if e['href'] and e['href'].startswith('/wiki/')})
UA={'User-Agent':'KytherosResearch/1.0 (contact via kytheros.app)'}
def get(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA)))
qid={}
for i in range(0,len(titles),50):
    ch=titles[i:i+50]
    d=get('https://en.wikipedia.org/w/api.php?action=query&prop=pageprops&ppprop=wikibase_item&redirects=1&format=json&titles='+urllib.parse.quote('|'.join(ch)))
    norm={}
    for k in ('normalized','redirects'):
        for x in d['query'].get(k,[]): norm[x['to']]=x['from']
    for p in d['query']['pages'].values():
        t=p['title']; q=p.get('pageprops',{}).get('wikibase_item')
        # map back through chain
        orig=t
        while orig in norm: orig=norm[orig]
        qid[orig]=q; qid[t]=q
births={}
qs=sorted({v for v in qid.values() if v})
for i in range(0,len(qs),50):
    d=get('https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&ids='+'|'.join(qs[i:i+50]))
    for q,ent in d['entities'].items():
        c=ent.get('claims',{}).get('P569',[])
        births[q]=[(x['mainsnak'].get('datavalue',{}).get('value',{}).get('time'),x['mainsnak'].get('datavalue',{}).get('value',{}).get('precision'),x.get('rank')) for x in c]
res={t:(qid.get(t),births.get(qid.get(t))) for t in titles}
json.dump(res,open('births.json','w'),indent=0,ensure_ascii=False)
print(len(titles),sum(1 for t in res if not res[t][1]))
for t in res:
    if not res[t][1]: print('MISSING',t,res[t])
