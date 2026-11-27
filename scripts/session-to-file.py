# Copies the execute() result (upload session) into .deploy/session.json and deletes the tool's result file.
import sys, json, os
t = open(sys.argv[1]).read(); d = json.loads(t[t.find('{'):t.rfind('}') + 1])
if isinstance(d.get('result'), dict) and 'jwt' in d['result']: d = d['result']
os.remove(sys.argv[1])
if 'abort' in d: print('ABORT', d); sys.exit(1)
json.dump(d, open('.deploy/session.json', 'w')); print('buckets', [len(b) for b in d.get('buckets') or []])
