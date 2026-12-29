export const titles = new Map(Object.entries({
  home: 'Home', practice: 'Meditazione', evolution: 'Evolution', journal: 'Diario', forum: 'Community',
  manifesto: 'Manifesto', library: 'Biblioteca', lab: 'Lab', research: 'Ricerca', space: 'Spazio personale',
  login: 'Accedi', register: 'Registrati', recovery: 'Recupera password', password: 'Nuova password',
  topic: 'Discussione', admin: 'Amministrazione'
}))

export type Query = Record<string,string>

export function numberOf(value?: string) {
  const n = Number(value)
  return Number.isSafeInteger(n) && n > 0 ? n : 0
}

export function link(params: Record<string,string|number>, anchor = '') {
  const search = new URLSearchParams()
  for (const [k,v] of Object.entries(params)) if (v !== '') search.set(k, String(v))
  return '?' + search.toString() + (anchor ? '#' + anchor : '')
}

export function destination(q: Query) {
  const next = ['login','register','recovery','password'].includes(q.p) ? q.next : q.p
  if (next==='topic' && numberOf(q.id)) return {next, id:String(numberOf(q.id))}
  if (next==='journal') return {next, sezione:['nota','riflessione','revisione'].includes(q.sezione) ? q.sezione : ''}
  return {next:['lab','space'].includes(next) ? next : 'forum'}
}

// Keep the selected space across sign-in, without carrying search terms or drafts.
function forumContext(q:Query) {
  const page=['login','register'].includes(q.p)?q.next:q.p
  if(page!=='forum')return {board:'',area:'',vista:''}
  return {board:q.board||'',area:q.board?'':q.area||'',vista:q.vista==='spazi'?'spazi':''}
}

export function authLink(q: Query, p='login') {
  const {next,id='',sezione=''} = destination(q)
  const context=forumContext(q)
  const scoped=!!(context.board||context.area||context.vista)
  return link({p,next:next==='forum'&&!scoped?'':next,id,sezione,...context})
}

export function afterLogin(q: Query) {
  const {next,id='',sezione=''} = destination(q)
  return link({p:next,id,...forumContext(q)},sezione)
}

export function normalize(text:string) {
  return text.toLocaleLowerCase('it').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
}
