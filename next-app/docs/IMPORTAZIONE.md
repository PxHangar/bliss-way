# Passaggio dei dati MySQL

Lo schema PHP usa identificativi numerici e nomi utente senza email. Il proprietario di una nota non è identificabile in modo affidabile dal solo nome. L'importazione richiede una corrispondenza verificata con Supabase Auth. Lo script non crea credenziali, non assegna ruoli e non sovrascrive i profili esistenti.

## Preparare la copia

1. Provare la procedura su un progetto separato con le quattro migrazioni già applicate. Verificare backup e ripristino di entrambe le basi dati. Conservare il database di origine e proteggere la cartella di esportazione fuori dal repository e dalla radice web.
2. Concordare una finestra di sola lettura. Esportare da uno snapshot coerente del database PHP aggiornato alla 0.4 o successiva. Convertire i timestamp in UTC. Usare CSV UTF-8 senza BOM, virgole, intestazione obbligatoria e doppi apici raddoppiati nei campi quotati. Racchiudere tra doppi apici testi con virgole, virgolette o ritorni a capo. I campi booleani accettano 0 e 1. Conservare i prefissi `BLISS_REFLECTION_V1` e `BLISS_REVIEW_V1`.
3. Per ciascun utente accertare l'identità tramite un canale già verificato, far creare e confermare il nuovo account e compilare manualmente la mappa. Controllare i casi di nomi riservati o duplicati prima di procedere. Preparare separatamente i ruoli e le sospensioni corrispondenti. L'importazione si interrompe se manca una corrispondenza, il nome non coincide, la mail non è confermata o il ruolo o la sospensione divergono. Non esportare hash di password, sessioni o contatori di autenticazione.
4. Generare esattamente i file seguenti. La posizione delle colonne è vincolante. Per tabelle vuote o per uno storico pratiche mai attivato fornire la sola intestazione.

| File | Colonne in ordine |
| --- | --- |
| `accounts.csv` | `legacy_id,user_id,legacy_name,legacy_role,suspended,created_at` |
| `boards.csv` | `id,name,active,area,description,icon,sort_order,read_access,post_access` |
| `topics.csv` | `id,user_id,category,title,body,created_at,closed,hidden,pinned` |
| `replies.csv` | `id,topic_id,user_id,body,created_at,hidden` |
| `reports.csv` | `id,user_id,topic_id,reason,resolved,created_at` |
| `journal.csv` | `id,user_id,body,created_at` |
| `practice_sessions.csv` | `id,user_id,minutes,created_at` |
| `board_moderators.csv` | `board_id,user_id` |
| `reserved_names.csv` | `pattern` |
| `admin_logs.csv` | `id,actor_id,action,target,created_at` |
| `security_events.csv` | `id,event,created_at` |

Solo in `accounts.csv`, `user_id` è lo UUID Supabase e `legacy_id` è `users.id` MySQL. Negli altri file gli ID sono quelli di origine. Controllare che ogni referente sia ancora staff attivo. Se una board omonima ha descrizione, ordine, icona, stato o permessi diversi, risolvere la discrepanza manualmente senza rendere pubblici contenuti privati. Le categorie di `topics.csv` devono corrispondere al nome della board.

## Eseguire e riconciliare

Usare `psql` con un profilo di connessione PostgreSQL privato, SSL e i permessi del proprietario. Verificare progetto, utente e database prima di continuare. Dalla cartella privata dei CSV, impostare `IMPORT_SQL` al percorso assoluto di [import-mysql.sql](../scripts/import-mysql.sql) e `PGSERVICE` al profilo di collaudo.

```sh
psql -X -c 'select current_database(), current_user'
psql -X -v ON_ERROR_STOP=1 -f "$IMPORT_SQL"
```

La prova esegue i controlli, stampa i conteggi ed effettua rollback. Le sequenze PostgreSQL possono avanzare anche durante una prova. In caso di errore correggere la causa e ripetere la simulazione. Dopo la riconciliazione, nella finestra di manutenzione e sul progetto verificato, l'esecuzione effettiva richiede esplicitamente

```sh
psql -X -v ON_ERROR_STOP=1 -v apply=1 -f "$IMPORT_SQL"
```

Lo schema privato `bliss_legacy` impedisce una seconda importazione accidentale. Non esporlo tramite Data API. Conserva mappa account, board, discussioni e risposte e una copia del registro originario. Il registro applicativo riporta le azioni per gli operatori associati, con gli identificativi storici. Gli operatori senza profilo rimangono nel registro storico. Le date originali di iscrizione sono nella mappa degli account. Le date di Supabase Auth non vengono riscritte.

Confrontare i conteggi iniziali e finali tenendo conto delle board e dei nomi riservati già presenti. Controllare a campione corpo e data delle note, punteggi, sessioni, risposte, segnalazioni risolte, visibilità e incarichi. Verificare le vecchie URL con le mappe `bliss_legacy.topics` e `bliss_legacy.replies` prima del cambio di dominio. Non inoltrare automaticamente i vecchi ID a contenuti diversi. Conservare i backup finché non è stata verificata la possibilità di ripristino. Rimuovere le copie di lavoro private secondo i tempi di conservazione concordati.
