exec(open('t2.py').read().split("for s in [16")[0])
t=bm('Titleist',yt,21,th=120); p=bm('Pro V1',ab,10,th=110)
enc=lambda rows:'['+','.join("'"+r+"'" for r in rows)+']'
print('const TIT = '+enc(t)+';'); print('const PRO = '+enc(p)+';')
