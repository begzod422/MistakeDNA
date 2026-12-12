'use client';
import Link from 'next/link';
import {Dna} from 'lucide-react';
import useLocale from '../lib/useLocale';
import {tExtra} from '../lib/copy';
export default function Brand({href='/'}){
 const [locale]=useLocale();
 return <Link href={href} className="brand"><span className="brand-mark"><Dna size={22}/></span><span>Mistake<span className="brand-accent">DNA</span><small>{tExtra(locale,'brandTag')}</small></span></Link>;
}
