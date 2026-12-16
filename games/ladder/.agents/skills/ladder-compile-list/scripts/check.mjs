// Offline checks. Supply a separately extracted roster to prove membership,
// as row counts alone cannot catch replacement by the wrong entity.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import bank from '../../../../puzzles.mjs';
import {normalize,textGuess} from '../../../../worker.mjs';
import {SCORE_WORDS} from '../../../../score-words.mjs';
import {fileURLToPath} from 'node:url';

export function reconcile(rows,entries,total){
  assert.ok(Number.isSafeInteger(total)&&total>0,'Supply the published source row count');
  assert.equal(rows.length,total,'Incomplete source or repeated page');
  const ids=new Set(),expected=new Map();
  for(const {id,name,value,exclude} of rows){
    const key=String(id??'').trim();
    assert.ok(key&&!ids.has(key),'Missing or repeated source ID '+key);
    ids.add(key);
    if(exclude!==undefined){
      assert.ok(typeof exclude==='string'&&exclude.trim().length>0,'Explain each exclusion');
      continue;
    }
    assert.ok(name?.trim()&&!expected.has(name)&&Number.isFinite(value),'Invalid or ambiguous source identity '+key+' '+name);
    expected.set(name,value);
  }
  for(const {name,value} of entries){
    assert.ok(expected.has(name),'Unexpected or duplicate answer '+name);
    assert.equal(value,expected.get(name),'Wrong metric for '+name);
    expected.delete(name);
  }
  assert.equal(expected.size,0,'Missing '+[...expected.keys()].slice(0,8).join(', '));
  return {fromSource:ids.size,accepted:entries.length,excluded:ids.size-entries.length};
}

export function check(puzzle,expected){
  const {scene,title,rounds}=puzzle;
  assert.ok(title&&Object.hasOwn(SCORE_WORDS,scene),'Add score words for '+scene);
  assert.equal(rounds.length,1,title);
  const [{entries,direction,ruleLabel,metric,unit,startHint,nextHint,scope,source}]=rounds;
  assert.ok(metric&&startHint&&nextHint&&scope&&typeof unit==='string',title+' needs a metric, unit, scope and both prompts');
  assert.ok(source?.length&&source.every(link=>new URL(link).protocol==='https:'),title+' source');
  const distinct=new Set(entries.map(e=>e.value)).size;
  assert.ok(distinct>=5&&['asc','desc'].includes(direction),title);
  assert.deepEqual([scene,entries.length,distinct,direction,ruleLabel],expected,title+' differs from the coverage record');
  const seen=new Map();
  let previous=Infinity;
  for(const entry of entries){
    const {name,value,aliases=[]}=entry;
    assert.ok(Number.isFinite(value)&&value<=previous,'Bad metric or sort at '+name);
    previous=value;
    for(const answer of [name,...aliases]){
      const key=normalize(answer);
      assert.ok(key&&answer.length<=120,'Not typeable '+answer);
      assert.ok(!seen.has(key)||seen.get(key)===entry,'Collision on '+answer+' with '+seen.get(key)?.name);
      seen.set(key,entry);
      assert.deepEqual(textGuess(answer,[],entries,direction)?.steps,[{name,value}],'Unreachable '+answer);
    }
  }
  const order=direction==='asc'?[...entries].reverse():entries;
  let steps=[];
  for(const {name,value} of order){
    const attempt=textGuess(name,steps,entries,direction);
    if(value===steps.at(-1)?.value)assert.ok(attempt.retry,'False tiebreak at '+name);
    else {
      steps=attempt.steps;
      assert.equal(attempt.status,steps.length===distinct?'complete':'playing',name);
    }
  }
  assert.equal(steps.length,distinct);
  assert.equal(textGuess(order[0].name,steps,entries,direction).failure.reason,'duplicate');
  assert.equal(textGuess(order[0].name,[order.at(-1)],entries,direction).failure.reason,direction==='asc'?'smaller':'larger');
  return {title,answers:entries.length,inputs:seen.size,points:distinct,direction};
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const coverage=JSON.parse(readFileSync(new URL('./coverage.json',import.meta.url)));
  assert.equal(bank.length,coverage.length,'Add a source-based coverage record for each day');
  console.table(bank.map((p,i)=>check(p,coverage[i])));
  const [day,file,total]=process.argv.slice(2);
  if(day)console.log(reconcile(JSON.parse(readFileSync(file)),bank[Number(day)-1].rounds[0].entries,Number(total)));
}
