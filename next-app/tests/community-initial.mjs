// Exercise a local installation where only the first migration has been applied.
import {chromium} from 'playwright'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'

const database=process.env.TEST_DB_URL
for(const endpoint of [database,process.env.NEXT_PUBLIC_SUPABASE_URL]){
  assert.ok(endpoint&&['localhost','127.0.0.1'].includes(new URL(endpoint).hostname))
}
const browser=await chromium.launch()
const page=await browser.newPage()
page.setDefaultTimeout(10000)
const suffix=randomUUID().slice(0,7)
const name='Test'+suffix
const title='Pratica '+suffix
const sql=command=>execFileSync('psql',[database,'-X','-v','ON_ERROR_STOP=1','-Atc',command],{encoding:'utf8'}).trim()
const see=text=>page.getByText(text,{exact:true}).first().waitFor()
const visit=async path=>{
  await page.goto('http://127.0.0.1:3000/?p='+path)
  await page.waitForLoadState('networkidle')
}
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
let stage='setup'
try{
  sql("insert into boards(name,read_access) values ('Staff initial','staff')")
  stage='anonymous directory'
  await visit('forum&vista=spazi')
  await page.locator('.boardcard').first().waitFor()
  assert.equal(await page.locator('.boardcard').count(),21)
  assert.equal(await page.getByText('Staff initial').count(),0)
  stage='registration and session'
  await visit('register')
  await page.locator('[name=name]').fill(name)
  await page.locator('[name=email]').fill(name+'@example.com')
  await page.locator('[name=password]').fill(randomUUID()+'xA4')
  await page.locator('main form button:not([type=button])').click()
  await page.waitForURL(/p=forum/)
  await see(name)
  stage='publish'
  await page.getByRole('link',{name:'Nuova discussione'}).click()
  await page.locator('[name=title]').fill(title)
  await page.locator('[name=body]').fill('Parola rara '+suffix)
  await page.getByText('Pubblica discussione').click()
  await page.waitForURL(/p=topic/)
  await see(title)
  const id=Number(new URL(page.url()).searchParams.get('id'))
  assert.ok(Number.isSafeInteger(id)&&id>0)
  stage='reply'
  await page.locator('#rispondi textarea').fill('Risposta '+suffix)
  await page.getByText('Pubblica risposta').click()
  await see('Risposta '+suffix)
  assert.equal(sql('select count(*) from topics'),'1')
  stage='search and counts'
  await visit('forum&vista=mie&q=Parola')
  await page.locator('article.topicrow summary').click()
  await see('Risposta '+suffix)
  await visit('forum&vista=spazi')
  await see('Discussioni 1 · Risposte 1')
  stage='hidden replies and closed discussions'
  sql('update replies set hidden=true where topic_id='+id)
  await visit('forum&ordine=aperte')
  await see(title)
  await page.locator('.no-replies').waitFor()
  sql('update topics set closed=true where id='+id)
  await visit('topic&id='+id)
  await see('Sola lettura')
  assert.equal(await page.locator('#rispondi').count(),0)
  assert.equal(await page.getByText('Risposta '+suffix).count(),0)
  stage='suspended account'
  sql("update profiles set suspended=true where name='"+name+"'")
  await visit('forum')
  await see('Account sospeso.')
  assert.equal(await page.locator('a[href="#nuova"]').count(),0)
  assert.deepEqual(errors,[])
} catch(error){
  console.error('::error::'+stage+' '+error.message.slice(0,240).replace(/[\r\n]/g,' '))
  process.exitCode=1
} finally {
  await browser.close()
}
