import {useEffect,useRef,useState} from 'react'
import {normalize,numberOf,type Query} from './routes'
import {configured,field,Loading,Pages,staff,useAction,useLoad,when,type Space,type Viewer} from './shared'
import {areasOf,Author,canPost,Category,forum,Heading,Icon,PortalNav,tone,Unavailable} from './portal'
import Thread from './thread'
import {useReader} from './reader'

import {loadForum,publishTopic,type Card,type Voice} from './forum-data'

type Props={me:Viewer;q:Query}
const tabs={recenti:'Recenti',discusse:'Più discusse',aperte:'Senza risposta'}

export default function Community({me,q}:Props){
  if(!configured)return <>
    <h1 className="portal-title">Community<span>.</span></h1>
    <p className="notice" role="status">Discussioni temporaneamente non disponibili. Riprova più tardi.</p>
    <a className="text-link" href="?p=practice">Vai alla meditazione <span className="arrow" aria-hidden="true"/></a>
  </>
  return q.p==='topic'?<Thread q={q} me={me}/>:<Feed me={me} q={q}/>
}

function Feed({me,q}:Props){
  const board=q.board||'',area=board?'':q.area||'',search=(q.q||'').trim().slice(0,100)
  const directory=!board&&q.vista==='spazi'
  const mine=!!me&&!board&&!area&&q.vista==='mie'
  const view=directory?'spazi':mine?'mie':area||board?'':'feed'
  const order=['discusse','aperte'].includes(q.ordine)?q.ordine:'recenti'
  const params={board,area,vista:directory||mine?view:''}
  const searchParams={...params,ordine:directory||order==='recenti'?'':order}
  const requested=Math.min(2147483647,numberOf(q.pagina)||1)
  const {data,failed,reload}=useLoad(()=>loadForum({board,area,search,order,mine,requested,directory},me))
  const [compact,setCompact]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const action=useAction()
  const reader=useReader(me)
  const [length,setLength]=useState(0)
  const [preview,setPreview]=useState<{title:string;body:string;board:string}|null>(null)
  function showPreview(){
    const form=dialog.current?.querySelector('form')
    if(!form||!form.reportValidity())return
    const values=new FormData(form)
    const board=form.querySelector('select')?.selectedOptions[0]?.textContent??''
    setPreview({title:field(values,'title'),body:field(values,'body'),board})
  }
  function open(){
    dialog.current?.showModal()
    dialog.current?.querySelector<HTMLInputElement>('[name=title]')?.focus()
  }
  useEffect(()=>{
    try{setCompact(localStorage.getItem('bliss.compact')==='1')}catch{}
    if(data&&location.hash==='#nuova') open()
  },[data])
  if(!data)return <Loading failed={failed} reload={reload}/>
  const {boards,topics,total,current,voices}=data
  const areas=areasOf(boards)
  const selected=boards.find(b=>b.name===board)
  if((board&&!selected)||(area&&!areas.includes(area)))return <Unavailable name="Spazio"/>
  const scope=boards.filter(b=>(!area||b.area===area)&&(!selected||b.id===selected.id))
  const writable=scope.filter(b=>canPost(me,b))
  const active=scope.filter(b=>b.latest).sort((a,b)=>Date.parse(b.latest!)-Date.parse(a.latest!)||a.name.localeCompare(b.name)).slice(0,5)
  const replies=boards.reduce((n,b)=>n+b.replies,0)
  const found=directory?scope.filter(b=>matchesSearch(b,search)).length:total
  const overview=view==='feed'&&!search&&order==='recenti'&&requested===1
  return <>
    <Heading q={q} me={me} params={searchParams} open={writable.length?open:undefined}/>
    {overview&&<div className="portal-stats">
      <span><b>{boards.length}</b> {boards.length===1?'spazio':'spazi'}</span>
      <span><b>{total}</b> {total===1?'discussione':'discussioni'}</span>
      <span><b>{replies}</b> {replies===1?'risposta':'risposte'}</span>
    </div>}
    <div onClick={reader.open} className={'portal '+(directory?'directory':overview?'overview':'')+(compact?' compact-feed':'')}>
      <PortalNav boards={boards} view={view} area={area} me={me}/>
      <div className="stream">
        {overview&&<Listening voices={voices}/>}
        {(selected||area||mine)&&<div className="scope">
          <a href={directory?'?p=forum&vista=spazi':'?p=forum'}>← {directory?'Tutti gli spazi':'Bacheca'}</a>
          <h2>{selected?.name??(mine?'Le mie conversazioni':area)}</h2>
          {selected?<p>{selected.description}</p>:mine?<p>Discussioni che hai iniziato o a cui hai risposto.</p>:null}
        </div>}
        {selected&&!selected.active?<p className="notice">Spazio archiviato. Puoi leggere le discussioni esistenti.</p>:
          selected&&!staff(me)&&selected.post_access==='staff'?<p className="notice">In questo spazio può scrivere solo lo staff.</p>:null}
        {search&&<p className="search-term" role="status"><span>{found} {found===1?'risultato':'risultati'} per “{search}”</span> <a href={forum(searchParams,'elenco')}>Cancella ricerca</a></p>}
        {directory?<Directory areas={areas} scope={scope} search={search}/>:<>
          <div className="feed-tools">
            <nav aria-label="Ordina e filtra discussioni">
              {Object.entries(tabs).map(([k,label])=><a key={k} href={forum({...params,q:search,ordine:k==='recenti'?'':k},'elenco')}
                aria-current={order===k?'page':undefined}>{label}</a>)}
            </nav>
            <button type="button" className="density" aria-pressed={compact} aria-label="Vista compatta" title={compact?'Vista estesa':'Vista compatta'}
              onClick={()=>{setCompact(!compact);try{localStorage.setItem('bliss.compact',compact?'0':'1')}catch{}}}>
              <Icon name="dense"/><Icon name="cards"/>
            </button>
          </div>
          {overview&&topics.length>0&&<details className="explore-areas">
            <summary>Esplora per area</summary><AreaIndex boards={boards} areas={areas}/>
          </details>}
          {topics.length?<>
            <div className="topics">{topics.map(t=><TopicCard key={t.id} t={t} areas={areas}
              reply={!t.closed&&scope.some(b=>b.name===t.category&&b.active&&(b.post_access==='member'||staff(me)))}/>)}</div>
            <Pages current={current} pages={Math.ceil(total/15)} params={{p:'forum',...searchParams,q:search}} anchor="elenco"/>
          </>:<div className="empty">
            <h2>{search? 'Nessun risultato':order==='aperte'?'Nessuna domanda in attesa':mine?'Non hai ancora partecipato':overview&&boards.length?'Apri la prima conversazione':'Nessuna discussione pubblicata'}</h2>
            {search&&<p>Prova con un altro titolo, autore o spazio.</p>}
            {overview&&boards.length>0&&<AreaIndex boards={boards} areas={areas}/>}
            <a className="text-link" href="?p=forum&vista=spazi#elenco">Esplora gli spazi <span className="arrow" aria-hidden="true"/></a>
          </div>}
        </>}
      </div>
      {!directory&&<aside className="rail" aria-label="Scopri la community">
        {!selected&&active.length>0&&<div className="active-spaces">
          <h2>Spazi attivi</h2>
          {active.map(b=><a key={b.id} href={forum({board:b.name})} className={tone(areas,b.area)}>
            <span className="boardicon" aria-hidden="true">{b.icon}</span>{b.name}<span className="count">{b.topics}<span className="sr-only"> discussioni</span></span>
          </a>)}
          <a className="all" href="?p=forum&vista=spazi">Tutti gli spazi <span className="arrow" aria-hidden="true"/></a>
        </div>}
        <Activity topics={topics}/>
        {selected&&<a className="all" href="?p=forum&vista=spazi">Tutti gli spazi <span className="arrow" aria-hidden="true"/></a>}
      </aside>}
    </div>
    {reader.panel}
    {writable.length>0&&<dialog ref={dialog} onClose={()=>setPreview(null)} aria-labelledby="compose-title">
      <form className="compose" id="nuova" method="post" onSubmit={action.submit(async f=>{
        if(!me)return
        const board_id=Number(field(f,'board'))
        const id=await publishTopic({board_id,title:field(f,'title'),body:field(f,'body')},me.id,data.initial)
        location.assign(id?'?p=topic&id='+id:forum({board:boards.find(b=>b.id===board_id)?.name??''}))
      })}>
        <h2 id="compose-title">Nuova discussione</h2>{action.notice}
        <label hidden={!!preview}>Spazio<select name="board" required>{writable.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label hidden={!!preview}>Titolo<input placeholder="Di cosa vuoi parlare?" name="title" required maxLength={180}/></label>
        <label hidden={!!preview}>Messaggio<textarea name="body" placeholder="Condividi una domanda o un’esperienza…"
          required maxLength={12000} rows={6} onChange={e=>setLength(e.currentTarget.value.length)}/></label>
        <div className="compose-tools">
          <button type="button" aria-pressed={!!preview} onClick={()=>preview?setPreview(null):showPreview()}>
            {preview?'Torna alla modifica':'Anteprima'}
          </button>
          <span className="length">{length} / 12000</span>
        </div>
        {preview&&<article className="compose-preview">
          <small>{preview.board}</small><h3>{preview.title}</h3><p className="body">{preview.body}</p>
        </article>}
        <button disabled={action.busy}>Pubblica discussione <span className="arrow" aria-hidden="true"/></button>
        <button type="button" className="outline" onClick={()=>dialog.current?.close()}>Chiudi</button>
      </form>
    </dialog>}
  </>
}

// Never use a fixed list of categories. Only count and link boards returned
// by Supabase for the current identity.
function AreaIndex({boards,areas}:{boards:Space[];areas:string[]}){
  const [selected,setSelected]=useState(areas[0])
  const active=areas.includes(selected)?selected:areas[0]
  const choices=boards.filter(b=>b.area===active)
  return <section className="area-index" aria-label="Esplora la Community">
    <h3>Da dove vuoi iniziare?</h3>
    <div role="group" aria-label="Scegli un’area">
      {areas.map((name,i)=><button key={name} type="button" className={tone(areas,name)}
        aria-pressed={name===active} aria-controls="area-boards" onClick={()=>setSelected(name)}>
        <svg viewBox="0 0 120 70" fill="none" stroke="currentColor" aria-hidden="true">
          {Array.from({length:15},(_,j)=><ellipse key={j} rx={15+i%3*3} ry={23+5*Math.sin(Math.PI*j/14)}
            cx={25+5*j} cy="35" transform={'rotate('+((j-7)*(i%4+1)*4)+' 60 35)'}/>)}
        </svg>
        <span>{name}</span>
      </button>)}
    </div>
    <nav id="area-boards" className="start-spaces" aria-label={'Spazi · '+active}>
      <span className="sr-only" role="status">{active}, {choices.length} spazi</span>
      {choices.map(b=>
        <a key={b.id} className={tone(areas,b.area)} href={forum({board:b.name})}>
          <span className="area-mark" aria-hidden="true"/>{b.name}
          {!b.active&&<small>Archivio</small>}
          <span className="arrow ne" aria-hidden="true"/>
        </a>)}
    </nav>
  </section>
}

function matchesSearch(b:Space,search:string){
  return normalize([b.name,b.area,b.description].join(' ')).includes(normalize(search))
}

function Directory({areas,scope,search}:{areas:string[];scope:Space[];search:string}){
  const matches=scope.filter(b=>matchesSearch(b,search))
  if(!matches.length)return <p className="empty">Nessuno spazio trovato.</p>
  return <>{areasOf(matches).map(area=><section className={'boardgroup '+tone(areas,area)} key={area}>
    <h2><span className="area-mark" aria-hidden="true"/>{area}</h2>
    <div className="boardgrid">{matches.filter(b=>b.area===area).map(b=>
      <a className="boardcard" key={b.id} href={forum({board:b.name})}>
        <span className="boardicon" aria-hidden="true">{b.icon}</span><span className="arrow ne" aria-hidden="true"/>
        <h3>{b.name}</h3><p>{b.description}</p>
        {!b.active&&<small>Archivio</small>}
        {b.moderators.length>0&&<small>Referenti · {b.moderators.join(', ')}</small>}
        <small>Discussioni {b.topics} · Risposte {b.replies}</small>
        {b.latest&&<small>Ultima attività · {when(b.latest)}</small>}
      </a>)}</div>
  </section>)}</>
}

function TopicCard({t,areas,reply}:{t:Card;areas:string[];reply:boolean}){
  const url='?p=topic&id='+t.id
  return <article className="topicrow">
    <div className="meta">
      <Author id={t.user_id} name={t.name} role={t.role}/><small>{when(t.created_at)}</small>
      {t.pinned&&<span className="tag pinned" title="In evidenza"><Icon name="pin"/><span>In evidenza</span></span>}
      {t.closed&&<span className="tag"><Icon name="lock"/>Chiusa</span>}
    </div>
    <h2><a data-read aria-haspopup="dialog" href={url}>{t.title}</a></h2>
    <p className="excerpt">{t.preview}</p>
    <div className="topic-actions">
      <Category areas={areas} area={t.area} name={t.category}/>
      {t.replies?<details className="peek">
        <summary><Icon name="reply"/>{t.replies} {t.replies===1?'risposta':'risposte'}<span className="sr-only">, anteprima dell’ultima risposta</span></summary>
        <div className="last-reply">
          <div className="meta"><strong>Ultima risposta di {t.last_author}</strong><small>{when(t.latest)}</small></div>
          <p>{t.last_body}</p><a data-read aria-haspopup="dialog" href={url+'&risposta='+t.last_id+'#risposta-'+t.last_id}>Vai alla risposta <span className="arrow" aria-hidden="true"/></a>
        </div>
      </details>:<a className="no-replies" data-read aria-haspopup="dialog" href={url+'#risposte'}><Icon name="reply"/>{reply?'Rispondi':'0 risposte'}</a>}
    </div>
  </article>
}

function Listening({voices}:{voices:Voice[]}){
  const [index,setIndex]=useState(0)
  const v=voices[index]
  return <section className="listening" aria-label="In ascolto">
    <svg className="soundlines" viewBox="0 0 360 200" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs><linearGradient id="timbre">
        <stop stopColor="#98a4ff" stopOpacity="0"/>
        <stop offset=".46" stopColor="#a9ebff"/>
        <stop offset=".8" stopColor="#edeeff"/>
        <stop offset="1" stopColor="#ad99ff"/>
      </linearGradient></defs>
      <g stroke="url(#timbre)" strokeWidth=".95">
        {Array.from({length:32},(_,i)=><path key={i} d={`M0 ${190-i*2} C96 ${215-i*5} 112 ${142+i*3} 174 ${126-i*2} S255 ${8+i*7} 302 ${77+i*3} S367 ${100-i*4} 398 36`}/>)}
      </g>
      <circle cx="262" cy="50" r="8" fill="#eaff98"/>
    </svg>
    <div className="listen-top">
      <h2><Icon name="pulse"/>In ascolto</h2>
      {voices.length>1&&<div className="voice-controls">
        <span className="voice-index">{index+1} / {voices.length}</span>
        <button type="button" className="prev-voice" aria-label="Domanda precedente"
          onClick={()=>setIndex((index+voices.length-1)%voices.length)}><Icon name="next"/></button>
        <button type="button" className="next-voice" aria-label="Domanda successiva"
          onClick={()=>setIndex((index+1)%voices.length)}><Icon name="next"/></button>
      </div>}
    </div>
    <div aria-live="polite" aria-atomic="true"><div className="voice" key={v?.id}>
      <h3>{v?v.title:'Cosa hai notato durante la pratica di oggi?'}</h3>
      <p>{v?v.name+' aspetta la prima risposta':'Prendi un appunto nel tuo diario privato.'}</p>
      {v?<a className="voice-action" data-read aria-haspopup="dialog" href={'?p=topic&id='+v.id}>
        Apri la discussione <span className="arrow" aria-hidden="true"/></a>:
        <a className="voice-action" href="?p=journal">Apri il diario <span className="arrow ne" aria-hidden="true"/></a>}
    </div></div>
  </section>
}

function Activity({topics}:{topics:Card[]}){
  const rows=topics.filter(t=>t.last_id!=null).sort((a,b)=>Date.parse(b.latest)-Date.parse(a.latest)).slice(0,3)
  if(!rows.length)return null
  return <section className="activity">
    <h2>Ultime risposte</h2>
    {rows.map(t=><a key={t.id} data-read aria-haspopup="dialog" href={'?p=topic&id='+t.id+'&risposta='+t.last_id+'#risposta-'+t.last_id}>
      <span className="activity-name">{t.last_author}</span><small>{when(t.latest)}</small>
      <span className="activity-title">{t.title}</span>
    </a>)}
  </section>
}
