import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse,serialize,context,markdown} from './dist/index.js'
for(const file of ['metrics','Welcome']){
 const d=parse(readFileSync('../'+file+'.navo','utf8'))
 assert.deepEqual(parse(serialize(d)),d)
 assert.ok(markdown(d).length>100)
 if(file==='metrics'){
   assert.match(context(d,'accuracy'),/sample ID/)
   assert.throws(()=>context(d,'style'))
 }
}
assert.throws(()=>parse('~~~\nbad'))
assert.equal(parse('# A\n## B').sections[1].depends[0],'s1')
console.log('JS/TS SDK passed')
