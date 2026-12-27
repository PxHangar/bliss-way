# Bliss Way — migrazione sperimentale Next.js / Supabase

Questa directory è separata dalla versione PHP. Non sostituisce main.
## Avvio in ambiente di test
1. Creare un progetto Supabase vuoto dedicato ai test. Eseguire il file SQL in supabase/migrations con SQL Editor. Non eseguirlo su un database esistente.
2. In Authentication attivare conferma email, configurare URL del sito e URL consentiti, password di almeno 10 caratteri, rate limiting e CAPTCHA prima della pubblicazione.
3. Copiare .env.example in .env.local e inserire URL e chiave publishable (oppure anon legacy). Mai usare service_role nel browser o nel repository.
4. Node.js 22: npm install; npm run typecheck; npm run build; npm run dev.
5. In Vercel importare PxHangar/bliss-way, Root Directory next-app, usare il branch migration-nextjs in un progetto di anteprima separato e configurare le due variabili.
6. Verificare su due account: diario isolato, scrittura vietata ad anonimi, accesso alle board riservate, escalation ruoli negata, account sospesi, report e moderazione.
7. Collegare blissway.it solo dopo i test e la revisione privacy/sicurezza. Mantenere MX/TXT della posta OVHcloud.

## Limiti
Prima versione non verificata con npm/build o database reale. UI ricostruita, non identica alla PHP; timer semplificato, pagine editoriali abbreviate. Mancano gestione completa board/ruoli, recupero password, cancellazione account, audit amministrativo UI, migrazione utenti/dati storici, paginazione completa, rate limiting applicativo e test automatici. Nessun dato XAMPP è stato trasferito. Non aprire al pubblico.
Per nominare il founder, dopo registrazione e verifica email, usare SQL Editor come proprietario del DB: UPDATE public.profiles SET role='founder' WHERE id='UUID_VERIFICATO'; non usare identificativi ipotetici.
