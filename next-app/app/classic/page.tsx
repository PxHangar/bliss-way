import './style.css'
import './experience.css'
import OriginalHome from '../original-home'

export const dynamic='force-dynamic'

export default function Page(){
  return <OriginalHome>
    <section className="hero"><div className="hero-copy"><small>PRESENZA · PACE · CONNESSIONE · EVOLUZIONE</small><h1>L'arte di vivere consapevolmente.</h1><p>Una via aperta di ricerca interiore. Nessun dogma, nessuna verità imposta. Coltiviamo la pace nel presente attraverso esperienza, discernimento e condivisione.</p><div className="actions"><a className="btn" href="/?p=practice">Inizia la pratica</a><a className="outline" href="/?p=forum">Esplora la comunità</a></div></div><figure className="hero-visual"><img className="heroart" src="/assets/landscape.svg" alt="Paesaggio astratto con colline e sole" width="640" height="440"/><figcaption>01 / Presenza · Il valore del momento</figcaption></figure></section>
    <section className="pathways" aria-labelledby="pathways-title"><div><small>IL TUO TEMPO, IL TUO PERCORSO</small><h2 id="pathways-title">Da dove vuoi iniziare?</h2></div><a href="/?p=practice"><span>01 / PRATICA</span><strong>Fermati un momento</strong><small>Sessioni da 5, 10 o 20 minuti →</small></a><a href="/?p=journal"><span>02 / OSSERVAZIONE</span><strong>Ascolta ciò che vivi</strong><small>Il tuo diario personale →</small></a><a href="/?p=library"><span>03 / CONOSCENZA</span><strong>Esplora nuove prospettive</strong><small>Tradizioni e ricerca →</small></a></section>
    <section className="section"><small>ESPLORA BLISS WAY</small><h2>Un percorso, molte possibilità</h2><div className="grid features">{[
      ['manifesto','01','Una filosofia aperta','Libertà, discernimento e autonomia.'],
      ['practice','02','Meditazione quotidiana','Ritrova il presente con una pratica guidata.'],
      ['lab','03','Un metodo in evoluzione','Sperimenta, osserva e integra.'],
      ['forum','04','Una comunità di ricerca','Condividi esperienze e domande.'],
      ['journal','05','Il diario personale','Uno spazio per le tue osservazioni.'],
      ['research','06','Esperienza e scienza','Distingui testimonianze, ipotesi e prove.']
    ].map(([p,n,t,d])=><article key={p}><small>{n}</small><h3>{t}</h3><p>{d}</p><a href={'/?p='+p}>Esplora →</a></article>)}</div></section>
    <section className="values"><small>IL NOSTRO APPROCCIO</small><h2>Una via senza dogmi</h2><div className="grid">{Object.entries({
      Libertà:'Nessuna verità imposta.',Esperienza:'Osservare direttamente.',
      Discernimento:'Distinguere ipotesi e prove.',Condivisione:'Confrontarsi nel rispetto.'
    }).map(([k,v])=><article key={k}><h3>{k}</h3><p>{v}</p></article>)}</div></section>
    <section className="section invite"><h2>Il cammino si arricchisce insieme.</h2><p>Entra nella community o approfondisci il manifesto.</p><a className="btn" href="/?p=forum">Community</a> <a className="outline" href="/?p=manifesto">Il manifesto</a></section>
    <section className="faq"><h2>Domande frequenti</h2><details><summary>Bliss Way è una religione?</summary><p>È una via aperta di ricerca interiore, senza dogmi né culto del maestro.</p></details><details><summary>La pratica sostituisce le cure?</summary><p>No. Non sostituisce cure mediche o psicologiche.</p></details></section>
  </OriginalHome>
}
