import test from 'node:test'
import assert from 'node:assert/strict'
import {durations,plans,names,instructions} from '../app/session-plan.ts'

test('The home preview and timer share all five phases for every session length',()=>{
  assert.equal(names.map(name=>name[0]).join(''),'BLISS')
  assert.equal(instructions.length,names.length)
  for(const duration of durations){
    assert.equal(plans[duration].length,names.length)
    assert.equal(plans[duration].reduce((total,minutes)=>total+minutes,0),duration)
    assert.ok(plans[duration].every(minutes=>minutes>0))
  }
})
