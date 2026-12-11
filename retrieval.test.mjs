import test from 'node:test';
import assert from 'node:assert/strict';
import {questions,strategies,retrieve,summarize} from './retrieval.mjs';
test('fixture labels and bounded deduplicated output',()=>{
 assert.equal(questions.length,16);
 for(const [mode] of strategies){
  const s=summarize(mode);assert.equal(s.positive,14);assert.equal(s.negative,2);
  for(const q of questions){
   const r=retrieve(q.text,mode);assert.ok(r.docs.length<=3);
   assert.equal(r.docs.length,new Set(r.docs.map(d=>d.id)).size);
   assert.ok(r.lists.every(l=>l.ids.length<=5));
  }
 }
});
test('unique exact ID uses one route, unknown exact ID does not guess',()=>{
 assert.deepEqual(retrieve('E104 如何处理','gated').docs.map(d=>d.id),['D01']);
 assert.equal(retrieve('S-03 怎么查','gated').routeCount,1);
 assert.deepEqual(retrieve('E999 怎么处理','gated').docs,[]);
 assert.equal(retrieve('机器心跳断了','gated').routeCount,3);
 assert.ok(summarize('gated').routes<summarize('parallel').routes);
});
