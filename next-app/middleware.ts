import {NextResponse,type NextRequest} from 'next/server'

export function middleware(request:NextRequest) {
  if(request.nextUrl.pathname==='/index.php'){
    const home=request.nextUrl.clone()
    home.pathname='/'
    return NextResponse.redirect(home)
  }
  const nonce=btoa(crypto.randomUUID())
  const dev=process.env.NODE_ENV==='development'
  const endpoint=process.env.NEXT_PUBLIC_SUPABASE_URL
  let origin=''
  if(endpoint&&/^https?:\/\//.test(endpoint)){
    try { origin=new URL(endpoint).origin } catch { /* No external connections for invalid configuration. */ }
  }
  const policy=[
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev?" 'unsafe-eval'":''}`,
    `style-src 'self' ${dev?"'unsafe-inline'":"'nonce-"+nonce+"'"}`,
    "img-src 'self' data: blob:",
    "connect-src 'self' "+origin+(dev?' ws:':''),
    "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'"
  ].join('; ')
  const headers=new Headers(request.headers)
  headers.set('Content-Security-Policy',policy)
  const response=NextResponse.next({request:{headers}})
  response.headers.set('Content-Security-Policy',policy)
  response.headers.set('X-Content-Type-Options','nosniff')
  response.headers.set('X-Frame-Options','DENY')
  response.headers.set('Referrer-Policy','same-origin')
  response.headers.set('Cache-Control','private, no-store')
  return response
}

export const config={matcher:['/','/classic','/beyond','/index.php']}
