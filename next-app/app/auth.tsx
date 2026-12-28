import {useEffect,useState} from 'react'
import {afterLogin,authLink,type Query} from './routes'
import {check,configured,db,field,InputError,type Profile,useAction,type Viewer} from './shared'

// Authentication and suspension checks are available on the initial schema
// even when the profile RPC has not yet been deployed.
async function readProfile(id:string):Promise<Profile|null>{
  const result=await db().rpc('my_profile')
  if(result.error?.code!=='PGRST202'&&result.error?.code!=='42883')return check(result)
  const [profile,active]=await Promise.all([
    db().from('profiles').select('id,name,role').eq('id',id).maybeSingle(),
    db().rpc('active_member')
  ])
  const row=check(profile)
  if(!row||row.id!==id)return null
  return {id:row.id,name:row.name,role:row.role,suspended:check(active)!==true}
}

export function useViewer() {
  const [me,setMe]=useState<Viewer>(null)
  const [pending,setPending]=useState(configured)
  const [problem,setProblem]=useState('')
  useEffect(()=>{
    if(!configured) return
    const client=db()
    let version=0
    let current=''
    let timer:number
    function refresh(id:string) {
      const request=++version
      window.clearTimeout(timer)
      if(id!==current) {
        setMe(null)
        setPending(!!id)
        current=id
      }
      if(!id){setPending(false);return}
      // Run outside Supabase's auth callback lock. Never trust a role from local storage.
      timer=window.setTimeout(async()=>{
        try {
          const user=check(await client.auth.getUser()).user
          if(!user || user.id!==id || request!==version) return
          const profile=await readProfile(user.id)
          if(request!==version) return
          if(!profile || profile.id!==id || profile.suspended){
            setMe(null)
            setProblem(profile?.suspended?'Account sospeso.':'Profilo non disponibile.')
            await client.auth.signOut({scope:'local'})
            return
          }
          setMe(profile);setProblem('')
        } catch {
          if(request===version) {setMe(null);setProblem('Sessione non verificabile. Ricarica la pagina per riprovare.')}
        } finally {if(request===version) setPending(false)}
      },0)
    }
    const {data}=client.auth.onAuthStateChange((event,session)=>{
      if(event==='PASSWORD_RECOVERY' && new URLSearchParams(location.search).get('p')!=='password') {
        location.replace('?p=password')
        return
      }
      refresh(session?.user.id??'')
    })
    function recheck(){if(current && !document.hidden) refresh(current)}
    const interval=window.setInterval(recheck,60000)
    document.addEventListener('visibilitychange',recheck)
    function restored(e:PageTransitionEvent){if(e.persisted)location.reload()}
    window.addEventListener('pageshow',restored)
    return ()=>{
      version++
      data.subscription.unsubscribe()
      window.clearTimeout(timer)
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange',recheck)
      window.removeEventListener('pageshow',restored)
    }
  },[])
  return {me,pending,problem}
}

const common=['password123','password1234','1234567890','12345678901','qwerty12345','qwertyuiop','blissway123','administrator','admin12345','123456789012','iloveyou123']

export function Auth({q,me,title}:{q:Query;me:Viewer;title:string}) {
  const login=q.p==='login',register=q.p==='register',reset=q.p==='password',recover=q.p==='recovery'
  const [show,setShow]=useState(false)
  const {submit,notice,busy}=useAction()
  const send=submit(async f=>{
    const auth=db().auth
    const email=field(f,'email'),name=field(f,'name')
    const password=String(f.get('password')??'')
    if(recover){
      check(await auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/?p=password'}))
      return 'Se l’indirizzo è registrato riceverai un link per impostare una nuova password.'
    }
    const lower=password.toLowerCase()
    if(!login && (Array.from(password).length<10 || new TextEncoder().encode(password).length>72 ||
      common.includes(lower) || lower===(me?.name??name).toLowerCase() || /^(.)\1+$/u.test(lower)))
      throw new InputError('Usa almeno 10 caratteri, massimo 72 byte, e una password non comune.')
    if(reset){
      check(await auth.updateUser({password}))
      location.replace('?p=space')
      return
    }
    if(register && !/^[A-Za-z0-9][A-Za-z0-9 _.-]{1,59}$/.test(name))
      throw new InputError('Usa lettere latine, numeri, spazi, punti, trattini o underscore.')
    const result=login ? await auth.signInWithPassword({email,password}) :
      await auth.signUp({email,password,options:{data:{name},emailRedirectTo:location.origin+'/'+afterLogin(q)}})
    if(result.error) throw new InputError(login?'Credenziali non valide o email non confermata.':'Registrazione non riuscita. Controlla il nome, la password e l’indirizzo email.')
    if(!result.data.session) return 'Controlla la tua email per confermare la registrazione.'
    const profile=await readProfile(result.data.session.user.id)
    if(!profile || profile.suspended){
      await auth.signOut({scope:'local'})
      throw new InputError('Account non disponibile o sospeso.')
    }
    location.replace(afterLogin(q))
  })
  return <section className="auth">
    <h1>{title}</h1>
    {reset && !me ? <a href="?p=recovery">Richiedi un nuovo link</a> :
    <form onSubmit={send} method="post">
      {notice}
      {register && <label>Nome utente<input name="name" required minLength={2} maxLength={60} autoComplete="nickname"/></label>}
      {!reset && <label>Email<input name="email" type="email" required autoComplete="email"/></label>}
      {!recover && <>
        <label>Password<input name="password" type={show?'text':'password'} required maxLength={72} minLength={login?undefined:10}
          autoComplete={login?'current-password':'new-password'}/></label>
        <button type="button" className="password-toggle" onClick={()=>setShow(!show)}>{show?'Nascondi':'Mostra'} password</button>
      </>}
      {register && <p>Usa almeno 10 caratteri per la password. I nomi ufficiali e dello staff sono riservati.</p>}
      <button disabled={!configured||busy}>{reset?'Salva password':title}</button>
    </form>}
    <a href={authLink(q,login?'register':'login')}>{login?'Crea un account':'Hai già un account? Accedi'}</a>
    {login && <p><a href="?p=recovery">Password dimenticata?</a></p>}
  </section>
}
