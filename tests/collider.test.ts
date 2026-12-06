import {test} from 'node:test';import assert from 'node:assert/strict';import {explainPath,connectedSources,crossFormatPairs} from '../lib/collider.ts';import type {KnowledgeNode,Edge} from '../lib/graph.ts';
const n=(id:string,kind:KnowledgeNode['kind'],source_type:string|null=null):KnowledgeNode=>({id,title:id,kind,source_type,source_url:null,locator:'',body:'',created_at:'',created_by:'u'});
const e=(from_id:string,to_id:string,status:Edge['status']='accepted',relation='RELATES_TO'):Edge=>({id:from_id+to_id+relation,from_id,to_id,status,relation,explanation:'reason',created_by:'u'});
const nodes=[n('a','source','book'),n('b','source','video'),n('c','concept'),n('d','contribution'),n('e','source','podcast')];
test('path explanation preserves reverse direction and accepted status',()=>{const links=explainPath(['a','c'],nodes,[e('c','a'),e('a','c','proposed')]);assert.equal(links[0].links.length,1);assert.equal(links[0].links[0].from_id,'c')});
test('source trail follows only accepted references',()=>assert.deepEqual(connectedSources('c',nodes,[e('c','d'),e('d','a','accepted','DERIVED_FROM'),e('d','b','proposed','REFERENCES')]).map(n=>n.id),['a']));
test('cross-format pairing requires accepted shared concept',()=>{const result=crossFormatPairs(nodes,[e('a','c'),e('c','b'),e('e','c','proposed')]);assert.equal(result.length,1);assert.equal(result[0].concept.id,'c')});
