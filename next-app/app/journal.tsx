import {Figure} from './figure'
import {useRef} from 'react'
import {authLink,numberOf,type Query} from './routes'
import {check,db,field,InputError,Loading,Pages,useAction,useLoad,when,type Viewer} from './shared'

const prompts=[
  ['intention','Intenzione','Quale intenzione ho scelto?'],
  ['event','Fatto osservato','Che cosa è accaduto concretamente?'],
  ['reaction','Pensieri, emozioni e impulsi','Che cosa ho pensato, provato o desiderato fare?'],
  ['response','Risposta scelta','Come ho risposto?'],
  ['outcome','Esito e difficoltà','Quali conseguenze, difficoltà o effetti indesiderati ho notato?'],
  ['next','Prossimo passo','Che cosa vorrei mantenere o modificare?']
]
const metrics=['Pace interiore','Presenza','Equilibrio emotivo','Gestione difficoltà','Autonomia','Relazioni','Libertà dagli automatismi','Senso e pienezza']
const reflection='BLISS_REFLECTION_V1\n\n'
const review=/^BLISS_REVIEW_V1 ((?:[0-9]|10)(?:,(?:[0-9]|10)){7})(?:\r?\n|$)/
type Entry={id:number;body:string;created_at:string}
function scoresOf(entry:Entry){return entry.body.match(review)?.[1].split(',')}

