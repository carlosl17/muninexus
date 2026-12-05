import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata={title:'MUNINEXUS | Gestión municipal inteligente',description:'Portal académico UTP · Municipalidad ficticia de Nova Esperanza · Persistencia multimotor'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="es"><body>{children}</body></html>}
