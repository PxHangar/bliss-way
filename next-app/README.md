# Bliss Way · Next.js e Supabase

L'applicazione è in `next-app` sul branch `migration-nextjs`. Il codice PHP nella radice resta il riferimento storico. Per i contenuti del percorso vedi [The Bliss Way Handbook](docs/BLISS-HANDBOOK.md).

Per il nuovo monogramma, le interazioni, il confronto con altri siti e le schermate di collaudo vedi [Portale e Community](docs/DESIGN.md).

## Riferimenti della migrazione

| Branch PHP | Elementi utilizzati |
| --- | --- |
| `main`, `design/bliss-way-experience` | Home storica in `/classic`, permessi, gestione board, registro e moderazione |
| `fix/meditation-timer` | Gestione del tempo residuo, pausa e ripresa |
| `design/editorial-redesign` | Confronto della gerarchia editoriale e dello studio di meditazione |
| `design/living-awareness`, `feature/platform-evolution` | Spazio personale, sessioni, modifica ed esportazione del diario, limiti di pubblicazione |
| `design/beyond-awareness` | Home in `/beyond`, bussola, tema e animazione, filtri Atlas, spunti, ricerca rapida e modalità immersiva |
| `feature/bliss-evolution-path` | Metodo, ciclo BLISS, dodici settimane, sei giorni di sintesi e schede personali |
| `design/bliss-evolution-ui` | Riferimento principale del 26 dicembre 2026. Home, navigazione, stile, DM Sans, timer in cinque fasi, portale Community e discussioni |

La home attuale integra il nuovo selettore della durata. Il percorso principale è `/`. I link originali `?p=practice&min=5#studio`, `?p=forum&vista=spazi`, `?p=topic&id=…&risposta=…`, `?p=journal`, `?p=space` e `?p=admin` funzionano anche passando da `/index.php`. I link dalle due home storiche aprono le sezioni attuali. Gli identificativi dei messaggi importati possono cambiare. Vedi [Importazione MySQL](docs/IMPORTAZIONE.md).

## Avvio

Usare Node.js 22 aggiornato e npm. Dalla directory `next-app` eseguire

```sh
cp .env.example .env.local
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

Compilare `.env.local` prima della build con `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` del progetto di prova. È supportata anche la chiave anon legacy. Entrambe le variabili sono pubbliche. Tenere fuori dal repository password, URL di connessione PostgreSQL, chiavi secret/service_role ed esportazioni private. Le sezioni editoriali e il timer funzionano anche senza Supabase.

## Supabase

1. Prima di intervenire, creare un backup e provarne il ripristino in un ambiente separato. Per un progetto già usato verificare schema e cronologia delle migrazioni. Se divergono dal repository, confrontare le definizioni e riconciliare le differenze prima di proseguire.
2. Eseguire come proprietario, nell'ordine indicato, solo i file **non ancora applicati** in `supabase/migrations`. Ogni file è transazionale. L'iniziale è destinata a un progetto vuoto. Se esistono già le tabelle dell'iniziale, partire dalla seconda migrazione. Non eseguire reset, né gli script MySQL della radice.

   | File | Effetto |
   | --- | --- |
   | `202612270001_initial.sql` | Solo installazione nuova. Tabelle, trigger sui nuovi utenti e 21 board |
   | `202612270002_community_admin.sql` | Ruoli e operazioni tracciate, viste Community, RLS del diario e sessioni private |
   | `202612270003_returning.sql` | Lettura dell'identificativo dopo la pubblicazione, con verifica della visibilità sulla nuova riga |
   | `202612270004_security.sql` | Visibilità dei referenti ed eventi di sicurezza per il Founder |

3. In Authentication attivare email e password, conferma indirizzo, password di almeno 10 caratteri, limiti di invio e di accesso e SMTP per il dominio verificato. L'app invia il nome pubblico nei metadati `name`. La password non viene importata da MySQL. Il trigger valida il nome e ignora richieste di ruolo nei metadati. I controlli sulla robustezza nel browser vanno affiancati dalle impostazioni di Auth. Il modulo non invia token CAPTCHA, quindi integrare il widget prima di abilitare l'obbligo di CAPTCHA.
4. Impostare Site URL sull'origine HTTPS effettiva. Autorizzare in Redirect URLs solo le origini controllate, includendo i percorsi con parametri per il rientro dopo conferma e `/?p=password`. Configurare anche `http://localhost:3000` nel progetto di sviluppo. Verificare su caselle di prova registrazione, conferma, password dimenticata, cambio password, scadenza del link e uscita.
5. Creare un account dal sito e confermare l'email. Verificare personalmente UUID e titolare. Per il primo Founder eseguire nel SQL Editor il comando seguente dopo la sostituzione del segnaposto. Deve essere restituita una sola riga. L'interfaccia non può assegnare né rimuovere il ruolo Founder.

   ```sql
   update public.profiles p set role='founder'
   from auth.users u
   where u.id=p.id and p.id='UUID_VERIFICATO'::uuid
     and u.email_confirmed_at is not null and not p.suspended
     and not exists(select from public.profiles where role='founder')
   returning p.id,p.name,p.role;
   ```

6. In Authentication → Audit Logs abilitare la scrittura degli eventi nel database se si desidera includere gli eventi Auth in Gestione → Sicurezza. Vengono letti solo il tipo di evento e la data per le azioni previste. Le modifiche a ruoli, sospensioni e nomi riservati sono registrate anche senza questa opzione. Per gli errori di autenticazione verificare anche i log di Auth nel dashboard.
7. Per i dati XAMPP seguire la procedura di [importazione privata](docs/IMPORTAZIONE.md). Eseguire prima una prova con una copia dei dati. Nessuna migrazione automatica usa credenziali MySQL.

