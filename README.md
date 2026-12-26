# BLISS WAY — versione pilota 0.1
Requisiti: hosting PHP 8.1+ con PDO MySQL, MySQL/MariaDB, HTTPS. Apache 2.4 supporta il file .htaccess incluso; su altri server bloccare esplicitamente config*, schema.sql e README.md. Preferire configurazione e SQL fuori dalla directory pubblica, adattando il percorso in index.php.
1. Creare un database vuoto e un utente dedicato con privilegi limitati al database.
2. Importare schema.sql con phpMyAdmin.
3. Copiare config.example.php in config.php e inserire le credenziali reali. Non condividere il file.
4. Caricare index.php, config.php, .htaccess e assets/ via SFTP nella cartella web. NON caricare schema.sql, README.md o config.example.php nella cartella pubblica.
5. Attivare HTTPS; verificare registrazione, accesso, creazione discussione, risposta, diario e separazione dei dati tra due account di prova.
6. Prima di aprire al pubblico: implementare moderazione e segnalazioni, verifica email, recupero password, rate limiting, cancellazione account, paginazione, backup e ripristino, informativa privacy e termini conformi alla normativa applicabile. Valutare protezione dei dati del diario. Disattivare display_errors in produzione. Il prototipo non e' pronto per una community pubblica non moderata.
Logo: assets/logo.svg, vettoriale originale per questo progetto, non verificato rispetto a marchi esistenti. Verificare nome e dominio prima di acquistare.
