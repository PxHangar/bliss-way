import {threadBoards} from './forum-data'
import {Fragment,useEffect,useRef,useState,type MouseEvent} from 'react'
import {authLink,numberOf,type Query} from './routes'
import {check,db,field,Loading,Pages,staff,useAction,useLoad,when,type Role,type Viewer} from './shared'
import {areasOf,Author,canPost,Category,Heading,Icon,PortalNav,Unavailable} from './portal'

type Post={id:number;user_id:string;profiles:{name:string;role:Role};body:string;created_at:string;hidden:boolean}
export type TopicState={id:number;title:string;board_id:number;pinned:boolean;closed:boolean;hidden:boolean}

export function TopicTools({topic,reload}:{topic:TopicState;reload:()=>void}){
  const {run,busy,notice}=useAction()
  const labels={pin:topic.pinned?'Rimuovi evidenza':'Metti in evidenza',close:topic.closed?'Riapri':'Chiudi',hide:topic.hidden?'Mostra':'Nascondi'}
  return <div className="actions">
    {notice}
    {Object.entries(labels).map(([action_name,label])=><button type="button" className="outline" key={action_name} disabled={busy}
      onClick={()=>run(async()=>{
        check(await db().rpc('moderate',{action_name,target_id:topic.id}))
        reload()
      })}>{label}</button>)}
  </div>
}

async function loadThread(q:Query){
  const id=numberOf(q.id),target=numberOf(q.risposta)
  const [boards,result]=await Promise.all([threadBoards(),db().from('topics')
    .select('*,profiles(name,role)').eq('id',id).maybeSingle()])
  const topic=check(result) as (Post & TopicState)|null
  const board=boards.find(b=>b.id===topic?.board_id)
  if(!topic||!board)return {boards}
  const countQuery=()=>db().from('replies').select('id',{head:true,count:'exact'}).eq('topic_id',id)
  const [total,position]=await Promise.all([countQuery(),target?countQuery().lte('id',target):null])
  check(total)
  if(position)check(position)
  const count=total.count??0
  const pages=Math.max(1,Math.ceil(count/15))
  const requested=target?Math.ceil((position?.count??0)/15):q.pagina==='ultima'?pages:numberOf(q.pagina)
  const current=Math.min(pages,Math.max(1,requested))
  const offset=(current-1)*15
  const replies=check(await db().from('replies').select('*,profiles(name,role)').eq('topic_id',id)
    .order('id').range(offset,offset+14)) as Post[]
  return {boards,topic,board,count,pages,current,replies}
}

function Meta({post}:{post:Post}){
  return <div className="meta"><Author id={post.user_id} name={post.profiles.name} role={post.profiles.role}/><small>{when(post.created_at)}</small></div>
}

type Panel={anchor:string;drafts:Map<string,string>}

