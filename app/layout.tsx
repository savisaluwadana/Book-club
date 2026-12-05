import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'NOEMA — Collective intelligence',description:'Discover, connect and create knowledge together.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
