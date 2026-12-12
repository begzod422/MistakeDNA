import './globals.css';
export const metadata = {
 metadataBase:new URL('https://mistakedna.vercel.app'),
 title:{default:'MistakeDNA — Учись на своих ошибках',template:'%s'},
 description:'MistakeDNA: английская грамматика, персональная карта ошибок, планы повторения и инструменты преподавателя.',
 openGraph:{title:'MistakeDNA — Учись на своих ошибках',description:'Диагностика, анализ ошибок и прогресс — учись по-новому.',type:'website',siteName:'MistakeDNA',images:['/opengraph-image']},
 twitter:{card:'summary_large_image',images:['/opengraph-image']},
};
export default function RootLayout({children}){return <html lang="ru" data-scroll-behavior="smooth"><body>{children}</body></html>}