export default function Thread({q,me,panel}:{q:Query;me:Viewer;panel?:Panel}){
  const {data,failed,reload}=useLoad(()=>loadThread(q),!panel)
  const section=useRef<HTMLElement>(null)
  useEffect(()=>{
    if(!data?.topic||!panel?.anchor)return
    const target=document.getElementById(panel.anchor)
    if(target&&section.current?.contains(target))target.scrollIntoView({block:'start'})
  },[data,panel?.anchor])
  const [copy,setCopy]=useState('Copia link')
  const reply=useAction(),report=useAction(),moderation=useAction()
  if(!data)return <Loading failed={failed} reload={reload}/>
  if(!data.topic)return <Unavailable name="Discussione"/>
  const {boards,topic,board,count,pages,current,replies}=data
  const canReply=canPost(me,board)&&!topic.closed&&!topic.hidden
  const url='?p=topic&id='+topic.id
  const last=url+'&pagina=ultima#ultima'
  function focus(event:MouseEvent<HTMLAnchorElement>){
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
    event.preventDefault()
    const field=section.current?.querySelector<HTMLTextAreaElement>('#rispondi textarea')
    field?.scrollIntoView({block:'center'})
    field?.focus({preventScroll:true})
  }
  const content=(
      <section className="thread" id="inizio" ref={section}>
        <Category areas={areasOf(boards)} name={board.name} area={board.area}/>
        <h1>{topic.title}</h1>
        <button type="button" className="copy-link" aria-live="polite" onClick={async()=>{
          try{await navigator.clipboard.writeText(location.origin+'/'+url);setCopy('Link copiato')}
          catch{setCopy(panel?'Apri la pagina intera per copiare il link':'Copia il link dalla barra degli indirizzi')}
        }}><Icon name="link"/><span>{copy}</span></button>
        {topic.hidden&&<p className="notice">Discussione nascosta</p>}
        <article className="post original"><Meta post={topic}/><p className="body">{topic.body}</p>
          {staff(me)&&<TopicTools topic={topic} reload={reload}/>}
        </article>
        <div className="thread-tools" id="risposte">
          <h2>{count} {count===1?'risposta':'risposte'}</h2>
          {canReply?<a href="#rispondi" className="btn" onClick={focus}>Rispondi ↓</a>:
           topic.closed||!board.active||board.post_access==='staff'||topic.hidden?<span className="tag">Sola lettura</span>:
           <a href={authLink(q)}>Accedi per partecipare</a>}
        </div>
        {current<pages&&<a className="text-link" href={last}>Vai all’ultima risposta ↓</a>}
        {moderation.notice}
        {replies.map((r,i)=><Fragment key={r.id}>
          {current===pages&&i===replies.length-1&&<span id="ultima"/>}
          <article className={panel?.anchor==='risposta-'+r.id?'post reading-target':'post'} id={'risposta-'+r.id}>
            <Meta post={r}/>
            {r.hidden&&<small>Risposta nascosta</small>}
            <p className="body">{r.body}</p>
            {staff(me)&&<button disabled={moderation.busy} className="outline" onClick={()=>moderation.run(async()=>{
              check(await db().rpc('moderate',{action_name:'hide_reply',target_id:r.id}))
              reload()
            })}>{r.hidden?'Mostra risposta':'Nascondi risposta'}</button>}
          </article>
        </Fragment>)}
        <Pages current={current} pages={pages} params={{p:'topic',id:topic.id}} anchor="risposte"/>
        {canReply&&<form id="rispondi" method="post" onSubmit={reply.submit(async f=>{
          const row=check(await db().from('replies').insert({topic_id:topic.id,body:field(f,'body')}).select('id').single())
          panel?.drafts.delete(q.id)
          location.assign(url+'&risposta='+row!.id+'#risposta-'+row!.id)
        })}>
          {reply.notice}
          <label>La tua risposta<textarea name="body" required maxLength={12000} defaultValue={panel?.drafts.get(q.id)}
            onChange={e=>panel?.drafts.set(q.id,e.currentTarget.value)}/></label>
          <button disabled={reply.busy}>Pubblica risposta <span className="arrow" aria-hidden="true"/></button>
        </form>}
        {me&&!topic.hidden&&<details>
          <summary>Segnala discussione</summary>
          <form method="post" onSubmit={report.submit(async(f,element)=>{
            check(await db().from('reports').insert({topic_id:topic.id,reason:field(f,'reason')}))
            element.reset()
            return 'Segnalazione inviata.'
          })}>
            {report.notice}
            <label>Motivo<textarea name="reason" maxLength={500} required/></label>
            <button disabled={report.busy} className="outline">Invia segnalazione</button>
          </form>
        </details>}
      </section>
  )
  if(panel)return content
  return <>
    <Heading me={me} q={q} boards={boards}/>
    <div className="portal reading">
      <PortalNav boards={boards} me={me}/>
      {content}
      <aside className="rail">
        <nav className="jumps" aria-label="In questa discussione">
          <h2>In questa discussione</h2><a href="#inizio">Messaggio iniziale</a>
          {count>0&&<><a href="#risposte">Risposte <span className="count">{count}</span></a><a href={last}>Ultima risposta</a></>}
          {canReply&&<a href="#rispondi" onClick={focus}>Scrivi una risposta</a>}
        </nav>
      </aside>
    </div>
  </>
}
