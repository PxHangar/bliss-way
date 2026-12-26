BLISS WAY 0.3 — aggiornamento da 0.2
1. Esporta bliss_way da phpMyAdmin e salva una copia della cartella attuale FUORI da htdocs.
2. Importa migration-03.sql nel database bliss_way tramite phpMyAdmin (root). Non reimportare schema.sql o migration-02.sql.
3. Copia il contenuto della cartella bliss-way del pacchetto in C:\xampp\htdocs\bliss-way, confermando sostituzione. Il pacchetto non contiene config.php. Conserva il tuo.
4. Apri http://localhost/bliss-way/ e premi Ctrl+F5. Footer: Versione locale 0.3.
5. Accedi con il tuo account personale (oppure registralo). In phpMyAdmin seleziona bliss_way, tabella users, Sfoglia. Identifica esclusivamente il tuo account. Modifica role in admin e salva. Esci e accedi nuovamente al sito. Compare Administration.
6. Administration > Board: modifica descrizioni, aree, icone, ordine, accesso e referenti. I moderatori hanno poteri globali come in 0.2; i referenti sono assegnazioni informative. Comunicazioni ufficiali: pubblicazione e risposte solo staff. Archiviazione: sola lettura. Le cinque board precedenti restano disponibili per non perdere discussioni. La migrazione aggiorna le impostazioni delle 16 board predefinite, quindi eseguila una sola volta.
7. Verifica con un secondo account membro: accesso, nuova discussione, risposta, segnalazione; verifica da admin la moderazione e i permessi. Non usare dati sensibili. Non pubblicare su Internet: mancano collaudo completo, recupero password, verifica email, protezioni antiabuso e revisione sicurezza.
