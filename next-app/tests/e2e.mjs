import { chromium } from 'playwright'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { strict as assert } from 'node:assert'

const base='http://127.0.0.1:3000/'
const database=process.env.TEST_DB_URL
for (const endpoint of [database,process.env.NEXT_PUBLIC_SUPABASE_URL]) {
  assert.ok(endpoint && ['localhost','127.0.0.1'].includes(new URL(endpoint).hostname),'Only run on disposable local services')
}
const browser=await chromium.launch()
const password=randomUUID()+'xA4'
const suffix=randomUUID().slice(0,7)
const users=['Luna','Sole'].map(n=>({name:n+suffix,email:n+suffix+'@example.com'}))
const errors=[]
let stage='startup'
let page
function sql(command){
  return execFileSync('psql',[database,'-v','ON_ERROR_STOP=1','-Atc',command],{encoding:'utf8'}).trim()
}
async function fresh(width=1440){
  page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
  page.setDefaultTimeout(10000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{
    if(r.status()>=400)console.log('HTTP',r.status(),new URL(r.url()).pathname)
  })
  return page
}
async function visit(path){
  const res=await page.goto(base+'?p='+path)
  assert.equal(res.status(),200)
  await page.waitForLoadState('networkidle')
}
const button=name=>page.getByRole('button',{name,exact:true})
const fill=(name,text)=>page.locator('[name="'+name+'"]').fill(text)
const see=text=>page.getByText(text,{exact:true}).first().waitFor()
async function account(user,signup=true){
  stage=(signup?'signup ':'login ')+user.name
  await visit(signup?'register':'login')
  if(signup)await fill('name',user.name)
  await fill('email',user.email)
  await fill('password',password)
  await page.locator('main form button:not([type=button])').click()
  await page.waitForURL(/p=forum/)
  await see(user.name)
  await page.locator('.portal').waitFor()
}
try {
  await fresh(375)
  stage='mobile navigation, flow, reduced motion'
  await visit('home')
  const film=page.locator('video.home-film')
  await film.waitFor()
  assert.equal(await film.getAttribute('src'),null,'No media download with reduced motion')
  assert.ok(await film.evaluate(v=>v.paused&&v.loop&&v.playsInline&&v.poster))
  await button('Riproduci il video').click()
  await page.waitForFunction(()=>document.querySelector('video.home-film')?.currentTime>0)
  await button('Metti in pausa il video').click()
  await button('Riproduci il video').waitFor()
  assert.ok(await film.evaluate(v=>v.paused&&v.muted))
  await button('Forma interattiva').click()
  await page.locator('.sculpture.drawn canvas').waitFor()
  assert.ok(await page.locator('.site-header .mark').isVisible())
  const footer=await page.locator('footer').innerText()
  assert.match(footer,/Progetto contemplativo indipendente/)
  assert.doesNotMatch(footer,/versione pilota/i)
  assert.match(await page.locator('meta[property="og:image"]').first().getAttribute('content'),/opengraph-image/)
  assert.match(await page.locator('link[rel="icon"][href*="bw.svg"]').first().getAttribute('href'),/bw\.svg/)
  await button('Anima la forma').click()
  await button('Ferma la forma').click()
  const art=()=>page.locator('.sculpture canvas').evaluate(node=>{
    const data=node.toDataURL()
    return data.slice(Math.floor(data.length/2),Math.floor(data.length/2)+120)
  })
  const original=await art()
  await button('Ruota la forma').click()
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))
  assert.notEqual(await art(),original,'La forma non ruota')
  for(const n of [10,20,5]){
    await page.locator('.time-picker [value="'+n+'"]').check()
    await page.getByLabel('Medita per '+n+' minuti').waitFor()
    assert.equal(await page.locator('.go').getAttribute('href'),'?p=practice&min='+n+'#studio')
  }
  await button('Torna al video').click()
  await film.waitFor()
  assert.equal(await film.getAttribute('src'),null)
  await button('Ricerca rapida').click()
  await page.locator('.quick-search input').fill('libri')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.locator('a:focus').innerText(),'Biblioteca')
  await page.keyboard.press('Escape')
  await button('Menu').click()
  await page.locator('#primary-nav a[href="?p=forum"]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('#primary-nav').waitFor({state:'hidden'})
  await page.getByLabel('Medita per 5 minuti').click()
  await see('05:00')
  stage='timer and phase transitions'
  await page.waitForLoadState('networkidle')
  await page.clock.install()
  await button('Avvia').click()
  await page.clock.fastForward(61000)
  await page.locator('#phase-label').getByText('Listen · Osservare').waitFor()
  await button('Pausa').click()
  const frozen=await page.locator('#clock').innerText()
  await page.clock.fastForward(60000)
  assert.equal(await page.locator('#clock').innerText(),frozen)
  await button('Riprendi').click()
  await page.clock.fastForward(300000)
  await see('00:00')
  await button('Azzera').click()
  for (const n of [10,20,5]){
    await page.locator('[name=duration][value="'+n+'"]').check()
    await see(String(n).padStart(2,'0')+':00')
  }
  await button('Modalità immersiva').click()
  await page.keyboard.press('Escape')
  await button('Modalità immersiva').waitFor()
  await fresh(320)
  stage='responsive public pages'
  for(const path of ['home','practice','evolution','manifesto','journal','lab','research','forum','forum&vista=spazi','library']){
    await visit(path)
    await page.locator('main h1').first().waitFor()
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+path)
    if(path==='evolution')assert.equal(await page.locator('#percorso article').count(),13)
    if(path==='forum&vista=spazi')assert.equal(await page.locator('.boardcard').count(),21)
  }
  stage='community area selection'
  await visit('forum')
  await page.locator('.area-index button').nth(1).click()
  await page.locator('#area-boards a').first().click()
  await page.locator('.scope h2').getByText('Filosofie e tradizioni contemplative').waitFor()
  await visit('library')
  await page.locator('#atlas-query').fill('rumi')
  await see('1 percorsi visibili')
  await button('Attenzione').click()
  await see('0 percorsi visibili')

  stage='historic layouts, quick navigation and CSP'
  await fresh(1280)
  const classic=await page.goto(base+'classic')
  assert.match(classic.headers()['content-security-policy'],/frame-ancestors 'none'/)
  await page.locator('.hero-visual .heroart').waitFor()
  await page.goto(base+'beyond')
  await page.locator('#theme-switch').click()
  assert.equal(await page.locator('html').getAttribute('data-theme'),'light')
  await page.reload()
  await page.locator('html[data-theme=light]').waitFor()
  await page.locator('.orbit-north').focus()
  await see('Una pausa di cinque minuti, senza obiettivi da raggiungere.')
  await page.keyboard.press('Control+k')
  await page.locator('#quick-query').fill('libri')
  await see('1 risultati')
  await page.keyboard.press('Escape')
  await page.goto(base+'index.php?p=home')
  await page.locator('video.home-film').waitFor()
  assert.equal(await page.locator('.orbit-map').count(),0)
  stage='desktop, tablet and phone layouts'
  for(const width of [1440,1141,820,390,320]){
    await page.setViewportSize({width,height:960})
    for(const path of ['home','forum']){
      await page.goto(base+'?p='+path)
      await page.locator(path==='home'?'video.home-film':'.area-index').waitFor()
      await page.evaluate(()=>document.fonts.ready)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+path+' '+width)
      if([1440,390].includes(width)&&process.env.RUNNER_TEMP){
        await page.screenshot({path:process.env.RUNNER_TEMP+'/layouts/'+path+'-'+width+'.png',fullPage:true})
      }
    }
  }
  const first=await fresh()
  await account(users[0])
  stage='private journal, V1 data, export'
  await visit('journal')
  await fill('body','Osservazione privata')
  await button('Presenza').click()
  await button('Salva nota').click()
  await page.locator('.journal-card').filter({hasText:'Osservazione privata'}).waitFor()
  await fill('event','Episodio')
  await button('Salva riflessione').click()
  await see('Fatto osservato: Episodio')
  for(let i=0;i<8;i++)await page.locator('[name=score_'+i+']').selectOption(String(i))
  await button('Salva revisione').click()
  await page.locator('.journal-history tbody tr').waitFor()
  const download=page.waitForEvent('download')
  await button('Esporta diario JSON').click()
  assert.equal((await download).suggestedFilename(),'bliss-journal.json')
  stage='edit, search, delete and practice history'
  const note=page.locator('.journal-card').filter({hasText:'Osservazione privata'})
  await note.locator('summary').click()
  await note.locator('textarea').fill('Modifica privata')
  await note.getByText('Salva modifica').click()
  await see('Modifica privata')
  await page.locator('#storico input[type=search]').fill('Modifica privata')
  await page.locator('#storico button').filter({hasText:'Cerca'}).click()
  await page.waitForURL(/q=Modifica/)
  await see('Modifica privata')
  assert.equal(await page.locator('.journal-card').count(),1)
  page.once('dialog',d=>d.accept())
  await button('Elimina').click()
  await see('Nessuna annotazione trovata.')
  await visit('space')
  await button('Registra sessione').click()
  await page.locator('ol li').filter({hasText:'5 minuti'}).waitFor()
  stage='create thread'
  await visit('forum')
  await page.getByRole('link',{name:'Nuova discussione'}).click()
  await fill('title','Titolo '+suffix)
  await fill('body','Messaggio iniziale di prova')
  await button('Anteprima').click()
  await page.locator('.compose-preview').getByText('Titolo '+suffix).waitFor()
  await button('Torna alla modifica').click()
  await button('Pubblica discussione').click()
  await page.waitForURL(/p=topic/)
  await see('Messaggio iniziale di prova')
  const thread=page.url()
  const id=Number(new URL(thread).searchParams.get('id'))
  assert.ok(Number.isSafeInteger(id)&&id>0)
  const second=await fresh()
  await account(users[1])
  stage='another account'
  await visit('journal')
  await see('Non hai ancora salvato una nota.')
  await visit('admin')
  await see('Accesso riservato')
  stage='search, reply and report'
  await visit('forum&ordine=aperte')
  await fill('q',suffix)
  await button('Cerca').click()
  await page.locator('.topicrow h2 a').first().click()
  const reply=page.locator('.reader #rispondi textarea')
  await reply.fill('La risposta di prova')
  await page.keyboard.press('Escape')
  await page.locator('.reader').waitFor({state:'detached'})
  await page.locator('.topicrow h2 a').first().click()
  await reply.waitFor()
  assert.equal(await reply.inputValue(),'La risposta di prova')
  await button('Pubblica risposta').click()
  await see('La risposta di prova')
  await page.getByText('Segnala discussione').click()
  await fill('reason','Segnalazione di prova')
  await button('Invia segnalazione').click()
  await see('Segnalazione inviata.')
  await visit('forum&vista=mie')
  await page.locator('.topicrow').filter({hasText:'Titolo '+suffix}).waitFor()

  stage='reply permalinks and pagination'
  const replyId=sql("insert into replies(topic_id,user_id,body) select "+id+",id,'Pagina '||n from profiles cross join generate_series(1,16) n where name='"+users[0].name+"' order by n returning id")
    .split('\n').filter(x=>/^\d+$/.test(x)).at(-1)
  await visit('topic&id='+id+'&risposta='+replyId+'#risposta-'+replyId)
  await see('Pagina 16')
  await see('2 / 2')
  await page.getByText('← Indietro').click()
  await see('La risposta di prova')
  await page.getByText('Vai all’ultima risposta ↓').click()
  await see('Pagina 16')
  stage='founder and moderation'
  sql("update profiles set role='founder' where name='"+users[0].name+"'")
  page=first
  await visit('admin')
  await see('Administration')
  await visit('admin&tab=reports')
  await button('Segna risolta').first().click()
  await page.locator('article').filter({hasText:'Risolta'}).waitFor()
  await page.goto(thread)
  await page.locator('.post').filter({hasText:'La risposta di prova'}).getByText('Nascondi risposta').click()
  await see('Risposta nascosta')
  await button('Chiudi').click()
  await see('Sola lettura')
  page=second
  await page.goto(thread)
  await see('Sola lettura')
  assert.equal(await page.locator('.post:not(.original)').count(),15)
  assert.equal(await page.getByText('La risposta di prova').count(),0)
  page=first
  stage='board creation, assignments and archive'
  await visit('admin&tab=boards')
  const create=page.locator('.boardedit').last()
  await create.locator('summary').click()
  await create.locator('[name=name]').fill('Prova '+suffix)
  await create.locator('[name=mods]').selectOption({label:users[0].name})
  await create.getByText('Salva board').click()
  await see('Prova '+suffix)
  await visit('forum&vista=spazi')
  await see('Referenti · '+users[0].name)
  await visit('admin&tab=boards')
  const board=page.locator('.boardedit').filter({hasText:'Prova '+suffix}).first()
  await board.locator('summary').click()
  await board.getByText('Archivia',{exact:true}).click()
  await board.getByText('Riattiva').waitFor()
  await visit('forum&board='+encodeURIComponent('Prova '+suffix))
  await see('Spazio archiviato. Puoi leggere le discussioni esistenti.')
  stage='role, suspension and audit'
  await visit('admin&tab=users')
  const row=page.locator('article.manage').filter({hasText:users[1].name})
  await row.locator('select').selectOption('moderator')
  await row.getByText('Salva ruolo').click()
  await row.locator('small').filter({hasText:'moderator'}).waitFor()
  await row.getByText('Sospendi').click()
  await row.getByText('Riattiva').waitFor()
  page=second
  await visit('journal')
  await see('Account sospeso.')
  page=first
  await visit('admin&tab=security')
  await fill('pattern','provaextra')
  await button('Aggiungi').click()
  await page.locator('article').filter({hasText:'provaextra'}).waitFor()
  await visit('admin&tab=logs')
  await page.locator('article').filter({hasText:'reserved_add'}).waitFor()
  await button('Esci').click()
  await page.waitForURL(/p=home/)
  await account(users[0],false)
  assert.deepEqual(errors,[])
  console.log('Passed browser flows')
} catch(error){
  const alert=await page?.locator('[role=alert]').allTextContents().catch(()=>[])
  const summary=[stage,error.message.slice(0,500),...alert,...errors].join(' — ').replace(/[\r\n]/g,' ')
  console.error('::error::'+summary)
  process.exitCode=1
} finally {
  await browser.close()
}
