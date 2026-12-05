import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata={title:'MUNINEXUS | Control multimotor',description:'Demostración académica UTP — prueba de conectividad'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="es"><body>{children}</body></html>}
