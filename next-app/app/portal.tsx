import {useEffect,useRef} from 'react'
import {authLink,link,type Query} from './routes'
import {Badge,staff,type Role,type Space,type Viewer} from './shared'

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
export function Heading({q,me,params={},open}:{q:Query;me:Viewer;params?:Query;open?:()=>void}){
  const thread=q.p==='topic'
  const input=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    function focusSearch(e:KeyboardEvent){
      if(e.key!=='/'||e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return
      if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return
      if(document.querySelector('dialog[open]'))return
      e.preventDefault()
      input.current?.focus()
      input.current?.select()
    }
    document.addEventListener('keydown',focusSearch)
    return ()=>document.removeEventListener('keydown',focusSearch)
  },[])
  const hint=params.vista==='spazi'?'Cerca uno spazio':params.vista==='mie'?'Cerca tra le tue conversazioni':
    params.board?'Cerca nello spazio':params.area?'Cerca nell’area':'Cerca nella community'
  const label=params.vista==='spazi'?hint:'Cerca per titolo, testo, autore o spazio'
  return <div className="portal-head" id="elenco">
    {thread?<a href="?p=forum" className="portal-title">Community<span>.</span></a>:<h1 className="portal-title">Community<span>.</span></h1>}
    <form className="portal-search" method="get" action="#elenco" role="search">
      <input type="hidden" name="p" value="forum"/>
      {Object.entries(params).map(([k,v])=>v&&<input type="hidden" key={k} name={k} value={v}/>)}
      <label htmlFor="query" className="sr-only">{label}</label>
      <input ref={input} aria-keyshortcuts="/" id="query" type="search" name="q" defaultValue={thread?'':q.q} maxLength={100} placeholder={hint} title={label}/>
      <kbd aria-hidden="true">/</kbd>
      <button type="submit" aria-label="Cerca"><Icon name="search"/></button>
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
