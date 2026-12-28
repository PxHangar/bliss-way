import {Figure} from './figure'
import {useState} from 'react'
import {normalize} from './routes'
import {check,db,field,useAction,type Viewer} from './shared'

const books=[
  ['Quarta Via','Attenzione e osservazione di sé','P. D. Ouspensky — Frammenti di un insegnamento sconosciuto','attention self'],
  ['Buddhismo','Sofferenza, impermanenza e pratica','Dhammapada','attention ethics'],
  ['Zen','Presenza e pratica quotidiana','Shunryu Suzuki — Mente zen, mente di principiante','attention'],
  ['Taoismo','Armonia e non forzatura','Tao Te Ching','ethics'],
  ['Advaita Vedānta','Indagine sulla natura del sé','Upaniṣad','self'],
  ['Stoicismo','Giudizio e azione consapevole','Epitteto — Manuale','ethics self'],
  ['Mistica cristiana','Contemplazione e interiorità','Teresa d’Avila — Il castello interiore','self'],
  ['Sufismo','Ricerca spirituale e trasformazione','Rūmī — Masnavi','self ethics'],
  ['Psicologia','Processi mentali ed esperienza','William James — Principi di psicologia','attention self']
]
export function Library(){
  const [term,setTerm]=useState(''),[topic,setTopic]=useState('all')
  const visible=books.map(([name,desc,book,topics],i)=>({name,desc,book,topics,i})).filter(b=>
    (topic==='all'||b.topics.split(' ').includes(topic))&&normalize([b.name,b.desc,b.book].join(' ')).includes(normalize(term.trim())))
  return <>
    <section className="editorial-intro section-panorama panorama-library"><Figure kind="journal"/>
      <small>BLISS WAY / CONOSCENZA</small><h1>Bliss Library</h1><p>Studiare le tradizioni nel loro contesto, senza confonderne le differenze.</p>
    </section>
    <section className="section" aria-labelledby="atlas-title">
      <small>Bliss Atlas</small><h2 id="atlas-title">Esplora per tema</h2>
      <p>Le letture sono introduttive e non equivalgono a evidenze scientifiche. Le connessioni sono proposte di lettura, non equivalenze tra tradizioni.</p>
      <label>Cerca una tradizione o un testo<input id="atlas-query" type="search" placeholder="Zen, Epitteto…" value={term} onChange={e=>setTerm(e.target.value)}/></label>
      <div className="actions" aria-label="Filtri tematici">
        {Object.entries({all:'Tutti',attention:'Attenzione',self:'Il sé',ethics:'Etica e azione'}).map(([k,label])=>
          <button key={k} className="outline" aria-pressed={topic===k} onClick={()=>setTopic(k)}>{label}</button>)}
        <span role="status">{visible.length} percorsi visibili</span>
      </div>
      <nav className="subnav">{visible.map(b=><a key={b.i} href={'#atlas-'+b.i}>{b.name} ↗</a>)}</nav>
    </section>
    <div className="grid library-grid">{visible.map(({name,desc,book,i})=>
      <article id={'atlas-'+i} key={i}><small>0{i+1} / PERCORSO</small><h2>{name}</h2><p>{desc}</p>
        <details><summary>Lettura introduttiva</summary><p>{book}</p><p>Quali idee sono osservazioni, interpretazioni o ipotesi?</p></details>
      </article>)}</div>
  </>
}

export function Lab({me}:{me:Viewer}){
  const {notice,busy,submit}=useAction()
  return <>
    <section className="editorial-intro section-panorama panorama-lab"><Figure kind="path"/>
      <small>BLISS WAY / SPERIMENTAZIONE</small><h1>Bliss Lab</h1><p>Un metodo che impara dall’esperienza.</p>
    </section>
    <p><a href="?p=evolution">Esplora il protocollo Bliss Evolution →</a></p>
    <p>Conoscere → sperimentare → osservare → comprendere → integrare → condividere → rivedere.</p>
    <p>Documenta condizioni, durata, effetti e possibili difficoltà. Confronta anche le esperienze negative.</p>
    <a className="btn" href="?p=forum">Discuti una pratica</a>
    <section className="section"><h2>Osservazione personale, non ricerca clinica.</h2>
      <div className="grid">
        <article><h2>Prima</h2><p>Definisci domanda e condizioni.</p></article>
        <article><h2>Durante</h2><p>Osserva senza forzare. Interrompi in caso di disagio.</p></article>
        <article><h2>Dopo</h2><p>Annota risultati inattesi e limiti.</p></article>
      </div>
      {me?<form method="post" onSubmit={submit(async f=>{
        check(await db().from('journal').insert({body:field(f,'body')}))
        location.assign('?p=journal#storico')
      })}>
        {notice}
        <label>Domanda, condizioni, durata, osservazioni, limiti<textarea name="body" required maxLength={12000}/></label>
        <p>Salvato nel diario non cifrato. Evita dati sensibili.</p><button disabled={busy}>Salva nel diario</button>
      </form>:<a href="?p=login&next=lab">Accedi per registrare osservazioni</a>}
    </section>
  </>
}

export function Research(){
  return <>
    <section className="editorial-intro section-panorama panorama-research"><Figure kind="forum"/>
      <small>BLISS WAY / EVIDENZE</small><h1>Bliss Research</h1><p>Conoscere, distinguere, verificare.</p>
    </section>
    <p>Distinguere ipotesi filosofiche, testimonianze e risultati scientifici. La pratica non sostituisce cure mediche o psicologiche.</p>
    <p><a href="https://pubmed.ncbi.nlm.nih.gov/?term=mindfulness+meditation+systematic+review">Ricerca bibliografica su PubMed</a></p>
    <div className="grid">{Object.entries({
      'Revisioni sistematiche':'mindfulness meditation systematic review','Effetti indesiderati':'meditation adverse events systematic review',
      'Cognizione':'meditation attention cognition review','Metodologia':'mindfulness randomized controlled trial methodology'
    }).map(([label,query])=><article key={label}><h2>{label}</h2><a href={'https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(query)}>Esplora PubMed</a></article>)}</div>
    <p>Valuta campione, comparatore, limiti e conflitti di interesse.</p>
  </>
}
