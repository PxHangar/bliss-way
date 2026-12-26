# BLISS WAY — Beyond Awareness 1.0 beta
Frontend autonomo, senza CDN, Canvas 2D procedurale, tema chiaro/scuro locale, navigazione orbitale, Atlante filtrabile, modalità immersiva, diario con spunti e area personale. Backend PHP/MySQL invariato. Nessuna nuova migrazione rispetto alla 0.6; migration-05.sql resta necessaria per lo storico.
## Collaudo
- Home: desktop e mobile 320/768/1440 px, zoom 200%, tastiera, movimento ridotto.
- Tema: alternare e ricaricare; verificare contrasto e leggibilità.
- Bussola: verificare tutte le destinazioni, anche senza JS.
- Meditazione: 5/10/20 minuti, pausa, ripresa, reset, completamento; entrare e uscire dalla modalità immersiva anche con Esc.
- Atlas: filtri, ricerca accentata, collegamenti e nessun risultato.
- Diario: aggiungere prompt senza cancellare testo, salvare, modificare, esportare, eliminare; verificare isolamento tra due account.
- Community e amministrazione: verificare permessi, ricerca, segnalazioni e moderazione.
- PHP lint e Node syntax check; il controllo sintattico non sostituisce test browser/database.
Non pubblicare questa beta senza collaudo, backup e verifica dei requisiti di sicurezza e privacy già documentati.
