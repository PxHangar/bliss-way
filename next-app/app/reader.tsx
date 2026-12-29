import {useEffect,useLayoutEffect,useRef,useState,type MouseEvent} from 'react'
import {numberOf} from './routes'
import {Icon} from './portal'
import type {Viewer} from './shared'
import Thread from './thread'

// Only keep reply drafts in this feed, which is remounted when the viewer changes.
export function useReader(me:Viewer,topics:{id:number}[]){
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

  function select(target:URL){
    last.current=target
    setUrl(target)
  }
  function open(event:MouseEvent<HTMLElement>){
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
    if(!(event.target instanceof Element)||!window.HTMLDialogElement)return
    const a=event.target.closest<HTMLAnchorElement>('a[data-read]')
    if(!a)return
    const target=new URL(a.href)
    if(target.origin!==location.origin||target.searchParams.get('p')!=='topic'||!numberOf(target.searchParams.get('id')??''))return
    event.preventDefault()
    if(!history.state?.blissReader){
      try{history.pushState({blissReader:true},'')}catch{}
    }
    select(target)
  }
  function close(){
    setUrl(null)
    if(history.state?.blissReader)history.back()
  }
  const panel=url?<ReadingPanel url={url} me={me} close={close} drafts={drafts.current}
    topics={topics} select={select}/>:null
  return {open,panel}
}

type PanelProps={
  url:URL;me:Viewer;close:()=>void;drafts:Map<string,string>
  topics:{id:number}[];select:(url:URL)=>void
}

function ReadingPanel({url,me,close,drafts,topics,select}:PanelProps){
  const ref=useRef<HTMLDialogElement>(null)
  const q=Object.fromEntries(url.searchParams)
  const index=topics.findIndex(t=>t.id===numberOf(q.id))
  function move(to:number){
    const topic=topics[to]
    if(topic)select(new URL('?p=topic&id='+topic.id,url))
  }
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
      {index>=0&&topics.length>1&&<div className="reader-step" role="group" aria-label="Discussioni in questa pagina">
        <button type="button" className="prev-topic" aria-label="Discussione precedente"
          disabled={index===0} onClick={()=>move(index-1)}><Icon name="back"/></button>
        <span aria-live="polite" aria-atomic="true">{index+1} / {topics.length}</span>
        <button type="button" className="next-topic" aria-label="Discussione successiva"
          disabled={index===topics.length-1} onClick={()=>move(index+1)}><Icon name="next"/></button>
      </div>}
      <a className="open-page" aria-label="Pagina intera" href={url.search+url.hash}><span>Pagina intera</span> <span className="arrow ne" aria-hidden="true"/></a>
    </header>
    <div className="reader-content" key={url.href}>
      <Thread q={q} me={me} panel={{anchor:url.hash.slice(1),drafts}}/>
    </div>
  </dialog>
}
