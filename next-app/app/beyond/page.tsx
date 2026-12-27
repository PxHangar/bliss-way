import './beyond.css'
import Script from 'next/script'
import OriginalHome from '../original-home'

export const dynamic='force-dynamic'

export default function Page(){
  return <OriginalHome beyond>
    <Script src="/assets/beyond.js"/>
    <section className="cosmos-hero"><div className="cosmos-copy"><span className="hero-brand">BLISS WAY</span><span className="kicker"><i></i> UNA VIA APERTA ALL’ESPERIENZA</span><h1>La coscienza<br/>come <em>possibilità.</em></h1><p>Esplora l’esperienza umana attraverso pratica, conoscenza e ricerca interiore. Una via aperta, senza dogmi né destinazioni imposte.</p><div className="actions"><a className="btn" href="/?p=practice&amp;duration=5">Entra nella pratica <span aria-hidden="true">↗</span></a><a className="outline" href="#compass">Esplora il tuo universo</a></div></div><div className="cosmos-scene"><canvas id="cosmos" aria-hidden="true"></canvas><div className="cosmos-caption"><span>EMERGENZA / IDENTITÀ IN MOVIMENTO</span><span><button id="motion-toggle" type="button" className="outline" hidden aria-pressed="false">Ferma animazione</button></span></div></div><div className="hero-index"><span>01 — PRESENZA</span><span>02 — CONNESSIONE</span><span>03 — EVOLUZIONE</span></div></section>
<section className="compass-section" id="compass" aria-labelledby="compass-title"><div className="compass-copy"><span className="kicker">01 / BUSSOLA INTERATTIVA</span><h2 id="compass-title">Non esiste<br/>un solo <em>cammino.</em></h2><p>Ogni momento apre una possibilità. Scegli la tua direzione: non registriamo questa scelta nel tuo profilo.</p><p id="orbit-description" className="orbit-description" aria-live="polite">Esplora una delle quattro direzioni.</p></div><div className="orbit-map"><div className="orbit-core" aria-hidden="true"><img src="/assets/emergence.svg" alt=""/><span>QUI / ORA</span></div><a className="orbit-node orbit-north" href="/?p=practice&amp;duration=5" data-desc="Una pausa di cinque minuti, senza obiettivi da raggiungere."><span>01</span><strong>Presenza</strong><small>Pratica ↗</small></a><a className="orbit-node orbit-east" href="/?p=library" data-desc="Incontra tradizioni e prospettive senza confonderne le differenze."><span>02</span><strong>Conoscenza</strong><small>Atlante ↗</small></a><a className="orbit-node orbit-south" href="/?p=journal" data-desc="Uno spazio personale per annotare ciò che osservi."><span>03</span><strong>Interiorità</strong><small>Diario ↗</small></a><a className="orbit-node orbit-west" href="/?p=forum" data-desc="Condividi domande ed esperienze con la comunità."><span>04</span><strong>Connessione</strong><small>Community ↗</small></a></div></section>
<section className="dimension-section"><div className="section-heading"><span className="kicker">02 / DIMENSIONI</span><h2>Un universo da esplorare.</h2></div><div className="dimension-grid">{[
      ['practice','01','Meditation','Abitare il presente.','orb'],
      ['library','02','Atlas','Tradizioni e prospettive.','atlas'],
      ['journal','03','Journal','Osservare senza giudicare.','journal'],
      ['lab','04','Lab','Sperimentare e comprendere.','lab'],
      ['forum','05','Community','La ricerca condivisa.','community'],
      ['research','06','Research','Distinguere ipotesi e prove.','research'],
      ['space','07','Personal Universe','Ritrovare il proprio percorso.','personal']
    ].map(([route,n,title,desc,kind])=><a key={route} className={'dimension-card dimension-'+kind} href={'/?p='+route}>
      <span className="dimension-art" aria-hidden="true"/><span className="kicker">{n} / DIMENSIONE</span>
      <h3>{title}</h3><p>{desc}</p><span className="dimension-arrow" aria-hidden="true">↗</span>
    </a>)}</div></section>
<section className="manifesto-band"><span className="kicker">03 / PRINCIPI</span><h2>La libertà di<br/><em>non sapere.</em></h2><div><p>Esperienza, discernimento, autonomia e condivisione. Una ricerca aperta, senza culto del maestro né verità imposte.</p><a className="outline" href="/?p=manifesto">Leggi il manifesto ↗</a></div></section>
    <section className="faq"><h2>Domande aperte</h2><details><summary>Bliss Way è una religione?</summary><p>No. È una via aperta di ricerca interiore.</p></details><details><summary>La pratica sostituisce le cure?</summary><p>No. Non sostituisce cure mediche o psicologiche.</p></details></section>
  </OriginalHome>
}
