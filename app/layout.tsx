import './globals.css';
import {SessionProvider} from './session-provider';
import type { Metadata } from 'next';
export const metadata: Metadata={title:'MUNINEXUS | Gestión municipal inteligente',description:'Portal académico UTP · Municipalidad ficticia de Nova Esperanza · Persistencia multimotor'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="es"><body><SessionProvider>{children}</SessionProvider></body></html>}