function History({q,user}:{q:Query;user:string}){
  const term=(q.q||'').trim().slice(0,120)
  const page=numberOf(q.pagina)||Math.floor(numberOf(q.offset)/20)+1
  const {data,failed,reload}=useLoad(async()=>{
    const notes=()=>db().from('journal').select('id,body,created_at',{count:'exact'}).eq('user_id',user)
      .order('created_at',{ascending:false}).order('id',{ascending:false})
    let query=notes()
    if(term)query=query.ilike('body','%'+term.replace(/[\\%_]/g,'\\$&')+'%')
    const [entries,last]=await Promise.all([query.range((page-1)*20,page*20-1),notes().limit(100)])
    const rows:Entry[]=check(entries)??[]
    const recent:Entry[]=check(last)??[]
    return {rows,pages:Math.ceil((entries.count??0)/20),reviews:recent.filter(scoresOf)}
  })
  const {submit,run,busy,notice}=useAction()
  const note=useRef<HTMLTextAreaElement>(null)
  async function save(body:string,form:HTMLFormElement){
    if(!body)throw new InputError('Compila almeno un campo.')
    check(await db().from('journal').insert({body}))
    form.reset()
    if(page>1||term)location.assign('?p=journal#storico')
    else reload()
    return 'Registrazione salvata.'
  }
  async function download(){
    const items:Pick<Entry,'body'|'created_at'>[]=[]
    let cursor=0
    for(;;){
      const rows:Entry[]=check(await db().from('journal').select('id,body,created_at').eq('user_id',user).gt('id',cursor).order('id').limit(200))??[]
      if(!rows.length)break
      items.push(...rows.map(({body,created_at})=>({body,created_at})))
      cursor=rows[rows.length-1].id
    }
    if(check(await db().auth.getUser()).user?.id!==user)throw new InputError('Sessione scaduta.')
    const a=document.createElement('a')
    a.download='bliss-journal.json'
    a.href=URL.createObjectURL(new Blob([JSON.stringify(items,null,2)],{type:'application/json'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  return <>
    <nav className="subnav" aria-label="Sezioni del diario">
      {Object.entries({riflessione:'Riflessione',revisione:'Revisione',andamento:'Andamento',nota:'Nota libera',storico:'Storico'})
        .map(([id,label])=><a key={id} href={'#'+id}>{label}</a>)}
    </nav>
    <div className="feedback">{notice}</div>
    <section id="riflessione" className="section">
      <h2>Riflessione quotidiana</h2><p>Compila solo ciò che è utile. Non cercare un risultato ideale.</p>
      <form className="journal-form" method="post" onSubmit={submit(async(f,form)=>{
        const lines=prompts.filter(([key])=>field(f,key)).map(([key,label])=>label+': '+field(f,key))
        return save(lines.length?reflection+lines.join('\n\n'):'',form)
      })}>
        {prompts.map(([key,,label])=><label key={key}>{label}<textarea name={key} maxLength={500} rows={3}/></label>)}
        <button disabled={busy}>Salva riflessione</button>
      </form>
    </section>
    <section id="revisione" className="section">
      <h2>Revisione settimanale</h2>
      <p>Valutazione soggettiva: 0 = molto bassa, 10 = molto alta. Non diagnostica, non misura il valore personale e non dimostra l'efficacia del metodo. Se non desideri rispondere, puoi saltare la scheda.</p>
      <form className="journal-form" method="post" onSubmit={submit(async(f,form)=>{
        const scores=metrics.map((_,i)=>field(f,'score_'+i))
        if(!scores.every(s=>/^([0-9]|10)$/.test(s)))throw new InputError('Seleziona tutti gli otto punteggi.')
        return save('BLISS_REVIEW_V1 '+scores.join(',')+'\n'+field(f,'review_note'),form)
      })}>
        <fieldset><legend>Otto dimensioni</legend><div className="journal-review-grid">
          {metrics.map((label,i)=><label key={label}>{label}<select name={'score_'+i} required>
            <option value="">Scegli</option>{Array.from({length:11},(_,n)=><option key={n}>{n}</option>)}
          </select></label>)}
        </div></fieldset>
        <label>Un episodio concreto, eventuali peggioramenti e fattori esterni<textarea name="review_note" maxLength={650} rows={4}/></label>
        <button disabled={busy}>Salva revisione</button>
      </form>
    </section>
    <section id="andamento" className="section">
      <h2>Andamento personale</h2><p>Ultime 100 registrazioni del diario, incluse le revisioni. Confronta le date e i singoli indicatori, non un punteggio totale.</p>
      {data && (data.reviews.length?<div className="journal-history" role="region" aria-label="Storico delle revisioni" tabIndex={0}>
        <table><thead><tr><th scope="col">Data</th>{metrics.map(m=><th key={m} scope="col">{m}</th>)}</tr></thead>
          <tbody>{data.reviews.map(j=><tr key={j.id}><th scope="row">{when(j.created_at)}</th>{scoresOf(j)?.map((s,i)=><td key={i}>{s}</td>)}</tr>)}</tbody>
        </table></div>:<p>Nessuna revisione salvata.</p>)}
    </section>
    <section id="nota" className="section">
      <h2>Nota libera</h2>
      <form method="post" onSubmit={submit((f,form)=>save(field(f,'body'),form))}>
        <div className="actions">{Object.entries({
          Presenza:'Che cosa ho notato nel momento presente?',Discernimento:'Che cosa ho osservato e che cosa ho interpretato?',
          Azione:'Quale azione concreta posso scegliere?'
        }).map(([label,prompt])=><button type="button" className="outline" key={label} onClick={()=>{
          const el=note.current
          if(!el)return
          const next=(el.value?el.value+'\n\n':'')+prompt+'\n'
          if(next.length<=el.maxLength)el.value=next
          el.focus()
        }}>{label}</button>)}</div>
        <label>Che cosa ho osservato oggi?<textarea name="body" ref={note} required maxLength={12000}/></label>
        <button disabled={busy}>Salva nota</button>
      </form>
    </section>
    <section id="storico" className="section">
      <h2>Il tuo diario</h2>
      <form method="get" action="#storico">
        <input type="hidden" name="p" value="journal"/>
        <label>Ritrova le tue note<input name="q" type="search" defaultValue={term} maxLength={120}/></label>
        <div className="actions"><button>Cerca</button>{term&&<a href="?p=journal#storico">Cancella ricerca</a>}
          <button type="button" disabled={busy} className="outline" onClick={()=>run(download)}>Esporta diario JSON</button>
        </div>
      </form>
      {!data?<Loading failed={failed} reload={reload}/>:<>
        {!data.rows.length&&<p>{term?'Nessuna annotazione trovata.':'Non hai ancora salvato una nota.'}</p>}
        {data.rows.map(j=>{
          const prefix=j.body.startsWith(reflection)?reflection:j.body.match(review)?.[0]??''
          const text=j.body.slice(prefix.length)
          return <article className="journal-card" key={j.id+':'+j.body.length}>
            <small>{when(j.created_at)}</small>
            {scoresOf(j)&&<p>Revisione settimanale · {scoresOf(j)?.join(' · ')}</p>}
            <p className="body">{text}</p>
            <details><summary>Modifica</summary>
              <form method="post" onSubmit={submit(async(f,form)=>{
                const body=prefix+field(f,'body')
                check(await db().from('journal').update({body}).eq('id',j.id).eq('user_id',user).select('id').single())
                form.closest('details')?.removeAttribute('open')
                reload()
                return 'Modifica salvata.'
              })}>
                <label>Testo<textarea name="body" defaultValue={text} maxLength={12000-prefix.length} required={!scoresOf(j)}/></label>
                <button disabled={busy}>Salva modifica</button>
              </form>
            </details>
            <button disabled={busy} className="outline" onClick={()=>{if(confirm('Eliminare definitivamente questa registrazione?'))void run(async()=>{
              check(await db().from('journal').delete().eq('id',j.id).eq('user_id',user).select('id').single())
              if(page>1&&data.rows.length===1) location.assign('?p=journal#storico')
              else reload()
              return 'Registrazione eliminata.'
            })}}>Elimina</button>
          </article>
        })}
        <Pages current={page} pages={data.pages} params={{p:'journal',q:term}} anchor="storico"/>
      </>}
    </section>
  </>
}

export function Journal({q,me}:{q:Query;me:Viewer}){
  return <>
    <section className="editorial-intro section-panorama panorama-journal"><Figure kind="journal"/><small>BLISS WAY / AUTO-OSSERVAZIONE</small>
      <h1>Bliss Journal</h1><p>Osserva la tua esperienza. Riconosci i cambiamenti, senza giudicarti.</p>
    </section>
    <p className="notice">Diario personale, accessibile dal tuo account ma non cifrato rispetto agli amministratori del server. Evita dati sensibili. Le schede sono facoltative: puoi eliminare ogni registrazione.</p>
    {me?<History user={me.id} key={me.id} q={q}/>:<a className="btn" href={authLink(q)}>Accedi per usare il diario</a>}
  </>
}

export function Personal({me}:{me:Viewer}){
  return <>
    <section className="editorial-intro section-panorama panorama-personal"><Figure kind="journal"/><small>BLISS WAY / SPAZIO PERSONALE</small><h1>Personal Universe</h1>
      <p>Un luogo per ritrovare le tue osservazioni, senza obiettivi competitivi.</p></section>
    {me?<Sessions/>:<a className="btn" href="?p=login&next=space">Accedi al tuo spazio</a>}
  </>
}
function Sessions(){
  const {submit,notice,busy}=useAction()
  const {data,failed,reload}=useLoad(async()=>{
    const [notes,history]=await Promise.all([db().from('journal').select('id',{head:true,count:'exact'}),
      db().from('practice_sessions').select('id,minutes,created_at').order('created_at',{ascending:false}).limit(50)])
    check(notes)
    return {count:notes.count,rows:check(history)??[]}
  })
  if(!data)return <Loading failed={failed} reload={reload}/>
  return <>
    <div className="grid">
      <article><small>01 / DIARIO</small><p>{data.count}</p><h2>Annotazioni</h2><a href="?p=journal">Il mio diario</a></article>
      <article><small>02 / MEDITAZIONE</small><p>{data.rows.length}</p><h2>Sessioni recenti</h2><a href="?p=practice">Meditation Studio</a></article>
      <article><small>03 / RICERCA</small><h2>Laboratorio</h2><a href="?p=lab">Osserva e rifletti</a></article>
    </div>
    <section className="panel"><h2>Storico delle pratiche</h2><p>Registra volontariamente una pratica svolta, senza classifiche.</p>
      <form method="post" onSubmit={submit(async f=>{
        check(await db().from('practice_sessions').insert({minutes:Number(field(f,'minutes'))}))
        reload()
      })}>
        {notice}
        <label>Durata<select name="minutes">{[5,10,20].map(n=><option key={n} value={n}>{n} minuti</option>)}</select></label>
        <button disabled={busy}>Registra sessione</button>
      </form>
      {!data.rows.length?<p>Nessuna sessione registrata.</p>:<ol>{data.rows.map(s=><li key={s.id}>{when(s.created_at)} · {s.minutes} minuti</li>)}</ol>}
    </section>
  </>
}
