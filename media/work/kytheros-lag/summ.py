import sys,re,json,statistics as st
d={}
for l in open(sys.argv[1]):
    m=re.match(r'(\S+) (\w+) Q(\d) (\{.*\})',l)
    if not m: continue
    cfg,prof,q,j=m.groups(); j=json.loads(j)
    d.setdefault((int(q),cfg),[]).extend(j['paint']); 
    if j['fails']: d.setdefault((int(q),cfg+'-FAILS'),[]).append(j['fails'])
print('Q   cfg          n  median  min  max   (ms, submit -> first animation frame painted)')
for q in range(1,7):
    for cfg in ['base','new-fast','new-paused']:
        v=d.get((q,cfg),[])
        if v: print(f'Q{q}  {cfg:11} {len(v):2}  {int(st.median(v)):6} {min(v):5} {max(v):5}   {v}')
        if (q,cfg+'-FAILS') in d: print('   FAILS',d[(q,cfg+'-FAILS')])
