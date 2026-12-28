import {useEffect,useState} from 'react'
import {check,db,useAction,type Viewer} from './shared'
import type {Query} from './routes'

const plans={5:[1,1,1,1,1],10:[2,2,2,2,2],20:[3,5,4,4,4]}
const names=["Body · Centrarsi","Listen · Osservare","Investigate · Comprendere","Select · Accogliere e agire","Sustain · Dimorare e integrare"]
const instructions=["Siediti comodamente, occhi aperti o chiusi. Senti il contatto con la sedia e il pavimento. Lascia il respiro naturale; se concentrarti su di esso è sgradevole, osserva un oggetto o ascolta i suoni.","Nota pensieri, emozioni, sensazioni e ambiente. Quando ti distrai, ritorna gentilmente. Non devi fermare la mente né distaccarti dal corpo.","Se emerge un pensiero, riconoscilo come pensiero. Distingui quello che percepisci da quello che supponi. Non cercare ricordi dolorosi né risposte definitive sulla tua identità.","Lascia spazio a ciò che provi, senza obbligarti ad accettare situazioni dannose. Scegli un gesto concreto di cura, coraggio o gentilezza da compiere oggi.","Rimani in ascolto senza cercare una sensazione speciale. Guarda intorno, muovi mani e piedi, poi torna alle attività. Ricorda l'azione scelta e verifica più tardi come è andata."]

