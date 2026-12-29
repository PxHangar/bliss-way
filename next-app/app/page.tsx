import './style.css'
import './experience.css'
import './community.css'
import './additions.css'
import './home-film.css'
import Site from './site'
import { titles } from './routes'

type Params = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata({ searchParams }: {searchParams: Params}) {
  const {p} = await searchParams
  return { title: `${titles.get(String(p || 'home')) || 'Pagina non disponibile'} · Bliss Way` }
}

export default async function Page({ searchParams }: {searchParams: Params}) {
  const params = await searchParams
  const query = Object.fromEntries(Object.entries(params).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
  return <Site query={query} />
}
