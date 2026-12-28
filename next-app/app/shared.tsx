import {createClient, type SupabaseClient} from '@supabase/supabase-js'
import {useEffect, useRef, useState, type FormEvent} from 'react'
import {link} from './routes'
import Monogram from './monogram'

export type Role = 'member'|'moderator'|'admin'|'founder'
export type Profile = {id:string; name:string; role:Role; suspended:boolean}
export type Viewer = Profile | null
export type Space = {
  id:number; name:string; area:string; icon:string; description:string; sort_order:number
  active:boolean; read_access:string; post_access:string; moderators:string[]; moderator_ids:string[]
  topics:number; replies:number; latest:string|null
}
export const staff = (me:Viewer) => !!me && !me.suspended && me.role !== 'member'
export const admin = (me:Viewer) => staff(me) && (me?.role==='admin'||me?.role==='founder')

export function Badge({role}:{role:Role}) {
  return role==='member' ? null : <> <span className="staffbadge">{{founder:'Founder',admin:'Admin',moderator:'Moderatore'}[role]}</span></>
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const configured = !!url && !!key && /^https?:\/\//.test(url)
let client:SupabaseClient | undefined
export function db() {
  if (!configured || !url || !key || typeof window==='undefined') throw new Error('Configurazione Supabase mancante.')
  return client ??= createClient(url,key)
}

export function when(value:string) {
  return new Date(value).toLocaleString('it-IT',{dateStyle:'short',timeStyle:'short'}).replace(', ',' · ')
}
export function field(form:FormData, name:string) { return String(form.get(name)??'').trim() }

export function check<R extends {data:unknown;error:unknown}>(res:R):R['data'] {
  if(res.error) throw res.error
  return res.data
}

export function useLoad<T>(load:()=>Promise<T>,scrollToHash=true) {
  // Native page links and a key per authenticated identity bound this request to a single view.
  const [data,setData] = useState<T>()
  const [failed,setFailed] = useState(false)
  const [version,setVersion] = useState(0)
  useEffect(()=>{
    let live=true
    setFailed(false)
    load().then(result=>{
      if(!live) return
      setData(result)
      const anchor = location.hash.slice(1)
      if(scrollToHash && anchor && !version) requestAnimationFrame(()=>document.getElementById(anchor)?.scrollIntoView())
    }).catch(()=>{if(live){setFailed(true);setData(undefined)}})
    return ()=>{live=false}
  },[version])
  return {data,failed,reload:()=>setVersion(v=>v+1)}
}

export function useAction(){
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const lock=useRef(false)
  async function run(task:()=>Promise<string|void>){
    if(lock.current) return
    lock.current=true
    setBusy(true);setError('');setMessage('')
    try { setMessage(await task() || '') }
    catch (e) {
      const problem=(e as {message?:string})?.message
      setError(e instanceof InputError ? e.message :
        problem?.includes('Limite temporaneo') ? 'Limite temporaneo raggiunto. Riprova tra 15 minuti.' :
        'Operazione non riuscita. Controlla i dati, la sessione e i permessi.')
    } finally {setBusy(false);lock.current=false}
  }
  function submit(task:(form:FormData,element:HTMLFormElement)=>Promise<string|void>){
    return (event:FormEvent<HTMLFormElement>)=>{
      event.preventDefault()
      const element=event.currentTarget
      void run(()=>task(new FormData(element),element))
    }
  }
  const notice=error ? <p className="notice error" role="alert">{error}</p> :
    message ? <p className="notice" role="status">{message}</p> : null
  return {busy,run,submit,notice}
}
export class InputError extends Error {}

export function Loading({failed,reload}:{failed:boolean;reload:()=>void}){
  return failed ? <p className="notice error" role="alert">Dati non disponibili. <button onClick={reload}>Riprova</button></p> : <p role="status" className="loading"><Monogram/>Caricamento…</p>
}

export async function spaces():Promise<Space[]> {
  const result:Space[]=[]
  for(;;) {
    const rows = check(await db().from('community_spaces').select('*').order('sort_order').order('id')
      .range(result.length,result.length+199)) ?? []
    result.push(...rows)
    if(rows.length<200) return result
  }
}

export function Pages({current,pages,params,anchor='main-content'}:{
  current:number;pages:number;params:Record<string,string|number>;anchor?:string
}) {
  if(pages<=1) return null
  return <nav className="pages" aria-label="Pagine">
    {current>1 && <a className="outline" href={link({...params,pagina:current-1},anchor)}>← Indietro</a>}
    <span>{current} / {pages}</span>
    {current<pages && <a className="outline" href={link({...params,pagina:current+1},anchor)}>Avanti →</a>}
  </nav>
}
