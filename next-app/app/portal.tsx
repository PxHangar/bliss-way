import {useEffect,useRef,useState,type ReactNode} from 'react'
import {authLink,link,normalize,type Query} from './routes'
import {Badge,staff,type Role,type Space,type Viewer} from './shared'

import type {Card} from './forum-data'

const icons={
'feed':'M4 4h16v12H9l-5 4z M8 8h8 M8 12h5',
        'spaces':'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
        'mine':'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',
        'search':'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M16 16l5 5',
        'plus':'M12 4v16 M4 12h16',
        'pin':'M14 3l7 7-3 1-4 4v4l-9-9h4l4-4z M9 15l-6 6',
        'lock':'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
        'reply':'M20.5 11.5a8.5 8.5 0 0 1-12 7.7L3 21l1.6-5.3a8.5 8.5 0 1 1 15.9-4.2z',
        'dense':'M3 5h18 M3 12h18 M3 19h18',
        'cards':'M3 3h18v7H3z M3 14h18v7H3z',
        'practice':'M4 12a8 8 0 1 0 8-8 M12 1v6 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
        'diary':'M5 20V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12v-4 M9 8h6',
        'next':'M5 12h14 M13 6l6 6-6 6',
        'pulse':'M2 12h4l3-7 5 14 3-7h5',
        'back':'M20 12H4 M10 6l-6 6 6 6',
        'link':'M10 14l4-4 M9 7l2-2a5.65 5.65 0 0 1 8 8l-2 2 M15 17l-2 2a5.65 5.65 0 0 1-8-8l2-2',
}
export function Icon({name}:{name:keyof typeof icons}){
  return <svg className="portal-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>
}
export function Author({id,name,role}:{id:string;name:string;role:Role}){
  return <span className="byline">
    <span className={'avatar tone-'+(parseInt(id.slice(-6),16)%6)} aria-hidden="true">{name[0]}</span>
    <span>{name}<Badge role={role}/></span>
  </span>
}
export const canPost=(me:Viewer,b:Space)=>!!me && b.active && (b.post_access==='member'||staff(me))
export const forum=(params:Query={},anchor='')=>link({p:'forum',...params},anchor)
export const tone=(areas:string[],area:string)=>'tone-'+(areas.indexOf(area)%6)
export const areasOf=(boards:Space[])=>Array.from(new Set(boards.map(b=>b.area)))

export function Category({areas,area,name}:{areas:string[];area:string;name:string}){
  return <a className={'category '+tone(areas,area)} href={forum({board:name})}>{name}</a>
}
type HeadingProps={
  q:Query;me:Viewer;params?:Query;open?:()=>void
  boards:Space[];topics?:Card[];stats?:ReactNode
}

function Horizon(){
  return <svg className="portal-horizon" viewBox="0 0 640 164" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="tide" x1="0" x2="1" y1="0" y2="0">
        <stop stopColor="#9890ff" stopOpacity="0"/>
        <stop offset=".22" stopColor="#ab93f7"/>
        <stop offset=".48" stopColor="#ffc28b"/>
        <stop offset=".65" stopColor="#ff735a"/>
        <stop offset="1" stopColor="#a489ff" stopOpacity="0"/>
      </linearGradient>
      <radialGradient id="corona">
        <stop stopColor="#ff762b" stopOpacity=".9"/>
        <stop offset=".18" stopColor="#ff6041" stopOpacity=".46"/>
        <stop offset="1" stopColor="#ff6245" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="296" cy="68" r="115" fill="url(#corona)"/>
    <circle cx="296" cy="68" r="52" stroke="#ffa08c" strokeOpacity=".7"/>
    <circle cx="296" cy="68" r="63" stroke="#ff9d87" strokeOpacity=".25"/>
    <circle cx="296" cy="68" r="12" fill="#ffddab"/>
    <g stroke="url(#tide)" strokeWidth=".85">
      {Array.from({length:29},(_,i)=><path key={i} d={
        'M0 '+(99-i*1.6)+' C116 '+(4+i*4.4)+' 182 '+(161-i*3.4)+' 298 '+(98+i*1.6)+
        ' S420 '+(-63+i*7.7)+' 520 '+(88-i*1.15)+' S640 131 675 55'
      }/>)}
    </g>
  </svg>
}

