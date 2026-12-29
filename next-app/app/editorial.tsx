import {useRef,useState} from 'react'
import {HomeScene} from './home-film'
import {Figure} from './figure'
import {durations,plans,names,instructions} from './session-plan'

export function Home() {
  const [mode,setMode]=useState(0)
  const minutes=durations[mode]
  const preview=useRef<HTMLDialogElement>(null)
  const studio='?p=practice&min='+minutes+'#studio'
  return <>
    <section className={'hero time-'+minutes} aria-labelledby="home-title">
      <div className="hero-copy">
        <div className="eyebrow"><span className="signal" aria-hidden="true"><i/><i/><i/><i/><i/></span>L’arte di vivere consapevolmente</div>
        <h1 id="home-title">Abita il<br/><em>presente<span>.</span></em></h1>
        <p>Medita, scrivi, confrontati. Uno spazio per ritrovare il tuo ritmo, ogni giorno.</p>
      </div>
      <HomeScene mode={mode}/>
      <div className="session-choice">
        <div className="time-actions">
          <fieldset className="time-picker">
            <legend className="sr-only">Durata della meditazione</legend>
            {durations.map((n,i)=><label key={n}>
              <input type="radio" name="minutes" value={n} checked={mode===i} onChange={()=>setMode(i)}/>
              <span>{n} min</span>
            </label>)}
          </fieldset>
          <a className="btn go" href={studio} aria-label={'Medita per '+minutes+' minuti'}>
            <span className="play" aria-hidden="true"/>Medita ora
          </a>
        </div>
        <div className="session-hint">
          <button type="button" className="preview-session" aria-haspopup="dialog" onClick={()=>preview.current?.showModal()}>
            Scopri le 5 fasi <span className="arrow ne" aria-hidden="true"/>
          </button>
          <span>Senza registrazione</span>
        </div>
      </div>
      <dialog ref={preview} className="session-preview" aria-labelledby="plan-title">
        <div className="plan-heading"><h2 id="plan-title">La pratica di {minutes} minuti</h2>
          <button type="button" onClick={()=>preview.current?.close()} aria-label="Chiudi anteprima">×</button>
        </div>
        <div className="plan-steps" key={minutes}>
          {plans[minutes].map((n,i)=><details key={i} name="phases">
            <summary><span className="initial">{names[i][0]}</span>{names[i].split(' · ')[1]}<small>{n} min</small></summary>
            <p>{instructions[i]}</p>
          </details>)}
        </div>
        <a className="btn open-timer" href={studio}>Apri il timer <span className="arrow" aria-hidden="true"/></a>
      </dialog>
    </section>
    <nav className="pathways" aria-label="Spazi di Bliss Way">
      <div className="path-forum">
        <Figure kind="forum"/>
        <a className="path-title" href="?p=forum">Community<span className="arrow ne" aria-hidden="true"/></a>
        <div className="quick-links">
          <a href="?p=forum&ordine=aperte#elenco">Senza risposta</a>
          <a href="?p=forum&vista=spazi#elenco">Tutti gli spazi</a>
        </div>
      </div>
      <div className="path-evolution">
        <Figure kind="path"/>
        <a className="path-title" href="?p=evolution">Evolution<span className="arrow ne" aria-hidden="true"/></a>
        <div className="quick-links">
          <a href="?p=evolution#percorso">Inizia il percorso</a>
          <a href="?p=evolution#metodo">Metodo</a>
        </div>
      </div>
      <div className="path-journal">
        <Figure kind="journal"/>
        <a className="path-title" href="?p=journal">Diario personale<span className="arrow ne" aria-hidden="true"/></a>
        <div className="quick-links">
          <a href="?p=journal&sezione=nota#nota">Nota libera</a>
          <a href="?p=journal&sezione=riflessione#riflessione">Riflessione</a>
        </div>
      </div>
    </nav>
    <section className="chapter">
        <div><small>Bliss Evolution</small><h2>90 giorni di pratica</h2></div>
        <div>
            <p>Parti da cinque minuti di attenzione al corpo. Ogni settimana trovi un esercizio da provare e una domanda per il diario. Segui il tuo ritmo.</p>
            <a className="text-link" href="?p=evolution">Scopri il metodo <span className="arrow" aria-hidden="true"></span></a>
        </div>
    </section>
    <section className="chapter">
        <div><small>Approfondimenti</small><h2>Oltre la pratica</h2></div>
        <div className="index-links">
            <a href="?p=manifesto">Il manifesto <span className="arrow ne" aria-hidden="true"></span></a>
            <a href="?p=library">Biblioteca <span className="arrow ne" aria-hidden="true"></span></a>
            <a href="?p=lab">Bliss Lab <span className="arrow ne" aria-hidden="true"></span></a>
            <a href="?p=research">Ricerca <span className="arrow ne" aria-hidden="true"></span></a>
        </div>
    </section>
    <section className="chapter">
        <h2>Domande frequenti</h2>
        <div>
            <details><summary>Bliss Way è una religione?</summary><p>È una via aperta di ricerca interiore, senza dogmi né culto del maestro. Ciascuno conserva la propria libertà di giudizio.</p></details>
            <details><summary>Serve un account per meditare?</summary><p>Puoi usare il timer e seguire il percorso liberamente. Accedi per scrivere nel diario o partecipare alle discussioni.</p></details>
            <details><summary>La pratica sostituisce le cure?</summary><p>No. Non sostituisce cure mediche o psicologiche.</p></details>
        </div>
    </section>
  </>
}

