// Read-only smoke test of the public app. Emit only known checks and error codes.
// Never authenticate, capture content or record browser storage.
import {chromium} from 'playwright'

const origin=process.argv.includes('--production')?'https://www.blissway.it/':'https://blissway-git-migration-nextjs-pxh-angar.vercel.app/'
const browser=await chromium.launch()
const signals=new Set()
try{
  const page=await browser.newPage({reducedMotion:'reduce'})
  const resources=['community_spaces','forum_page','boards','topics','replies','community_feed']
  page.on('pageerror',()=>signals.add('runtime-error'))
  page.on('requestfailed',r=>{
    const route=new URL(r.url()).pathname.split('/').pop()
    if(resources.includes(route))signals.add(route+'-unreachable')
  })
  const pending=[]
  page.on('response',resp=>{
    const route=new URL(resp.url()).pathname.split('/').pop()
    if(!resources.includes(route))return
    const code=route+'-'+resp.status()
    signals.add(code)
    if(!resp.ok())pending.push(resp.json().then(body=>{
      if(/^(PGRST[0-9]{3}|[0-9A-Z]{5})$/.test(body?.code))signals.add(code+'-'+body.code)
    }).catch(()=>{}))
  })
  for(const [label,path] of [['feed','?p=forum'],['spaces','?p=forum&vista=spazi']]){
    try{
      const response=await page.goto(origin+path,{timeout:20000})
      const current=new URL(page.url())
      if(!process.argv.includes('--production')&&current.hostname==='vercel.com'&&/^\/(login|sso|auth)(\/|$)/.test(current.pathname)){
        signals.add(label+'-vercel-login')
        continue
      }
      if(current.origin!==new URL(origin).origin){signals.add(label+'-redirect');continue}
      if(!response?.ok()){signals.add(label+'-http-'+response?.status());continue}
      await page.locator('.portal,main [role=alert],main .notice').first().waitFor({timeout:15000}).catch(()=>{})
      if(await page.locator('.portal').count()){
        if(label==='feed'){
          const updated=await page.locator('.site-header svg.mark').isVisible()&&await page.locator('.portal-stats').isVisible()
          signals.add(updated?'community-new-design':'community-previous-design')
        }
        const rendered=await page.locator(label==='feed'?'.topics,.empty,.area-index':'.boardcard').count()
        signals.add(label+(rendered?'-ready':'-empty'))
      } else if(await page.locator('main [role=alert]').count())signals.add(label+'-error')
      else if(await page.locator('main .notice').count())signals.add(label+'-configuration')
      else signals.add(label+'-unavailable')
    } catch { signals.add(label+'-unreachable') }
  }
  if(signals.has('feed-ready')){
    try{
      await page.goto(origin+'?p=home',{timeout:20000})
      if(new URL(page.url()).origin===new URL(origin).origin){
        await page.locator('video.home-film, .sculpture.drawn canvas').first().waitFor({timeout:8000})
        if(await page.locator('video.home-film[poster]').isVisible())signals.add('home-film')
        const picker=await page.locator('.time-picker input').count()
        const updated=picker===3&&await page.locator('.site-header svg.mark').isVisible()
        signals.add(updated?'home-new-design':'home-previous-design')
        const footer=await page.locator('footer').first().innerText({timeout:3000})
        if(/Progetto contemplativo indipendente/i.test(footer)){
          signals.add(/versione pilota/i.test(footer)?'footer-previous':'footer-updated')
        }
      }
    } catch { signals.add('home-unavailable') }
  }
  await Promise.all(pending)
} finally {
  await browser.close()
}
console.log('summary='+Array.from(signals).join(' '))
if(signals.has('feed-vercel-login')&&signals.has('spaces-vercel-login')){
  console.error('::warning::Vercel login required. Public preview check skipped. See isolated browser tests.')
} else if(!signals.has('feed-ready')||!signals.has('spaces-ready')||signals.has('runtime-error'))process.exitCode=1
