'use client'

import {useEffect,useRef,useState,type ReactNode} from 'react'
import {useViewer} from './auth'
import {Badge,db,staff} from './shared'

const shortcuts=[
  ['practice&duration=5','Una pausa di 5 minuti','meditazione presenza timer'],
  ['practice','Meditazione','pratica studio timer'],['library','Atlante','libri filosofia conoscenza'],
  ['journal','Diario','scrivere riflessione'],['lab','Laboratorio','esperimenti osservazione'],
  ['forum','Community','forum dialogo discussioni'],['research','Ricerca','scienza studi evidenze'],
  ['space','Il mio spazio','storico personale'],['manifesto','Manifesto','principi identità']
]

// The two historic home pages share the original header structure. All
// destinations use the current application and the same Supabase identity.
export default function OriginalHome({beyond=false,children}:{beyond?:boolean;children:ReactNode}){
  const {me,pending}=useViewer()
  const [mobile,setMobile]=useState(false),[expanded,setExpanded]=useState(false)
  const toggle=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    const mq=matchMedia('(max-width:760px)')
    const sync=()=>{setMobile(mq.matches);setExpanded(false)}
    function escape(e:KeyboardEvent){
      if(e.key==='Escape'&&mq.matches&&toggle.current?.getAttribute('aria-expanded')==='true'){
        setExpanded(false);toggle.current.focus()
      }
    }
    sync()
    mq.addEventListener('change',sync)
    document.addEventListener('keydown',escape)
    return ()=>{mq.removeEventListener('change',sync);document.removeEventListener('keydown',escape)}
  },[])
  const nav={home:'Home',manifesto:'Manifesto',practice:'Meditation',library:beyond?'Atlas':'Library',lab:'Lab',journal:'Journal',forum:'Community',research:'Research'}
  return <>
    <a className="skip-link" href="#main-content">Vai al contenuto</a>
    <header className="site-header">
      <div className="header-top">
        <a className="brand" href="/?p=home" aria-label="Bliss Way, homepage">
          <img src={beyond?'/assets/emergence.svg':'/assets/symbol-classic.svg'} alt=""/>
          <span className="brand-copy">
            {beyond?<picture><img className="wordmark" src="/assets/wordmark-light.svg" alt="BLISS WAY"/></picture>:<strong>BLISS WAY</strong>}
            <span>{beyond?'RICERCA · PRATICA · CONOSCENZA':'THE ART OF CONSCIOUS LIVING'}</span>
          </span>
        </a>
        <div className="account-tools">
          {me?<>
            <span className="account-name">{me.name} <Badge role={me.role}/></span>
            {beyond&&<a className="outline" href="/?p=space">Il mio spazio</a>}
            {staff(me)&&<a className="outline" href="/?p=admin">Administration</a>}
            <form className="inline" method="post" onSubmit={async e=>{
              e.preventDefault()
              const {error}=await db().auth.signOut({scope:'local'})
              if(!error)location.replace('/')
              else alert('Uscita non riuscita. Riprova.')
            }}><button>Esci</button></form>
          </>:!pending&&<><a className="outline" href="/?p=login">Accedi</a><a className="btn" href="/?p=register">Registrati</a></>}
        </div>
        {beyond&&<>
          <button type="button" id="quick-open" className="outline" hidden>Cerca / Ctrl K</button>
          <button type="button" id="theme-switch" className="outline" hidden aria-pressed="false">Tema chiaro</button>
        </>}
        <button ref={toggle} type="button" className="menu-toggle" aria-controls="primary-nav" aria-expanded={expanded} hidden={!mobile} onClick={()=>setExpanded(!expanded)}>Menu</button>
      </div>
      <nav id="primary-nav" aria-label="Navigazione principale" hidden={mobile&&!expanded}>
        {Object.entries(nav).map(([k,label])=><a key={k} href={'/?p='+k} aria-current={k==='home'?'page':undefined}>{label}</a>)}
      </nav>
    </header>
    {beyond&&<dialog id="quick-dialog" aria-labelledby="quick-title">
      <div className="quick-head"><h2 id="quick-title">Dove vuoi andare?</h2><button type="button" id="quick-close" className="outline">Chiudi</button></div>
      <label htmlFor="quick-query">Cerca una funzione o una sezione</label>
      <input id="quick-query" type="search" autoComplete="off"/><p id="quick-count" role="status"/>
      <div id="quick-results">{shortcuts.map(([route,title,keywords])=><a key={route} href={'/?p='+route} data-keywords={keywords}>{title} <span aria-hidden="true">↗</span></a>)}</div>
    </dialog>}
    <main id="main-content" tabIndex={-1}>{children}</main>
    <footer><strong>BLISS WAY</strong><p>Progetto contemplativo indipendente · Versione locale {beyond?'1.0.0-beta.5':'0.5.0'}</p>
      <nav><a href="/?p=manifesto">Manifesto</a><a href="/?p=forum">Community</a><a href="/?p=research">Research</a></nav>
    </footer>
    {beyond&&<nav className="mobile-dock" aria-label="Accesso rapido">
      {[['home','⌂','Home'],['practice','◉','Pratica'],['library','◇','Atlante'],['journal','≡','Diario'],['space','↗','Spazio']].map(([p,icon,title])=>
        <a key={p} href={'/?p='+p} aria-current={p==='home'?'page':undefined}><span aria-hidden="true">{icon}</span>{title}</a>)}
    </nav>}
  </>
}
