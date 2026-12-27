import {numberOf,type Query} from './routes'
import {admin,check,db,field,Loading,Pages,spaces,useAction,useLoad,when,type Profile,type Space} from './shared'
import {TopicTools,type TopicState} from './thread'

type Report={id:number;topic_id:number;topics:{title:string};reason:string;created_at:string;resolved:boolean}
type Audit={id:number;action:string;actor_id:string;target:string;created_at:string}
type SecurityEvent={id:string;created_at:string;event:string}
type Pattern={pattern:string;permanent:boolean}
type Refresh={reload:()=>void}
const labels={users:'Utenti',boards:'Board',topics:'Discussioni',reports:'Segnalazioni',logs:'Registro',security:'Sicurezza'}
const size=30

async function loadTab(tab:string,page:number){
  const stats:Record<string,number>=check(await db().rpc('admin_stats'))
  if(!stats)throw new Error('Accesso riservato')
  const start=(page-1)*size,end=start+size-1
  const result={
    stats,pages:0,users:[] as Profile[],boards:[] as Space[],topics:[] as (TopicState&{boards:{name:string}})[],
    reports:[] as Report[],logs:[] as Audit[],patterns:[] as Pattern[],events:[] as SecurityEvent[]
  }
  function rows<T>(response:{data:unknown;error:unknown;count:number|null}):T[]{
    result.pages=Math.max(result.pages,Math.ceil((response.count??0)/size))
    return check(response) as T[]
  }
  switch(tab){
    case 'users':
      result.users=rows(await db().rpc('admin_users',{}, {count:'exact'}).order('created_at',{ascending:false}).order('id').range(start,end))
      break
    case 'boards':
      result.boards=await spaces()
      for(;;){
        const offset=result.users.length
        const batch:Profile[]=check(await db().rpc('admin_users').neq('role','member').eq('suspended',false).order('name').range(offset,offset+199))
        result.users.push(...batch)
        if(batch.length<200)break
      }
      break
    case 'topics':
      result.topics=rows(await db().from('topics').select('id,title,board_id,closed,hidden,pinned,boards(name)',{count:'exact'})
        .order('id',{ascending:false}).range(start,end))
      break
    case 'reports':
      result.reports=rows(await db().from('reports').select('*,topics(title)',{count:'exact'})
        .order('resolved').order('id',{ascending:false}).range(start,end))
      break
    case 'logs':
      result.logs=rows(await db().from('admin_logs').select('*',{count:'exact'}).order('id',{ascending:false}).range(start,end))
      break
    case 'security':
      result.patterns=rows(await db().from('reserved_names').select('*',{count:'exact'}).order('pattern').range(start,end))
      result.events=rows(await db().rpc('security_history',{}, {count:'exact'}).order('created_at',{ascending:false}).order('id').range(start,end))
  }
  return result
}

export default function Administration({me,q}:{me:Profile;q:Query}){
  const tabs=Object.entries(labels).filter(([k])=>k==='security'?me.role==='founder':admin(me)||['topics','reports'].includes(k))
  const tab=q.tab||tabs[0][0]
  if(!tabs.some(([key])=>key===tab))return <h1>Accesso riservato</h1>
  return <Panel me={me} tab={tab} tabs={tabs} page={numberOf(q.pagina)||1}/>
}

