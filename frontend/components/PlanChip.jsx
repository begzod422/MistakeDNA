'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Crown} from 'lucide-react';
import {api} from '../lib/api';
import {daysLeft,daysText,formatDate,planWord} from '../lib/admin-copy';

// A small badge in the top bar: which paid plan the person has and how many days are left.
export default function PlanChip({locale='ru'}){
  const [data,setData]=useState(null);
  useEffect(()=>{let live=true;api('/billing/me').then(x=>{if(live)setData(x)}).catch(()=>{});return()=>{live=false}},[]);
  const sub=data?.subscription;
  if(!sub||!data.plan||data.plan.code==='free')return null;
  return <Link href="/app/billing" className="plan-chip" title={`${planWord(locale,'activeUntil')}: ${formatDate(sub.endsAt,locale)}`}><Crown size={13}/>{data.plan.name} · {daysText(daysLeft(sub.endsAt),locale)}</Link>;
}
