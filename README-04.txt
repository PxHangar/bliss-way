BLISS WAY 0.4 - Identity & Security (sviluppo locale)
Prerequisito: versione 0.3 e migration-03.sql gia applicata.
1. Esporta bliss_way in phpMyAdmin e salva una copia della cartella del sito fuori da htdocs.
2. Importa migration-04.sql nel database bliss_way con phpMyAdmin (root).
3. Copia i file PHP, .htaccess e assets della cartella bliss-way in C:\xampp\htdocs\bliss-way, sostituendo quelli esistenti. Non copiare SQL o README nella cartella web. Conserva config.php. Non rinominare index.php.
4. In phpMyAdmin apri users, Mostra, Modifica SOLO il tuo account gia registrato. Imposta role=founder, suspended=0. Non assegnare founder ad altri. Non esiste un form pubblico per ottenere founder.
5. Esci e accedi nuovamente al sito. Apri http://localhost/bliss-way/?p=admin&tab=security.
6. Prova la registrazione con BlissWay1, BLISS_WAY, Bl1ssWay: devono essere rifiutati. Prova un nome ordinario e una password non comune di almeno 10 caratteri. Gli account preesistenti non vengono rinominati o modificati automaticamente.
Il Founder puo assegnare admin; gli admin non possono cambiare ruolo o sospendere il Founder o altri admin. Le regole di base sui nomi sono fisse; il Founder puo aggiungere/rimuovere frammenti extra. Nuovi nomi limitati ad ASCII per ridurre imitazioni Unicode. Alcuni nomi legittimi potrebbero essere bloccati.
Password: 10 caratteri minimi per nuovi utenti, 72 byte massimi per compatibilita bcrypt. Lista locale ridotta di password comuni, non database di password compromesse. Per il Founder usare una password unica di almeno 15 caratteri (raccomandazione, non requisito automatico). Limiti per IP: 5 registrazioni, 15 accessi ogni 15 minuti, inclusi tentativi riusciti. Registro eventi senza password o indirizzi IP in chiaro. Non e una protezione completa contro bot distribuiti.
Non implementati: verifica email, recupero password, 2FA, controllo completo password compromesse, CAPTCHA. Non pubblicare su Internet prima del collaudo e hardening. Il ruolo founder e applicativo: chi ha accesso diretto al database puo comunque modificarlo.
