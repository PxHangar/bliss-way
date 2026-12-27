import test from 'node:test'
import assert from 'node:assert/strict'
import {afterLogin,authLink,numberOf,link,normalize} from '../app/routes.ts'

test('Direct reply and journal links survive login',()=>{
  assert.equal(afterLogin({p:'login',next:'topic',id:'37'}),'?p=topic&id=37')
  assert.equal(authLink({p:'journal',sezione:'riflessione'}),'?p=login&next=journal&sezione=riflessione')
  assert.equal(afterLogin({p:'register',next:'journal',sezione:'nota'}),'?p=journal#nota')
})
test('Destination allowlist and integer parsing',()=>{
  for(const next of ['https://example.com','//test','admin','topic','__proto__'])
    assert.equal(afterLogin({p:'login',next,id:'0'}),'?p=forum')
  for(const n of ['-1','1.2','2e400','9007199254740992','null','?'])assert.equal(numberOf(n),0)
})
test('Search preserves literal punctuation and accented traditions',()=>{
  const text='Café & sé + 10% #1'
  assert.equal(new URLSearchParams(link({q:text})).get('q'),text)
  assert.equal(normalize('Rūmī'),'rumi')
})
