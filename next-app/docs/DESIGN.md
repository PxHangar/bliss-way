# Bliss Way · Portale e Community

## Un segno che segue la pratica

Il monogramma riunisce la «b» e la «w» su una linea continua. Il punto sopra la «w» prende il colore della durata scelta e accompagna chi avvia la pratica fino al timer. Il marchio è un collegamento alla home. Il suo disegno compare anche durante il caricamento e nell’icona della scheda del browser.

| Durata | Colore | Dove compare |
| --- | --- | --- |
| 5 minuti | Arancio | Punto, pulsante, filamenti, anello del timer |
| 10 minuti | Azzurro | Gli stessi elementi |
| 20 minuti | Rosa | Gli stessi elementi |

L'etichetta della durata rimane esplicita. Il selettore ha tre pulsanti radio nativi, raggiungibili con Tab e le frecce. La home genera la forma su Canvas con curve parametriche. Si può ruotare con un gesto orizzontale o con il pulsante di rotazione. Il pulsante di pausa controlla solo la grafica. Il conto alla rovescia comincia nello studio, premendo **Avvia**. I cinque segni dell'anello indicano l'inizio delle fasi in proporzione alla durata di ciascuna.

Chi preferisce movimenti ridotti vede una forma ferma e può animarla esplicitamente. Il disegno si interrompe anche fuori dal campo visivo o quando la scheda è nascosta. Il timer continua a misurare il tempo indipendentemente dal disegno.

## Navigare

La lente e Ctrl K o ⌘ K aprono la ricerca nelle sezioni. Provare «libri», «timer» e «discussioni». Le frecce verticali spostano il focus, Invio apre la destinazione ed Esc chiude la finestra. La ricerca nella Community resta dedicata ai contenuti del forum.

La bacheca riporta il totale di spazi, discussioni e risposte visibili. L'indice delle aree permette di esplorare gli spazi prima di entrare in uno di essi. Si vede subito a bacheca vuota. Con discussioni presenti, si apre da **Esplora per area**. Nomi e conteggi provengono dai risultati della sessione corrente. I segni delle aree identificano le categorie e non misurano il volume di attività.

## Confronto di progetto

| Riferimento consultato | Osservazione | Scelta per Bliss Way |
| --- | --- | --- |
| [Waking Up](https://www.wakingup.com/) e [Headspace](https://www.headspace.com/) | La pratica e i contenuti da esplorare hanno accessi distinti | La durata si sceglie in home. Metodo, percorso e diario restano raggiungibili separatamente. |
| [Endel](https://endel.io/) e [Calm](https://www.calm.com/) | L'intento guida la scelta iniziale | Il primo gesto parte dal tempo che la persona ha a disposizione. |
| [Patatap](https://www.patatap.com/) e [onformative](https://onformative.com/) | Il gesto dell’utente può modificare la composizione visiva | La forma reagisce al movimento e al tempo scelto. L'interazione è silenziosa. |
| [Are.na](https://www.are.na/) e [Discourse](https://www.discourse.org/features) | Le persone hanno bisogno di trovare sia un gruppo di contenuti sia una conversazione specifica | Indice per aree, collegamenti diretti agli spazi, ricerca testuale e anteprima dell’ultima risposta. |

## Risorse e verifiche

- L'immagine per la condivisione si trova in [opengraph-image.jpg](../app/opengraph-image.jpg). Rappresenta la forma iniziale di cinque minuti, generata dal motore della home. Il testo alternativo è in `app/opengraph-image.alt.txt`.
- Il segno è in `app/monogram.tsx` e la variante quadrata in `public/assets/bw.svg`. Aggiornare insieme le geometrie.
- La grafica è in `app/current.tsx` e `app/figure.tsx`. DM Sans e Fraunces Italic sono distribuiti localmente con le relative licenze OFL in `public/assets/fonts`.
- I percorsi storici `/classic` e `/beyond` conservano le proprie risorse.
- Il workflow crea l'archivio **bliss-way-layouts** per confrontare home e Community a 390 e 1440 pixel. Le immagini provengono da Chromium su Supabase locale, senza accesso a utenti reali. Sono disponibili per sette giorni nella pagina della singola esecuzione su GitHub Actions.
- Il restyling non richiede nuove variabili Vercel o migrazioni Supabase. Per l'installazione delle funzionalità amministrative e dei nuovi oggetti Community consultare il [README](../README.md).
