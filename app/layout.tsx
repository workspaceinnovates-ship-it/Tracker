import type { Metadata } from 'next';
export const metadata:Metadata={title:'Satya · Roadmap & Earnings',description:'Your private roadmap, editing income and study progress, synced across devices.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