function Panel({me,tab,tabs,page}:{me:Profile;tab:string;tabs:string[][];page:number}){
  const {data,failed,reload}=useLoad(()=>loadTab(tab,page))
  if(!data)return <Loading failed={failed} reload={reload}/>
  return <>
    <section className="adminhead"><small>BLISS WAY / BACK OFFICE</small><h1>Administration</h1><p>Gestione della community e moderazione.</p></section>
    <div className="grid stats">{Object.entries({users:'Utenti',topics:'Discussioni',boards:'Board',reports:'Segnalazioni aperte'}).map(([k,label])=>
      <article key={k}><small>{label}</small><h2>{data.stats[k]}</h2></article>)}</div>
    <nav className="subnav">{tabs.map(([k,label])=>
      <a key={k} href={'?p=admin&tab='+k} aria-current={tab===k?'page':undefined}>{label}</a>)}</nav>
    {tab==='users'&&<>
      <h2>Utenti</h2>{data.users.map(u=><UserRow key={u.id} user={u} me={me} reload={reload}/>)}
    </>}
    {tab==='boards'&&<>
      <h2>Gestione board</h2><p>Modifica le proprietà, i permessi e i referenti. Le board archiviate restano leggibili secondo i loro permessi.</p>
      {data.boards.map(b=><BoardEditor key={b.id} board={b} moderators={data.users} reload={reload}/>)}
      <BoardEditor moderators={data.users} reload={reload}/>
    </>}
    {tab==='topics'&&<>
      <h2>Discussioni</h2>{!data.topics.length&&<p>Nessuna discussione.</p>}
      {data.topics.map(t=><article className="manage" key={t.id}>
        <a href={'?p=topic&id='+t.id}>{t.title}</a><small>{t.boards.name}</small>
        <TopicTools topic={t} reload={reload}/>
      </article>)}
    </>}
    {tab==='reports'&&<>
      <h2>Segnalazioni</h2>{!data.reports.length&&<p>Nessuna segnalazione.</p>}
      {data.reports.map(r=><ReportRow key={r.id} report={r} reload={reload}/>)}
    </>}
    {tab==='logs'&&<>
      <h2>Registro amministrativo</h2>{!data.logs.length&&<p>Nessuna operazione.</p>}
      {data.logs.map(l=><article key={l.id}><small>{when(l.created_at)} · Operatore #{l.actor_id}</small><p>{l.action} · {l.target}</p></article>)}
    </>}
    {tab==='security'&&<Security patterns={data.patterns} events={data.events} reload={reload}/>}
    <Pages current={page} pages={data.pages} params={{p:'admin',tab}}/>
  </>
}

function UserRow({user,me,reload}:Refresh&{user:Profile;me:Profile}){
  const {submit,run,busy,notice}=useAction()
  const founder=me.role==='founder'
  const editable=user.id!==me.id&&user.role!=='founder'&&(founder||user.role!=='admin')
  async function change(operation:string,new_role?:string){
    check(await db().rpc('change_user',{person:user.id,operation,new_role:new_role??null}))
    reload()
    return 'Account aggiornato.'
  }
  return <article className="manage">
    <strong>{user.name}</strong><small>#{user.id} · {user.role} · {user.suspended?'Sospeso':'Attivo'}</small>
    {editable&&<form method="post" onSubmit={submit(f=>change('role',field(f,'role')))}>
      {notice}
      <select aria-label={'Ruolo di '+user.name} name="role" defaultValue={user.role}>
        <option value="member">Utente</option><option value="moderator">Moderatore</option>
        {founder&&<option value="admin">Admin</option>}
      </select>
      <button disabled={busy}>Salva ruolo</button>{' '}
      <button disabled={busy} type="button" onClick={()=>run(()=>change(user.suspended?'restore':'suspend'))}>
        {user.suspended?'Riattiva':'Sospendi'}
      </button>
    </form>}
  </article>
}

function BoardEditor({board:b,moderators,reload}:Refresh&{board?:Space;moderators:Profile[]}){
  const {submit,run,notice,busy}=useAction()
  return <details className="boardedit">
    <summary>{b?b.name:'＋ Crea una nuova board'}{b&&!b.active?' (archiviata)':''}</summary>
    <form method="post" onSubmit={submit(async(f,element)=>{
      const settings=Object.fromEntries(['name','area','description','icon','sort_order','read_access','post_access'].map(k=>[k,field(f,k)]))
      check(await db().rpc('save_board',{target_id:b?.id??null,settings,moderators:f.getAll('mods').map(String)}))
      if(!b)element.reset()
      reload()
      return 'Board salvata.'
    })}>
      {notice}
      <div className="editgrid">
        <label>Nome<input name="name" required maxLength={60} defaultValue={b?.name}/></label>
        <label>Macroarea<input name="area" required maxLength={80} defaultValue={b?.area??'La comunità'}/></label>
        <label>Icona<input name="icon" required maxLength={16} defaultValue={b?.icon??'◇'}/></label>
        <label>Ordine<input type="number" name="sort_order" min="0" max="9999" defaultValue={b?.sort_order??100} required/></label>
      </div>
      <label>Descrizione<input name="description" maxLength={255} defaultValue={b?.description}/></label>
      <div className="editgrid">
        <label>Lettura<select name="read_access" defaultValue={b?.read_access??'public'}>
          <option value="public">Pubblica</option><option value="member">Iscritti</option><option value="staff">Solo staff</option>
        </select></label>
        <label>Pubblicazione<select name="post_access" defaultValue={b?.post_access??'member'}>
          <option value="member">Iscritti</option><option value="staff">Solo staff</option>
        </select></label>
      </div>
      <label>Referenti (Ctrl per selezione multipla)<select name="mods" multiple defaultValue={b?.moderator_ids??[]}>
        {moderators.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
      </select></label>
      <button disabled={busy}>Salva board</button>{' '}
      {b&&<button type="button" disabled={busy} onClick={()=>run(async()=>{
        check(await db().rpc('moderate',{action_name:'board_toggle',target_id:b.id}))
        reload()
        return b.active?'Board archiviata.':'Board riattivata.'
      })}>{b.active?'Archivia':'Riattiva'}</button>}
    </form>
  </details>
}

function ReportRow({report:r,reload}:Refresh&{report:Report}){
  const {notice,busy,run}=useAction()
  return <article>
    <a href={'?p=topic&id='+r.topic_id}>{r.topics.title}</a>
    <p className="body">{r.reason}</p><small>{when(r.created_at)} · {r.resolved?'Risolta':'Aperta'}</small>
    {notice}
    {!r.resolved&&<p><button disabled={busy} onClick={()=>run(async()=>{
      check(await db().rpc('moderate',{action_name:'resolve',target_id:r.id}))
      reload()
    })}>Segna risolta</button></p>}
  </article>
}

function Security({patterns,events,reload}:Refresh&{patterns:Pattern[];events:SecurityEvent[]}){
  const {notice,busy,run,submit}=useAction()
  async function change(fragment:string,adding:boolean){
    check(await db().rpc('change_reserved',{fragment,adding}))
    reload()
  }
  return <>
    <h2>Identità e sicurezza</h2>
    <p>I nomi ufficiali e i ruoli staff sono sempre riservati. Aggiungi ulteriori frammenti da bloccare.</p>
    <form method="post" onSubmit={submit(async(f,element)=>{
      await change(field(f,'pattern'),true)
      element.reset()
    })}>
      <label>Frammento riservato<input name="pattern" required minLength={2} maxLength={60}/></label>
      <button disabled={busy}>Aggiungi</button>
    </form>
    {notice}
    {patterns.map(r=><article key={r.pattern} className="actions">{r.pattern} {r.permanent?<small>Protetto</small>:
      <button disabled={busy} onClick={()=>run(()=>change(r.pattern,false))}>Rimuovi</button>}</article>)}
    <h2>Eventi di sicurezza</h2>
    {!events.length&&<p>Nessun evento.</p>}
    {events.map(e=><p key={e.id}>{when(e.created_at)} · {e.event}</p>)}
  </>
}
