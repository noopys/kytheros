import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import bank from './puzzles.mjs';
import {textGuess} from './worker.mjs';
import {check,reconcile} from './.agents/skills/ladder-compile-list/scripts/check.mjs';

const coverage=JSON.parse(readFileSync(new URL('./.agents/skills/ladder-compile-list/scripts/coverage.json',import.meta.url)));
test('every scheduled day agrees with its coverage record and is playable end to end',()=>{
  assert.equal(coverage.length,bank.length);
  bank.forEach((p,i)=>check(p,coverage[i]));
});
test('a source can be truncated, repeated or wrong even at the correct length',()=>{
  const a={id:'a',name:'A',value:7},b={id:'b',name:'B',value:7},cut={id:'c',exclude:'outside season'};
  const roster=[a,b,cut], entries=[a,b];
  assert.deepEqual(reconcile(roster,entries,3),{fromSource:3,accepted:2,excluded:1});
  for(const rows of [[a,b],[a,a,cut],[a,{...b,value:8},cut],[a,{...b,name:'D'},cut]]){
    assert.throws(()=>reconcile(rows,entries,3));
  }
  const p=bank[11];
  assert.throws(()=>check({...p,rounds:[{...p.rounds[0],entries:p.rounds[0].entries.slice(0,10)}]},coverage[11]));
});
test('2025 full list contains the middle, tail, homonyms and genuine ties',()=>{
  const entries=bank[11].rounds[0].entries;
  const find=(s,steps=[])=>textGuess(s,steps,entries);
  for(const [input,value] of [['Phil Anschutz',16.9],['Oprah',3],['Taylor Swift',1.6],['Hüsnü Özyeğin',1.15],['Vijay Agarwal',1],['Jim Davis New Balance',6.4],['Jim Davis Staffing',4.3]]){
    assert.equal(find(input)?.steps[0].value,value,input);
  }
  for(const name of ['Jim Davis','Wang Yanqing','Jin Lei'])assert.match(find(name).retry,/Which one/);
  assert.equal(find('Walton'),null);
  assert.equal(find('Gates'),null);
  assert.equal(find('Phil Anschutz',find('Anschutz').steps).failure.reason,'duplicate');
  assert.ok(find('George Lucas',find('Donald Trump').steps).retry);
  assert.equal(entries.reduce((n,e)=>n+Math.round(e.value*100),0),1608865);
  assert.equal(textGuess('Anschutz',[],bank[1].rounds[0].entries),null);
});