export function Manifesto() {
  return <>
<section className="manifesto-hero section-panorama panorama-manifesto"><Figure kind="forum"/><div><small>BLISS WAY / MANIFESTO</small><h1>La pienezza<br/>del presente.</h1><p>Una via aperta di ricerca interiore, senza dogmi né verità imposte.</p></div></section>
<section className="manifesto-intro"><span className="eyebrow">IL SIGNIFICATO DEL CAMMINO</span><h2>Un'essenza, un percorso, una pratica.</h2><div className="manifesto-three"><article><small>01 / ESSENZA</small><h3>BLISS</h3><p>La pienezza del presente.</p></article><article><small>02 / PERCORSO</small><h3>BLISS WAY</h3><p>Il cammino di ricerca interiore.</p></article><article><small>03 / PRATICA</small><h3>BLISS Meditation</h3><p>La pratica contemplativa.</p></article></div></section>
<section className="manifesto-principles"><span className="eyebrow">I NOSTRI PRINCIPI</span><h2>Una via senza dogmi.</h2><div className="principle-grid">{Object.entries({'Universalità':'Una ricerca aperta a tutti, oltre le appartenenze.','Libertà':'Nessuna verità imposta. Ogni idea può essere discussa.','Esperienza':'Osservare direttamente ciò che viviamo.','Discernimento':'Le esperienze soggettive non equivalgono a prove scientifiche.','Evoluzione':'Rimanere aperti alla revisione delle proprie idee.','Condivisione':'Confrontarsi nel rispetto reciproco.','Autonomia':'Nessun culto del maestro. Ciascuno conserva la propria libertà di giudizio.'}).map(([k,v])=><article key={k}><h3>{k}</h3><p>{v}</p></article>)}</div></section>
<section className="manifesto-end"><small>PRESENZA · PACE · CONNESSIONE · EVOLUZIONE</small><h2>Il cammino si arricchisce insieme.</h2><div className="actions"><a className="btn" href="?p=practice">Inizia la pratica</a><a className="outline" href="?p=forum">Esplora la community</a></div></section>
  </>
}

