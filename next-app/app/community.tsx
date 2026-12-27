import {useEffect,useRef,useState} from 'react'
import {normalize,numberOf,type Query} from './routes'
import {check,configured,db,field,Loading,Pages,spaces,staff,useAction,useLoad,when,type Role,type Space,type Viewer} from './shared'
import {areasOf,Author,canPost,Category,forum,Heading,Icon,PortalNav,tone,Unavailable} from './portal'
import Thread from './thread'

type Voice={id:number;name:string;title:string}
type Card=Voice & {
  user_id:string;role:Role;category:string;area:string;created_at:string;preview:string;pinned:boolean;closed:boolean
  replies:number;latest:string;last_id:number;last_author:string;last_body:string
}
type Result={total:number;current:number;topics:Card[];voices:Voice[]}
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
  const {data,failed,reload}=useLoad(async()=>{
    const [boards,result]=await Promise.all([spaces(),directory?null:db().rpc('forum_page',{
      space_name:board,area_name:area,term:search,sort_by:order,personal:mine,requested
    })])
    const feed:Result=result?check(result):{total:0,current:1,topics:[],voices:[]}
    return {boards,...feed}
  })
  const [compact,setCompact]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const action=useAction()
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
  const overview=view==='feed'&&!search&&order==='recenti'&&requested===1
  return <>
    <Heading q={q} me={me} params={searchParams} open={writable.length?open:undefined}/>
    <div className={'portal '+(directory?'directory':overview?'overview':'')+(compact?' compact-feed':'')}>
      <PortalNav boards={boards} view={view} area={area} me={me}/>
      <div className="stream">
        {(selected||area||mine)&&<div className="scope">
          <a href={directory?'?p=forum&vista=spazi':'?p=forum'}>← {directory?'Tutti gli spazi':'Bacheca'}</a>
          <h2>{selected?.name??(mine?'Le mie conversazioni':area)}</h2>
          {selected?<p>{selected.description}</p>:mine?<p>Discussioni che hai iniziato o a cui hai risposto.</p>:null}
        </div>}
        {selected&&!selected.active?<p className="notice">Spazio archiviato. Puoi leggere le discussioni esistenti.</p>:
          selected&&!staff(me)&&selected.post_access==='staff'?<p className="notice">In questo spazio può scrivere solo lo staff.</p>:null}
        {search&&<p className="search-term">Risultati per “{search}” <a href={forum(searchParams,'elenco')}>Cancella ricerca</a></p>}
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
          {topics.length?<>
            <div className="topics">{topics.map(t=><TopicCard key={t.id} t={t} areas={areas}/>)}</div>
            <Pages current={current} pages={Math.ceil(total/15)} params={{p:'forum',...searchParams,q:search}} anchor="elenco"/>
          </>:<div className="empty">
            <h2>{search?'Nessun risultato':order==='aperte'?'Nessuna domanda in attesa':mine?'Non hai ancora partecipato':'Nessuna discussione pubblicata'}</h2>
            {search&&<p>Prova con un altro titolo, autore o spazio.</p>}
            <a className="text-link" href="?p=forum&vista=spazi#elenco">Esplora gli spazi <span className="arrow" aria-hidden="true"/></a>
          </div>}
        </>}
      </div>
      {!directory&&<aside className="rail" aria-label="Scopri la community">
        <Listening voices={voices}/>
        {!selected&&active.length>0&&<div className="active-spaces">
          <h2>Spazi attivi</h2><p>Ultima attività · Discussioni</p>
          {active.map(b=><a key={b.id} href={forum({board:b.name})} className={tone(areas,b.area)}>
            <span className="boardicon" aria-hidden="true">{b.icon}</span>{b.name}<span className="count">{b.topics}</span>
          </a>)}
          <a className="all" href="?p=forum&vista=spazi">Tutti gli spazi <span className="arrow" aria-hidden="true"/></a>
        </div>}
      </aside>}
    </div>
    {writable.length>0&&<dialog ref={dialog} aria-labelledby="compose-title">
      <form className="compose" id="nuova" method="post" onSubmit={action.submit(async f=>{
        const created=check(await db().from('topics').insert({
          board_id:Number(field(f,'board')),title:field(f,'title'),body:field(f,'body')
        }).select('id').single())
        location.assign('?p=topic&id='+created!.id)
      })}>
        <h2 id="compose-title">Nuova discussione</h2>{action.notice}
        <label>Spazio<select name="board" required>{writable.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label>Titolo<input name="title" required maxLength={180}/></label>
        <label>Messaggio<textarea name="body" required maxLength={12000} rows={6}/></label>
        <button disabled={action.busy}>Pubblica discussione <span className="arrow" aria-hidden="true"/></button>
        <button type="button" className="outline" onClick={()=>dialog.current?.close()}>Chiudi</button>
      </form>
    </dialog>}
  </>
}

function Directory({areas,scope,search}:{areas:string[];scope:Space[];search:string}){
  const matches=scope.filter(b=>normalize([b.name,b.area,b.description].join(' ')).includes(normalize(search)))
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

function TopicCard({t,areas}:{t:Card;areas:string[]}){
  const url='?p=topic&id='+t.id
  return <article className="topicrow">
    <div className="meta">
      <Author id={t.user_id} name={t.name} role={t.role}/><small>{when(t.created_at)}</small>
      {t.pinned&&<span className="tag pinned"><Icon name="pin"/>In evidenza</span>}
      {t.closed&&<span className="tag"><Icon name="lock"/>Chiusa</span>}
    </div>
    <h2><a href={url}>{t.title}</a></h2>
    <p className="excerpt">{t.preview}</p>
    <div className="topic-actions">
      <Category areas={areas} area={t.area} name={t.category}/>
      {t.replies?<details className="peek">
        <summary><Icon name="reply"/>{t.replies} {t.replies===1?'risposta':'risposte'}<span className="sr-only">, anteprima dell’ultima risposta</span></summary>
        <div className="last-reply">
          <div className="meta"><strong>Ultima risposta di {t.last_author}</strong><small>{when(t.latest)}</small></div>
          <p>{t.last_body}</p><a href={url+'&risposta='+t.last_id+'#risposta-'+t.last_id}>Vai alla risposta <span className="arrow" aria-hidden="true"/></a>
        </div>
      </details>:<a className="no-replies" href={url+'#risposte'}><Icon name="reply"/>0 risposte</a>}
    </div>
  </article>
}

function Listening({voices}:{voices:Voice[]}){
  const [index,setIndex]=useState(0)
  const v=voices[index]
  return <section className="listening" aria-label="In ascolto">
    <div className="listen-top">
      <h2><Icon name="pulse"/>In ascolto</h2>
      {voices.length>1&&<button type="button" className="next-voice" aria-label="Mostra la prossima discussione" title="Prossima discussione"
        onClick={()=>setIndex((index+1)%voices.length)}><Icon name="next"/></button>}
    </div>
    <div aria-live="polite" aria-atomic="true"><div className="voice">
      <p>{v?v.name+' aspetta la prima risposta':'Una domanda per il diario'}</p>
      <h3>{v?v.title:'Come ti senti dopo la pratica?'}</h3>
      <a href={v?'?p=topic&id='+v.id:'?p=journal'}>{v?'Leggi':'Apri il diario'} <span className="arrow ne" aria-hidden="true"/></a>
    </div></div>
  </section>
}
