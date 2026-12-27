import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {strict as assert} from 'node:assert'

const url=process.env.TEST_DB_URL
assert.ok(url && ['localhost','127.0.0.1'].includes(new URL(url).hostname))
const cwd=mkdtempSync(join(tmpdir(),'bliss-test-'))
const psql=(...args)=>execFileSync('psql',[url,'-X','-v','ON_ERROR_STOP=1',...args],{cwd,encoding:'utf8'}).trim()
const script=resolve('scripts/import-mysql.sql')
const csv=(table,header,rows='')=>writeFileSync(join(cwd,table+'.csv'),header+'\n'+(rows?rows+'\n':''))
const user='11111111-2222-4333-8444-555555555555'
try{
  psql('-c',`insert into auth.users(id,raw_user_meta_data,email_confirmed_at) values('${user}','{"name":"Legacy Reader"}',now())`)
  csv('accounts','legacy_id,user_id,legacy_name,legacy_role,suspended,created_at',`8,${user},Legacy Reader,member,0,2023-01-01`)
  csv('boards','id,name,active,area,description,icon,sort_order,read_access,post_access','7,Imported,0,Test,,x,3,member,member')
  csv('topics','id,user_id,category,title,body,created_at,closed,hidden,pinned','1,8,Imported,Title,Body,2023-01-02,1,1,0')
  csv('replies','id,topic_id,user_id,body,created_at,hidden','2,1,8,Reply,2023-01-03,1')
  csv('reports','id,user_id,topic_id,reason,resolved,created_at','3,8,1,Check,0,2023-01-04')
  csv('journal','id,user_id,body,created_at','1,8,"Nota, con virgola\ne a capo",2023-01-02')
  csv('practice_sessions','id,user_id,minutes,created_at','2,8,10,2023-01-01')
  csv('board_moderators','board_id,user_id','7,8')
  csv('admin_logs','id,actor_id,action,target,created_at','1,8,hide,1,2023-01-04')
  csv('reserved_names','pattern','reservedtest')
  csv('security_events','id,event,created_at','1,login_failed,2023-01-04')
  psql('-f',script)
  assert.equal(psql('-Atc',"select count(*) from boards where name='Imported'"),'0')
  assert.equal(psql('-Atc',"select count(*) from information_schema.schemata where schema_name='bliss_legacy'"),'0')
  psql('-v','apply=1','-f',script)
  assert.equal(psql('-Atc',`select body from journal where user_id='${user}'`),'Nota, con virgola\ne a capo')
  assert.equal(psql('-Atc',`select count(*) from replies r join topics t on t.id=r.topic_id join boards b on b.id=t.board_id
    where r.hidden and t.hidden and t.closed and not b.active and b.read_access='member' and r.user_id='${user}'`),'1')
  console.log('Legacy dry run and commit passed')
}finally{
  rmSync(cwd,{recursive:true,force:true})
}
