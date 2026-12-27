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

export function authLink(q: Query, p='login') {
  const {next,id='',sezione=''} = destination(q)
  return link({p,next:next==='forum'?'':next,id,sezione})
}

export function afterLogin(q: Query) {
  const {next,id='',sezione=''} = destination(q)
  return link({p:next,id},sezione)
}

export function normalize(text:string) {
  return text.toLocaleLowerCase('it').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
}