export default function Meditation({q,me}:{q:Query;me:Viewer}){
  const initial=q.min||q.duration
  const [minutes,setMinutes]=useState<5|10|20>(initial==='5'?5:initial==='10'?10:20)
  const total=minutes*60000
  const [remaining,setRemaining]=useState(total)
  const [deadline,setDeadline]=useState<number|null>(null)
  const [immersive,setImmersive]=useState(false)
  const [saved,setSaved]=useState(false)
  const action=useAction()
  const running=deadline!==null
  useEffect(()=>{
    if(deadline===null)return
    function tick(){
      const left=Math.max(0,Number(deadline)-performance.now())
      setRemaining(left)
      if(!left)setDeadline(null)
    }
    const timer=window.setInterval(tick,200)
    document.addEventListener('visibilitychange',tick)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
  },[deadline])
  useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setImmersive(false)}
    document.addEventListener('keydown',escape)
    return ()=>document.removeEventListener('keydown',escape)
  },[])
  function configure(n:5|10|20){
    setMinutes(n);setDeadline(null);setRemaining(n*60000);setSaved(false)
  }
  function toggle(){
    if(deadline!==null){
      setRemaining(Math.max(0,deadline-performance.now()))
      setDeadline(null)
    }else{
      setDeadline(performance.now()+(remaining||total))
      if(!remaining){setRemaining(total);setSaved(false)}
    }
  }
  const elapsed=total-remaining
  const sec=Math.ceil(remaining/1000)
  const duration=plans[minutes]
  const phase=duration.findIndex((_,i)=>elapsed<duration.slice(0,i+1).reduce((a,b)=>a+b)*60000)
  const start=running?'Pausa':!remaining?'Ricomincia':elapsed?'Riprendi':'Avvia'
  const status=running?'in corso':!remaining?'conclusa':elapsed?'in pausa':'pronta'
  return <>
    <section className="practice-intro section-panorama panorama-practice">
      <small>BLISS WAY / PRATICA</small><h1>Bliss Meditation</h1>
      <p>Cinque fasi, dal corpo alla vita quotidiana. Protocollo pilota 0.2, non clinicamente validato.</p>
    </section>
    <section id="studio" className={'panel meditation-studio time-'+minutes+(immersive?' focus-active':'')} aria-labelledby="studio-title">
      <div className="studio-copy">
        <small>LA TUA SESSIONE</small><h2 id="studio-title">Uno spazio per te.</h2>
        <p>Scegli la durata. Puoi fermarti quando vuoi, soprattutto se provi disagio.</p>
        <fieldset><legend>Durata</legend><div className="duration-options">
          {([5,10,20] as const).map(n=><label key={n}><input type="radio" name="duration" value={n} checked={n===minutes}
            disabled={running||(remaining>0&&elapsed>0)} onChange={()=>configure(n)}/>{n} min</label>)}
        </div></fieldset>
        <ol className="session-phases" id="session-phases">
          {duration.map((n,i)=><li key={i} aria-current={i===phase&&(running||elapsed>0)?'step':undefined}>{names[i]} · {n} min</li>)}
        </ol>
        <p id="phase-instruction" aria-live="polite">{remaining?instructions[phase]:'Sessione conclusa. Ritorna alle attività con calma e ricorda la tua azione concreta.'}</p>
      </div>
      <div className="studio-timer">
        <div className="timer-dial">
          <svg className="phase-ring" viewBox="0 0 300 300" fill="none" aria-hidden="true">
            <circle cx="150" cy="150" r="141" stroke="#424244" strokeWidth="2"/>
            <circle cx="150" cy="150" r="141" pathLength="100" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
              strokeDasharray={100*elapsed/total+' 100'} transform="rotate(-90 150 150)"/>
            {duration.map((_,i)=><path key={i} d="M150 2v14" stroke="currentColor" strokeWidth="2"
              transform={'rotate('+(360*duration.slice(0,i).reduce((a,b)=>a+b,0)/minutes)+' 150 150)'}/>)}
          </svg>
          <span id="phase-label">{!remaining?'Sessione conclusa':!elapsed&&!running?'Pronto per iniziare':names[phase]}</span>
          <div id="clock" role="timer" aria-label="Tempo rimanente">{String(Math.floor(sec/60)).padStart(2,'0')}:{String(sec%60).padStart(2,'0')}</div>
          <small>Un momento alla volta</small>
        </div>
        <progress id="session-progress" max={total/1000} value={elapsed/1000} aria-label="Avanzamento della pratica"/>
        <div className="actions">
          <button id="start" onClick={toggle}>{start}</button>
          <button id="reset" className="outline" onClick={()=>configure(minutes)}>Azzera</button>
          <p role="status">Sessione {status}.</p>
        </div>
        <button id="focus-mode" className="outline" aria-pressed={immersive} onClick={()=>setImmersive(!immersive)}>
          {immersive?'Esci dalla modalità immersiva':'Modalità immersiva'}
        </button>
        {!remaining&&me&&<>
          {action.notice}
          <button disabled={saved||action.busy} onClick={()=>action.run(async()=>{
            check(await db().from('practice_sessions').insert({minutes}));setSaved(true)
          })}>{saved?'Sessione registrata':'Registra sessione'}</button>
        </>}
      </div>
    </section>
    <section className="section"><small>PROTOCOLLO PILOTA 0.2</small><h2>Le cinque fasi della meditazione integrale</h2><div className="grid library-grid">{names.map((name,i) => <article key={name}><h3>{name}</h3><p>{instructions[i]}</p></article>)}</div><h3>Come praticare</h3><p>Inizia con 5 minuti al giorno per una settimana. Passa a 10 e poi, se utile e ben tollerato, a 20. Non serve aumentare la durata. Non usare apnea, iperventilazione, privazione del sonno o ricerca di stati alterati. Se avverti panico, disorientamento o disagio crescente, interrompi, orientati nell'ambiente e chiedi supporto qualificato se necessario. Non praticare mentre guidi. Non sostituisce cure mediche o psicologiche.</p><h3>La prova nella vita</h3><p>Nel diario annota la scelta concreta della quarta fase e il suo esito, compresi eventuali effetti indesiderati. Una sessione tranquilla non dimostra un cambiamento duraturo. Il protocollo integra elementi contemplativi e psicologici già esistenti; la sequenza BLISS è una proposta originale del progetto, non una tecnica di superiorità dimostrata.</p><div className="actions"><a className="btn" href="?p=evolution">Percorso Evolution</a><a className="outline" href="?p=journal">Journal</a><a className="outline" href="?p=lab">Lab</a></div></section>

  </>
}
