# Release pilot 0.7.0

- The home page animates the Bliss Way symbol while it is visible and respects reduced motion. Meditation shortcuts select 5, 10 or 20 minutes in the studio. The session starts only on user input.
- Journal: structured reflections, optional weekly self-ratings and history; existing journal table used, no migration required. Entries remain unencrypted to server operators. No score aggregation or public ranking.
- Deploy only after PHP lint and browser testing. Upload index.php, evolution.php, community.php, journal.php, journal-actions.php, .htaccess, and assets/; keep docs/ outside web root.
- Verify on staging: anonymous navigation, mobile contrast/layout, 5/10/20 minute timer, registration/login, two-account journal isolation, CSRF rejection, score validation, deletion, old entries, unavailable database, direct PHP include rejection. Check the forum search, pagination, archived spaces, staff controls and reply links. Include the local DM Sans font and license under `assets/fonts/`.
- The pilot is not ready for unrestricted public enrollment until privacy, moderation, account lifecycle and other production controls are completed.
