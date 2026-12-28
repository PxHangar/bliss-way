import {useEffect,useLayoutEffect,useRef,useState,type MouseEvent} from 'react'
import {numberOf} from './routes'
import {Icon} from './portal'
import type {Viewer} from './shared'
import Thread from './thread'

// Only keep reply drafts in this feed, which is remounted when the viewer changes.
export function useReader(me:Viewer){
  const [url,setUrl]=useState<URL|null>(null)
  const drafts=useRef(new Map<string,string>())
  const last=useRef<URL|null>(null)
  useEffect(()=>{
    function navigate(event:PopStateEvent){
      setUrl(event.state?.blissReader ? last.current : null)
    }
    window.addEventListener('popstate',navigate)
    return ()=>window.removeEventListener('popstate',navigate)
  },[])

  function open(event:MouseEvent<HTMLElement>){
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
    if(!(event.target instanceof Element)||!window.HTMLDialogElement)return
    const a=event.target.closest<HTMLAnchorElement>('a[data-read]')
    if(!a)return
    const target=new URL(a.href)
    if(target.origin!==location.origin||target.searchParams.get('p')!=='topic'||!numberOf(target.searchParams.get('id')??''))return
    event.preventDefault()
    last.current=target
    if(!history.state?.blissReader){
      try{history.pushState({blissReader:true},'')}catch{}
    }
    setUrl(target)
  }
  function close(){
    setUrl(null)
    if(history.state?.blissReader)history.back()
  }
  const panel=url?<ReadingPanel url={url} me={me} close={close} drafts={drafts.current}/>:null
  return {open,panel}
}

type PanelProps={url:URL;me:Viewer;close:()=>void;drafts:Map<string,string>}

function ReadingPanel({url,me,close,drafts}:PanelProps){
  const ref=useRef<HTMLDialogElement>(null)
  const q=Object.fromEntries(url.searchParams)
  useLayoutEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog ref={ref} className="reader" aria-label="Lettura della discussione"
    onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===e.currentTarget&&e.clientX<e.currentTarget.getBoundingClientRect().left)close()}}>
    <header className="reader-bar">
      <button type="button" className="close-reader" onClick={close}><Icon name="back"/>Indietro</button>
      <a className="open-page" href={url.search+url.hash}>Pagina intera <span className="arrow ne" aria-hidden="true"/></a>
    </header>
    <div className="reader-content">
      <Thread q={q} me={me} panel={{anchor:url.hash.slice(1),drafts}}/>
    </div>
  </dialog>
}
