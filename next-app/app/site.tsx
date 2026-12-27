'use client'

import {useEffect,useRef,useState} from 'react'
import {Auth,useViewer} from './auth'
import {Home,Manifesto,Evolution} from './editorial'
import {Library,Research,Lab} from './knowledge'
import Meditation from './meditation'
import {Journal,Personal} from './journal'
import Community from './community'
import Administration from './admin'
import {authLink,normalize,titles,type Query} from './routes'
import {Badge,configured,db,staff,type Viewer} from './shared'

function Brand(){
  return <a className="brand" href="?p=home" aria-label="Bliss Way, home">
    <img className="mark" src="/assets/symbol.svg" width="80" height="64" alt=""/>
    <span>Bliss Way</span>
  </a>
}

function Header({q,me,pending}:{q:Query;me:Viewer;pending:boolean}){
  const [mobile,setMobile]=useState(false)
  const [open,setOpen]=useState(false)
  const [term,setTerm]=useState('')
  const more=useRef<HTMLDetailsElement>(null)
  const toggle=useRef<HTMLButtonElement>(null)
  const quick=useRef<HTMLDialogElement>(null)
  function showSearch(){setTerm('');quick.current?.showModal();quick.current?.querySelector('input')?.focus()}
  useEffect(()=>{
    const compact=matchMedia('(max-width:1140px)')
    function sync(){setMobile(compact.matches);setOpen(false)}
    function escape(e:KeyboardEvent){
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
        e.preventDefault();showSearch()
      }
      if(e.key!=='Escape') return
      if(more.current?.open){more.current.open=false;more.current.querySelector('summary')?.focus()}
      else if(compact.matches&&toggle.current?.getAttribute('aria-expanded')==='true'){setOpen(false);toggle.current.focus()}
    }
    function outside(e:Event){
      if(!(e.target instanceof Element))return
      if(more.current&&!more.current.contains(e.target))more.current.open=false
      if(!e.target.closest('.site-header'))setOpen(false)
    }
    sync()
    compact.addEventListener('change',sync)
    document.addEventListener('keydown',escape)
    document.addEventListener('click',outside)
    document.addEventListener('focusin',outside)
    return ()=>{
      compact.removeEventListener('change',sync)
      document.removeEventListener('keydown',escape)
      document.removeEventListener('click',outside)
      document.removeEventListener('focusin',outside)
    }
  },[])
  const nav=(p:string)=><a key={p} href={'?p='+p} aria-current={q.p===p||(p==='forum'&&q.p==='topic')?'page':undefined}>{titles.get(p)}</a>
  const results=[...titles.keys()].slice(0,10).filter(p=>normalize(titles.get(p)+' '+p).includes(normalize(term.trim())))
  return <>
    <a className="skip-link" href="#main-content">Vai al contenuto</a>
    <header className="site-header"><div className="wrap header-inner">
      <Brand/>
      <button type="button" ref={toggle} className="menu-toggle outline" aria-controls="primary-nav" aria-expanded={open} hidden={!mobile} onClick={()=>setOpen(!open)}>{open?'Chiudi':'Menu'}</button>
      <nav id="primary-nav" aria-label="Navigazione principale" hidden={mobile&&!open}>
        {['home','practice','evolution','journal','forum'].map(nav)}
        <details ref={more} className="more-nav">
          <summary>Esplora</summary>
          <div>{['manifesto','library','lab','research','space'].map(nav)}
            <button type="button" className="password-toggle" onClick={showSearch}>Cerca · Ctrl K</button>
          </div>
        </details>
        <div className="account-tools">
          {me ? <>
            <a className="account-name" href="?p=space"><span>{me.name}</span><Badge role={me.role}/></a>
            {staff(me)&&<a href="?p=admin" aria-current={q.p==='admin'?'page':undefined}>Gestione</a>}
            <form className="inline" method="post" onSubmit={async e=>{
              e.preventDefault()
              const {error}=await db().auth.signOut({scope:'local'})
              if(error) window.alert('Uscita non riuscita. Riprova.')
              else location.replace('?p=home')
            }}><button>Esci</button></form>
          </> : !pending && <>
            <a href={authLink(q)} aria-current={q.p==='login'?'page':undefined}>Accedi</a>
            <a className="btn" href={authLink(q,'register')}>Registrati <span className="arrow ne" aria-hidden="true"/></a>
          </>}
        </div>
      </nav>
    </div></header>
    <dialog ref={quick} aria-label="Ricerca rapida">
      <label>Cerca<input type="search" value={term} onChange={e=>setTerm(e.target.value)}
        onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();quick.current?.querySelector('a')?.focus()}}}/></label>
      <span role="status">{results.length} risultati</span>
      <nav className="index-links">{results.map(nav)}</nav>
      <button className="outline" onClick={()=>quick.current?.close()}>Chiudi</button>
    </dialog>
  </>
}

function Content({q,me,title}:{q:Query;me:Viewer;title:string}) {
  switch(q.p){
    case 'home': return <Home/>
    case 'manifesto': return <Manifesto/>
    case 'evolution': return <Evolution/>
    case 'practice': return <Meditation q={q} me={me}/>
    case 'library': return <Library/>
    case 'research': return <Research/>
    case 'lab': return <Lab me={me}/>
    case 'journal': return <Journal me={me} q={q}/>
    case 'space': return <Personal me={me}/>
    case 'admin': return me && staff(me)?<Administration me={me} q={q}/>:<h1>Accesso riservato</h1>
    case 'forum':case 'topic': return <Community q={q} me={me}/>
    case 'login':case 'register':case 'recovery':case 'password':return <Auth q={q} me={me} title={title}/>
    default:return <h1>Pagina non disponibile</h1>
  }
}

export default function Site({query}:{query:Query}){
  const q={...query,p:query.p||'home'}
  const {me,pending,problem}=useViewer()
  const title=titles.get(q.p)??'Pagina non disponibile'
  const forum=['forum','topic'].includes(q.p)
  const dynamic=forum||['journal','admin','space','password'].includes(q.p)
  return <>
    <Header q={q} me={me} pending={pending}/>
    <main id="main-content" tabIndex={-1} className={'wrap '+(q.p==='home'?'home':forum?'community':'')}>
      {q.p!=='home'&&!forum&&<nav className="breadcrumb" aria-label="Percorso">
        <a href="?p=home">Home</a><span aria-current="page">{title}</span>
      </nav>}
      {!configured&&['login','register','recovery','password'].includes(q.p)&&<p className="notice">Configurazione Supabase mancante.</p>}
      {problem&&<p className="notice error" role="alert">{problem}</p>}
      {dynamic&&pending?<p role="status">Caricamento…</p>:
        <Content key={dynamic?me?.id+':'+me?.role:q.p} q={q} me={me} title={title}/>}
    </main>
    <footer><div className="wrap"><Brand/>
      <span>Progetto contemplativo indipendente · Versione pilota</span>
      <nav aria-label="Piè di pagina"><a href="?p=manifesto">Manifesto</a><a href="?p=forum">Community</a><a href="?p=research">Ricerca</a><a href="#main-content">Torna su ↑</a></nav>
    </div></footer>
  </>
}
