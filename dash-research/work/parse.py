from bs4 import BeautifulSoup;import json,re
h=json.load(open('list.json'))['parse']['text']
s=BeautifulSoup(h,'lxml')
t=s.find_all('table',class_='wikitable')[0]
out=[];country=None
for r in t.find_all('tr')[1:]:
    th=r.find('th')
    if th:
        a=[x for x in th.find_all('a') if not x.find('img')]
        country=a[0].get_text() if a else th.get_text(strip=True)
    for ci,td in enumerate(r.find_all('td')):
        # split by <br> / lines
        for sup in td.find_all('sup'): sup.decompose()
        htmls=re.split(r'<br\s*/?>|\n',td.decode_contents())
        for seg in htmls:
            sg=BeautifulSoup(seg,'lxml')
            txt=sg.get_text(' ',strip=True)
            if '–' not in txt: continue
            small='font-size' in seg
            links=sg.find_all('a')
            post,_,name=txt.partition('–')
            # person link = last link whose text in name
            plink=None
            for a in links:
                if a.get_text(strip=True) and a.get_text(strip=True) in name: plink=a.get('href')
            out.append(dict(country=country,post=post.strip(),name=name.strip(),href=plink,small=small))
json.dump(out,open('entries.json','w'),indent=0,ensure_ascii=False)
print(len(out))
for e in out: print(('  [s] ' if e['small'] else '')+e['country'],'|',e['post'],'|',e['name'],'|',e['href'])
