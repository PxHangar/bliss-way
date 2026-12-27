import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata = { title: 'BLISS WAY · The art of conscious living', description: 'Una via aperta di ricerca interiore.' };
export default function Layout({children}:{children:React.ReactNode}) {
 return <html lang="it"><body>{children}</body></html>;
}