## Community su installazioni esistenti

Se è presente **solo** la migrazione iniziale, dopo il backup si può eseguire direttamente [upgrade-community.sql](scripts/upgrade-community.sql) nel SQL Editor del progetto. Lo script applica le migrazioni 0002, 0003 e 0004 in un'unica transazione e si ferma se trova un'installazione già aggiornata o parziale. Usarlo in alternativa ai tre file singoli. Chi gestisce la cronologia con la CLI deve usare le migrazioni singole. Per rigenerare il file dopo una modifica usare `node scripts/build-upgrade.mjs`.

Se Supabase restituisce `PGRST205` per `community_spaces` o `PGRST202` per `forum_page`, la Community legge le tabelle iniziali con la sessione corrente e le relative policy RLS. Anche l'accesso al profilo verifica la sospensione tramite `active_member` se manca `my_profile`. I dinieghi di autorizzazione non attivano questa modalità. La pubblicazione non ripete gli inserimenti.

Applicare comunque le migrazioni mancanti dalla seconda in poi per referenti, limiti di pubblicazione, funzioni amministrative, paginazione lato database e storico delle pratiche. Se gli oggetti sono presenti nel progetto giusto ma PostgREST non li trova, aggiornare la cache con `notify pgrst, 'reload schema';` nel SQL Editor. Evitare di rieseguire la migrazione iniziale. Per verificare una modifica aprire l'URL del branch aggiornato, perché gli URL di un singolo deploy Vercel restano associati a quella build.

## Accessi

| Ruolo | Operazioni |
| --- | --- |
| Ospite | Contenuti pubblici, timer e board pubbliche |
| Membro attivo | Proprio diario e sessioni, board per iscritti, discussioni, risposte e segnalazioni secondo i permessi |
| Moderatore | Board staff, gestione discussioni, risposte nascoste, segnalazioni |
| Admin | Anche gestione di membri e moderatori, board, referenti e lettura del registro |
| Founder | Anche nomina e gestione degli admin, nomi riservati ed eventi di sicurezza |

L'account sospeso conserva solo la lettura pubblica e viene disconnesso dall'app. Nessuno può cambiare il proprio ruolo, sospendersi o amministrare un Founder. I referenti sono membri attivi dello staff. I loro incarichi cessano alla sospensione o al passaggio a membro. Le board archiviate restano leggibili secondo i permessi.

I controlli avvengono in PostgreSQL anche per richieste dirette alle API. Le viste del portale usano `security_invoker`. I comandi amministrativi controllano il ruolo corrente e registrano le operazioni nella stessa transazione. I limiti per account ogni 15 minuti sono 8 discussioni, 30 risposte e 10 segnalazioni. Il diario è isolato anche dagli amministratori applicativi ma resta leggibile dai gestori del database. La cancellazione di un utente Auth può eliminare a cascata i suoi dati e i contenuti collegati. Non usarla per sospendere un account.

## Vercel

1. Nel progetto associato a GitHub selezionare **Root Directory** `next-app`, preset Next.js, Node.js 22, installazione npm e comando `npm run build`. Verificare che `migration-nextjs` generi una preview. Lasciare invariato il branch di produzione.
2. Configurare le due variabili pubbliche per Preview con il progetto Supabase di collaudo. Non utilizzare un database di produzione per le prove. Dopo una variazione delle variabili avviare un nuovo deploy.
3. Controllare i redirect email sulla URL effettiva della preview. Ripetere i test con account distinti e un browser anonimo, comprese le board staff, la sospensione durante una sessione e l'assenza di dati altrui dopo logout. Verificare font e simboli su desktop e telefono.
4. Solo dopo riconciliazione dei dati e collaudo concordare il passaggio al dominio definitivo. Conservare un percorso di ritorno alla versione precedente e i record di posta MX/TXT. Nessun cambio DNS è richiesto per la preview.

## Verifiche ripetibili

Il workflow [Bliss Way checks](../.github/workflows/next-app.yml) parte sui push al solo branch di migrazione. Esegue type checking, build, test Node, avvio di Supabase locale isolato, migrazioni, verifiche SQL, Chromium sulla build e prova di importazione. Non richiede chiavi del progetto remoto. Due database separati verificano lo schema iniziale e quello aggiornato. Un controllo anonimo in sola lettura apre bacheca e spazi sulla preview del branch. L'esito del dominio di produzione è riportato separatamente, perché può ancora servire una versione precedente.

Per ripetere il collaudo integrato usare **solo un ambiente CLI temporaneo e vuoto** con Docker. Seguire i passaggi del workflow. `tests/policies.sql` crea identità simulate nella transazione e fa rollback. `tests/e2e.mjs` e `tests/import.mjs` scrivono dati sintetici permanenti nel database locale usa e getta. Non usare tunnel o proxy verso ambienti reali. Il collaudo locale non verifica la consegna di posta, i dati di produzione o le impostazioni del progetto Vercel.

Riferimenti tecnici: [RLS e viste](https://supabase.com/docs/guides/database/postgres/row-level-security), [eventi Auth](https://supabase.com/docs/guides/auth/audit-logs), [recupero password](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail), [CSP di Next.js](https://nextjs.org/docs/15/app/guides/content-security-policy).
