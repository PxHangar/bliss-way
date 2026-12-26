# Release pilot 0.7.0

- The home page animates the Bliss Way symbol while it is visible and respects reduced motion. Meditation shortcuts select 5, 10 or 20 minutes in the studio. The session starts only on user input.
- Journal: structured reflections, optional weekly self-ratings and history; existing journal table used, no migration required. Entries remain unencrypted to server operators. No score aggregation or public ranking.
- The community portal uses the existing tables. Include both new PHP files and `assets/community.js` in the same release as `index.php` and the community stylesheet. The compact view stores one local display preference.
- Test the portal as a guest, member and moderator. Check search within a space, area filters, unanswered threads, participation history and links to replies across pages. Verify that private boards, hidden replies and closed threads stay out of public suggestions. Check the original forms with JavaScript disabled.
- Deploy only after PHP lint and browser testing. Upload index.php, evolution.php, community.php, community-ui.php, community-topic.php, journal.php, journal-actions.php, .htaccess, and assets/; keep docs/ outside web root.
- Verify on staging: anonymous navigation, mobile contrast/layout, 5/10/20 minute timer, registration/login, two-account journal isolation, CSRF rejection, score validation, deletion, old entries, unavailable database, direct PHP include rejection. Check the forum search, pagination, archived spaces, staff controls and reply links. Include the local DM Sans font and license under `assets/fonts/`.
- The pilot is not ready for unrestricted public enrollment until privacy, moderation, account lifecycle and other production controls are completed.