export function Evolution() {
  return <>
<section className="editorial-intro section-panorama panorama-evolution"><Figure kind="path"/>
  <small>BLISS WAY / EVOLUTION · VERSIONE 0.1</small>
  <h1>Bliss Evolution</h1>
  <p>Una disciplina integrata per vivere con maggiore presenza, libertà interiore, equilibrio e responsabilità. Non una nuova fede, ma un metodo aperto, praticabile e correggibile.</p>
  <div className="actions"><a className="btn" href="#percorso">Inizia il percorso</a><a className="outline" href="#metodo">Scopri il metodo</a></div>
</section>
<section className="section" id="metodo">
  <h2>Un'unica pratica, molte radici</h2>
  <p>Non assumiamo che tutte le tradizioni dicano la stessa cosa. Selezioniamo strumenti compatibili con autonomia, esperienza, etica e conoscenze verificabili. Non promettiamo superiorità, illuminazione o serenità permanente.</p>
  <div className="grid library-grid">
    <article><h3>Presenza</h3><small>Vipassanā, Zen, Quarta Via</small><p>Osservare respiro, corpo, emozioni e pensieri. Riconoscere gli automatismi senza identificarsi completamente con essi.</p><p><strong>Pratica:</strong> durante un'attività ordinaria, senti i piedi, nota l'ambiente e riconosci il tuo stato interiore.</p></article>
    <article><h3>Discernimento</h3><small>Stoicismo e psicologia</small><p>Distinguere fatti, interpretazioni, bisogni e margini di azione.</p><p><strong>Pratica:</strong> davanti a un problema, scrivi cosa dipende da te e scegli un'azione concreta.</p></article>
    <article><h3>Accoglienza</h3><small>Buddhismo, Taoismo, ACT</small><p>Accettare l'esperienza presente senza rinunciare a cambiare condizioni dannose. Ridurre la lotta superflua con ciò che non controlliamo.</p><p><strong>Pratica:</strong> dai un nome a un'emozione, lasciale spazio e scegli come rispondere.</p></article>
    <article><h3>Connessione</h3><small>Compassione buddhista, cristianesimo contemplativo, sufismo</small><p>Coltivare gentilezza, ascolto e responsabilità, senza imporre credenze metafisiche.</p><p><strong>Pratica:</strong> compi ogni giorno un gesto utile a qualcuno, rispettando anche i tuoi confini.</p></article>
    <article><h3>Azione consapevole</h3><small>Stoicismo, Quarta Via, psicologia comportamentale</small><p>Tradurre la consapevolezza in scelte coerenti con i valori.</p><p><strong>Pratica:</strong> individua un automatismo e sperimenta una risposta alternativa, piccola e sostenibile.</p></article>
    <article><h3>Revisione</h3><small>Bliss Lab e metodo critico</small><p>Ogni insegnamento resta rivedibile. Un'esperienza personale è un dato soggettivo, non una prova universale.</p><p><strong>Pratica:</strong> registra benefici, assenza di effetti e difficoltà; modifica ciò che non funziona.</p></article>
  </div>
</section>
<section className="section">
  <h2>Il ciclo BLISS</h2>
  <p>Un promemoria operativo originale del progetto, non una teoria scientificamente validata.</p>
  <ol>
    <li><strong>B — Body / Centrarsi:</strong> sentire il corpo e il contatto con l'ambiente.</li>
    <li><strong>L — Listen / Osservare:</strong> riconoscere pensieri, emozioni e impulsi senza giudicarsi.</li>
    <li><strong>I — Investigate / Comprendere:</strong> distinguere il fatto dalla propria interpretazione e individuare il bisogno.</li>
    <li><strong>S — Select / Accogliere e agire:</strong> scegliere una risposta rispettosa, realistica e coerente con i valori.</li>
    <li><strong>S — Sustain / Dimorare e rivedere:</strong> restare presenti, poi verificare gli effetti e adattare la pratica.</li>
  </ol>
  <p><strong>Esempio:</strong> ricevi una critica. Nota la tensione, riconosci l'impulso a difenderti, separa le parole ricevute dalle tue supposizioni, chiedi un chiarimento o stabilisci un confine, quindi osserva le conseguenze.</p>
</section>
<section className="section" id="percorso">
  <small>PERCORSO PILOTA · 90 GIORNI</small><h2>Dodici settimane di pratica e sei giorni di sintesi</h2>
  <p>Non è una prova da superare. Ripeti, riduci o interrompi una fase secondo le tue esigenze.</p>
  <div className="grid library-grid">
  {[
    ['01','Presenza corporea','5 minuti di attenzione ai piedi e al respiro naturale.','Quando mi accorgo di essere distratto?'],
    ['02','Osservazione dei pensieri','Nota un pensiero come evento mentale, senza doverlo seguire.','Quali pensieri ritornano?'],
    ['03','Emozioni e impulsi','Nomina un’emozione e attendi prima di una risposta non urgente.','Quale scelta si apre?'],
    ['04','Impermanenza','Osserva come una sensazione ordinaria cambia nel tempo.','Cosa cambia senza il mio intervento?'],
    ['05','Fatti e interpretazioni','Scrivi un fatto, una interpretazione e una alternativa plausibile.','Cosa so davvero?'],
    ['06','Controllo e accettazione','Distingui azioni possibili, influenze e condizioni non controllabili.','Quale passo posso fare?'],
    ['07','Automatismi','Individua un innesco ricorrente e prova una risposta alternativa.','Che conseguenza ha avuto?'],
    ['08','Valori e azione','Scegli un valore e realizzalo con una piccola azione quotidiana.','Ho agito in modo coerente?'],
    ['09','Compassione','Pratica ascolto attento e un gesto di gentilezza verso te e gli altri.','Ho rispettato i confini?'],
    ['10','Relazioni','Esprimi un bisogno senza accusare; ascolta la risposta.','Cosa ho imparato dall’altro?'],
    ['11','Non forzatura','Semplifica un impegno superfluo e lascia spazio al riposo.','Dove confondo sforzo e controllo?'],
    ['12','Integrazione','Applica il ciclo BLISS a un episodio reale ogni giorno.','Quali strumenti mi aiutano davvero?'],
    ['85–90','Sintesi e nuovo ciclo','Rileggi le osservazioni, conserva ciò che aiuta e scegli un nuovo obiettivo.','Cosa mantengo, modifico o abbandono?']
  ].map(([n,title,exercise,question])=><article key={n}><small>{n} / FASE</small><h3>{title}</h3><p>{exercise}</p><p><strong>Diario:</strong> {question}</p></article>)}
  </div>
</section>
<section className="section">
  <h2>La giornata Bliss</h2>
  <div className="grid library-grid">
    <article><h3>Mattina · 5–15 min</h3><p>Bliss Meditation e scelta di un'intenzione concreta. Inizia da 5 minuti.</p><a href="?p=practice">Apri Meditation →</a></article>
    <article><h3>Durante il giorno · 1 min</h3><p>Una pausa BLISS prima di una risposta impulsiva, quando è possibile e sicuro. Non rimandare azioni urgenti.</p></article>
    <article><h3>Sera · 5 min</h3><p>Annota episodio, reazione, alternativa, risultato e difficoltà. Non è necessario condividere il diario.</p><a href="?p=journal">Apri Journal →</a></article>
  </div>
</section>
<section className="section">
  <h2>Verificare il cambiamento</h2>
  <p>All'inizio e ogni sette giorni, valuta facoltativamente da 0 a 10: serenità percepita, presenza, capacità di recuperare dopo uno stress, coerenza con i valori e qualità delle relazioni. Registra anche un episodio concreto, eventuali effetti indesiderati e fattori esterni. Le scale sono personali, non diagnostiche; nessun punteggio pubblico o obiettivo obbligatorio.</p>
  <p>Un progresso può essere riconoscere prima un impulso, chiedere aiuto o riparare un conflitto. Non equivale a eliminare tutte le emozioni difficili. Le variazioni non dimostrano che la pratica ne sia la causa.</p>
  <h3>Protocollo di evoluzione</h3>
  <p>Conoscere → formulare un'ipotesi → sperimentare con prudenza → osservare → confrontare → integrare o scartare → rivedere. In Bliss Lab proponi una pratica con fonte, istruzioni, durata, rischi, criteri di valutazione e risultati anche negativi. Le revisioni devono dichiarare motivazione, versione e limiti. Nessun insegnamento è sottratto alla critica.</p>
  <div className="actions"><a className="btn" href="?p=lab">Bliss Lab</a><a className="outline" href="?p=research">Research</a><a className="outline" href="?p=library">Library</a></div>
</section>
<section className="section">
  <h2>Libertà, sicurezza e fonti</h2>
  <p>La partecipazione è volontaria. Nessun culto del maestro, obbligo di confessione, isolamento, privazione del sonno, digiuno imposto o interruzione delle cure. La pratica non sostituisce assistenza medica o psicologica. Se provoca forte disagio, interrompi e rivolgiti a un professionista qualificato. Il diario non è cifrato rispetto agli amministratori del server: evita informazioni sensibili.</p>
  <p>Radici da approfondire: Satipaṭṭhāna Sutta (MN 10); Epitteto, Manuale; P. D. Ouspensky, Frammenti di un insegnamento sconosciuto; Daodejing; letteratura clinica su mindfulness e Acceptance and Commitment Therapy. Le fonti filosofiche non sono prove cliniche.</p>
  <p><a href="https://www.nccih.nih.gov/health/meditation-and-mindfulness-effectiveness-and-safety">NCCIH — meditazione, efficacia e sicurezza</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/?term=mindfulness+meditation+systematic+review">Rassegne scientifiche su PubMed</a></p>
</section>
  </>
}