export function Heading({q,me,params={},open,boards,topics=[],stats}:HeadingProps){
  const thread=q.p==='topic'
  const input=useRef<HTMLInputElement>(null)
  const form=useRef<HTMLFormElement>(null)
  const [term,setTerm]=useState(thread?'':q.q||'')
  const [suggest,setSuggest]=useState(false)
  const search=normalize(term.trim())
  const matches=(value:string)=>normalize(value).includes(search)
  const spaces=suggest&&search&&!params.board&&params.vista!=='mie'
    ?boards.filter(b=>matches(b.name)||matches(b.area)).slice(0,3):[]
  const discussions=suggest&&search?topics.filter(t=>matches(t.title)).slice(0,3):[]
  const show=spaces.length+discussions.length>0

  useEffect(()=>{
    function focusSearch(e:KeyboardEvent){
      if(e.key!=='/'||e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return
      if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return
      if(document.querySelector('dialog[open]'))return
      e.preventDefault()
      input.current?.focus()
      input.current?.select()
    }
    function outside(e:Event){
      if(e.target instanceof Node&&!form.current?.contains(e.target))setSuggest(false)
    }
    document.addEventListener('keydown',focusSearch)
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    return ()=>{
      document.removeEventListener('keydown',focusSearch)
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
    }
  },[])
  const hint=params.vista==='spazi'?'Cerca uno spazio':params.vista==='mie'?'Cerca tra le mie':
    params.board?'Cerca nello spazio':params.area?'Cerca nell’area':'Cerca temi e spazi'
  const label=params.vista==='spazi'?hint:'Cerca per titolo, testo, autore o spazio'
  return <div className="portal-head" id="elenco">
    <Horizon/>
    <div className="portal-name">
      {thread?<a href="?p=forum" className="portal-title">Community<span>.</span></a>:<h1 className="portal-title">Community<span>.</span></h1>}
      {stats}
    </div>
    <form className="portal-search" ref={form} method="get" action="#elenco" role="search"
      onKeyDown={e=>{
        if(!show||e.nativeEvent.isComposing)return
        if(e.key==='Escape'){
          e.preventDefault()
          input.current?.focus()
          setSuggest(false)
          return
        }
        if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return
        e.preventDefault()
        const items=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('#query,.quick-matches a,.quick-matches button'))
        const index=items.indexOf(e.target as HTMLElement)
        items[(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus()
      }}>
      <input type="hidden" name="p" value="forum"/>
      {Object.entries(params).map(([k,v])=>v&&<input type="hidden" key={k} name={k} value={v}/>)}
      <label htmlFor="query" className="sr-only">{label}</label>
      <input ref={input} aria-keyshortcuts="/" id="query" type="search" name="q" value={term} maxLength={100}
        onFocus={()=>setSuggest(true)} onChange={e=>{setTerm(e.target.value);setSuggest(true)}}
        autoComplete="off" placeholder={hint} title={label}/>
      <kbd aria-hidden="true">/</kbd>
      <button type="submit" className="search-submit" aria-label="Cerca"><Icon name="search"/></button>
      <span className="sr-only" role="status">{show?'Suggerimenti disponibili. Usa le frecce o premi Invio per cercare.':''}</span>
      {show&&<div className="quick-matches">
        {spaces.length>0&&<strong>Spazi</strong>}
        {spaces.map(b=><a key={b.id} href={forum({board:b.name})}><Icon name="spaces"/>{b.name}</a>)}
        {discussions.length>0&&<strong>Discussioni in questa pagina</strong>}
        {discussions.map(t=><a key={t.id} href={'?p=topic&id='+t.id}><Icon name="reply"/>{t.title}</a>)}
        <button type="submit">Mostra tutti i risultati <Icon name="next"/></button>
      </div>}
    </form>
    {open?<a className="btn" href="#nuova" aria-label="Nuova discussione" aria-haspopup="dialog" onClick={e=>{e.preventDefault();open()}}>
      <Icon name="plus"/><span>Nuova <span className="wide">discussione</span></span></a>:
      !me?<a className="btn" href={authLink(q)}><span>Accedi<span className="wide"> e partecipa</span></span> <span className="arrow ne" aria-hidden="true"/></a>:
      thread?<a className="outline" href="#risposte">Risposte ↓</a>:null}
  </div>
}


export function PortalNav({boards,view='',area='',me}:{boards:Space[];view?:string;area?:string;me:Viewer}){
  const areas=areasOf(boards)
  const details=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    const small=matchMedia('(max-width: 1000px)')
    function sync(){if(details.current)details.current.open=!small.matches}
    sync();small.addEventListener('change',sync)
    return ()=>small.removeEventListener('change',sync)
  },[])
  return <div className="portal-nav">
    <nav className="sections" aria-label="Viste della community">
      <a href="?p=forum" aria-current={view==='feed'?'page':undefined}><Icon name="feed"/>Bacheca</a>
      <a href="?p=forum&vista=spazi" aria-current={view==='spazi'?'page':undefined}><Icon name="spaces"/>Spazi <span className="count">{boards.length}</span></a>
      {me&&<a href="?p=forum&vista=mie" aria-label="Le mie conversazioni" aria-current={view==='mie'?'page':undefined}>
        <Icon name="mine"/><span>Le mie<span className="wide"> conversazioni</span></span></a>}
    </nav>
    {!!areas.length&&<details className="areas" ref={details}>
      <summary>Aree<span className="wide"> tematiche</span></summary>
      <nav aria-label="Aree tematiche">{areas.map(key=>
        <a key={key} href={forum({vista:view==='spazi'?'spazi':'',area:key})} aria-current={area===key?'page':undefined}>
          <span className={'area-mark '+tone(areas,key)} aria-hidden="true"/>{key}
        </a>)}</nav>
    </details>}
    <nav className="personal" aria-label="Pratica personale">
      <span className="kicker">La tua pratica</span>
      <a href="?p=practice"><Icon name="practice"/>Meditazione</a>
      <a href="?p=journal"><Icon name="diary"/>Diario privato</a>
    </nav>
  </div>
}

export function Unavailable({name}:{name:string}){
  return <><h1>{name} non disponibile</h1><a href="?p=forum">Torna alla community</a></>
}
