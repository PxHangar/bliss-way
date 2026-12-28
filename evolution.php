<?php
if (!defined('BLISS_ENTRY')) { http_response_code(403); exit; }
?>
<section class="editorial-intro section-panorama panorama-evolution">
  <small>BLISS WAY / EVOLUTION · VERSIONE 0.1</small>
  <h1>Bliss Evolution</h1>
  <p>Una disciplina integrata per vivere con maggiore presenza, libertà interiore, equilibrio e responsabilità. Non una nuova fede, ma un metodo aperto, praticabile e correggibile.</p>
  <div class="actions"><a class="btn" href="#percorso">Inizia il percorso</a><a class="outline" href="#metodo">Scopri il metodo</a></div>
</section>
<section class="section" id="metodo">
  <h2>Un'unica pratica, molte radici</h2>
  <p>Non assumiamo che tutte le tradizioni dicano la stessa cosa. Selezioniamo strumenti compatibili con autonomia, esperienza, etica e conoscenze verificabili. Non promettiamo superiorità, illuminazione o serenità permanente.</p>
  <div class="grid library-grid">
    <article><h3>Presenza</h3><small>Vipassanā, Zen, Quarta Via</small><p>Osservare respiro, corpo, emozioni e pensieri. Riconoscere gli automatismi senza identificarsi completamente con essi.</p><p><strong>Pratica:</strong> durante un'attività ordinaria, senti i piedi, nota l'ambiente e riconosci il tuo stato interiore.</p></article>
    <article><h3>Discernimento</h3><small>Stoicismo e psicologia</small><p>Distinguere fatti, interpretazioni, bisogni e margini di azione.</p><p><strong>Pratica:</strong> davanti a un problema, scrivi cosa dipende da te e scegli un'azione concreta.</p></article>
    <article><h3>Accoglienza</h3><small>Buddhismo, Taoismo, ACT</small><p>Accettare l'esperienza presente senza rinunciare a cambiare condizioni dannose. Ridurre la lotta superflua con ciò che non controlliamo.</p><p><strong>Pratica:</strong> dai un nome a un'emozione, lasciale spazio e scegli come rispondere.</p></article>
    <article><h3>Connessione</h3><small>Compassione buddhista, cristianesimo contemplativo, sufismo</small><p>Coltivare gentilezza, ascolto e responsabilità, senza imporre credenze metafisiche.</p><p><strong>Pratica:</strong> compi ogni giorno un gesto utile a qualcuno, rispettando anche i tuoi confini.</p></article>
    <article><h3>Azione consapevole</h3><small>Stoicismo, Quarta Via, psicologia comportamentale</small><p>Tradurre la consapevolezza in scelte coerenti con i valori.</p><p><strong>Pratica:</strong> individua un automatismo e sperimenta una risposta alternativa, piccola e sostenibile.</p></article>
    <article><h3>Revisione</h3><small>Bliss Lab e metodo critico</small><p>Ogni insegnamento resta rivedibile. Un'esperienza personale è un dato soggettivo, non una prova universale.</p><p><strong>Pratica:</strong> registra benefici, assenza di effetti e difficoltà; modifica ciò che non funziona.</p></article>
  </div>
</section>
<section class="section">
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
<section class="section" id="percorso">
  <small>PERCORSO PILOTA · 90 GIORNI</small><h2>Dodici settimane di pratica e sei giorni di sintesi</h2>
  <p>Non è una prova da superare. Ripeti, riduci o interrompi una fase secondo le tue esigenze.</p>
  <div class="grid library-grid">
  <?php foreach ([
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
  ] as [$n,$title,$exercise,$question]): ?>
    <article><small><?=e($n)?> / FASE</small><h3><?=e($title)?></h3><p><?=e($exercise)?></p><p><strong>Diario:</strong> <?=e($question)?></p></article>
  <?php endforeach; ?>
  </div>
</section>
<section class="section">
  <h2>La giornata Bliss</h2>
  <div class="grid library-grid">
    <article><h3>Mattina · 5–15 min</h3><p>Bliss Meditation e scelta di un'intenzione concreta. Inizia da 5 minuti.</p><a href="?p=practice">Apri Meditation →</a></article>
    <article><h3>Durante il giorno · 1 min</h3><p>Una pausa BLISS prima di una risposta impulsiva, quando è possibile e sicuro. Non rimandare azioni urgenti.</p></article>
    <article><h3>Sera · 5 min</h3><p>Annota episodio, reazione, alternativa, risultato e difficoltà. Non è necessario condividere il diario.</p><a href="?p=journal">Apri Journal →</a></article>
  </div>
</section>
<section class="section">
  <h2>Verificare il cambiamento</h2>
  <p>All'inizio e ogni sette giorni, valuta facoltativamente da 0 a 10: serenità percepita, presenza, capacità di recuperare dopo uno stress, coerenza con i valori e qualità delle relazioni. Registra anche un episodio concreto, eventuali effetti indesiderati e fattori esterni. Le scale sono personali, non diagnostiche; nessun punteggio pubblico o obiettivo obbligatorio.</p>
  <p>Un progresso può essere riconoscere prima un impulso, chiedere aiuto o riparare un conflitto. Non equivale a eliminare tutte le emozioni difficili. Le variazioni non dimostrano che la pratica ne sia la causa.</p>
  <h3>Protocollo di evoluzione</h3>
  <p>Conoscere → formulare un'ipotesi → sperimentare con prudenza → osservare → confrontare → integrare o scartare → rivedere. In Bliss Lab proponi una pratica con fonte, istruzioni, durata, rischi, criteri di valutazione e risultati anche negativi. Le revisioni devono dichiarare motivazione, versione e limiti. Nessun insegnamento è sottratto alla critica.</p>
  <div class="actions"><a class="btn" href="?p=lab">Bliss Lab</a><a class="outline" href="?p=research">Research</a><a class="outline" href="?p=library">Library</a></div>
</section>
<section class="section">
  <h2>Libertà, sicurezza e fonti</h2>
  <p>La partecipazione è volontaria. Nessun culto del maestro, obbligo di confessione, isolamento, privazione del sonno, digiuno imposto o interruzione delle cure. La pratica non sostituisce assistenza medica o psicologica. Se provoca forte disagio, interrompi e rivolgiti a un professionista qualificato. Il diario non è cifrato rispetto agli amministratori del server: evita informazioni sensibili.</p>
  <p>Radici da approfondire: Satipaṭṭhāna Sutta (MN 10); Epitteto, Manuale; P. D. Ouspensky, Frammenti di un insegnamento sconosciuto; Daodejing; letteratura clinica su mindfulness e Acceptance and Commitment Therapy. Le fonti filosofiche non sono prove cliniche.</p>
  <p><a href="https://www.nccih.nih.gov/health/meditation-and-mindfulness-effectiveness-and-safety">NCCIH — meditazione, efficacia e sicurezza</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/?term=mindfulness+meditation+systematic+review">Rassegne scientifiche su PubMed</a></p>
</section>
