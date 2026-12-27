// Produce one transaction for manual installation in the Supabase SQL Editor.
// The individual migrations remain the source of truth for the Supabase CLI.
import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'

const migrations=['202612270002_community_admin','202612270003_returning','202612270004_security']
const parts=migrations.map(name=>{
  const sql=readFileSync(new URL('../supabase/migrations/'+name+'.sql',import.meta.url),'utf8')
  assert.match(sql,/^begin;$/m)
  assert.match(sql,/commit;\s*$/)
  return '-- '+name+'\n'+sql.replace(/^begin;\s*/m,'').replace(/commit;\s*$/,'').trim()
})
const bundle=[
  '-- Bliss Way | Upgrade dello schema iniziale (0001) in una singola transazione.',
  '-- Generato da scripts/build-upgrade.mjs. Non eseguire dopo le migrazioni singole.',
  '-- Eseguire come proprietario dopo backup. Interrompe il lavoro in caso di conflitto.',
  'begin;',
  'do $preflight$',
  'begin',
  " if to_regclass('public.boards') is null or to_regclass('public.profiles') is null",
  "   or to_regprocedure('public.active_member()') is null then",
  "   raise exception 'Schema iniziale di Bliss Way non trovato. Verifica progetto e migrazione 0001.';",
  ' end if;',
  " if to_regclass('public.community_spaces') is not null or to_regprocedure('public.my_profile()') is not null",
  "   or to_regclass('public.practice_sessions') is not null then",
  "   raise exception 'Aggiornamento gia presente o parziale. Controlla le migrazioni e la cache PostgREST.';",
  ' end if;',
  'end $preflight$;',
  ...parts,
  'commit;',
  ''
].join('\n')
const target=new URL('./upgrade-community.sql',import.meta.url)
if(process.argv.includes('--check')) assert.equal(readFileSync(target,'utf8'),bundle)
else writeFileSync(target,bundle)
