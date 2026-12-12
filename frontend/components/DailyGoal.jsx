'use client';
import {useEffect,useState} from 'react';
import {Flame,Target,CheckCircle2} from 'lucide-react';
import {api} from '../lib/api';
import {t18} from '../lib/v18';
import {errorInLanguage} from '../lib/copy';
export default function DailyGoal({locale}){
 const [activity,setActivity]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');const tx=k=>t18(locale,k);
 useEffect(()=>{let alive=true;api('/goals').then(x=>{if(alive)setActivity(x.activity)}).catch(e=>{if(alive)setError(e.message)});return()=>{alive=false}},[]);
 async function change(e){const target=Number(e.target.value);setBusy(true);setError('');setNotice('');try{const r=await api('/goals',{method:'PATCH',body:{target}});setActivity(r.activity);setNotice(tx('dailySaved'))}catch(e){setError(e.message)}finally{setBusy(false)}}
 const pct=activity?Math.min(100,Math.round(100*activity.todayAnswers/activity.target)):0;
 return <section className="panel daily-goal-panel"><div className="panel-title"><div><h3><Target size={19}/>{tx('dailyGoal')}</h3><p>{tx('dailyGoalDesc')}</p></div><Flame size={22}/></div>
 {error&&<p role="alert" className="error-message">{errorInLanguage(error,locale)}</p>}
 {activity&&<><div className="goal-metrics"><div><strong>{activity.todayAnswers} / {activity.target}</strong><small>{tx('dailyProgress')}</small></div><div><strong>{activity.streak} 🔥</strong><small>{tx('dailyStreak')}</small></div></div><div className="goal-track" role="progressbar" aria-valuenow={Math.min(activity.todayAnswers,activity.target)} aria-valuemin="0" aria-valuemax={activity.target}><span style={{width:pct+'%'}}/></div><div className="goal-options"><label>{tx('dailyGoalDesc')} <select disabled={busy} value={activity.target} onChange={change}>{[5,10,15,20].map(n=><option key={n} value={n}>{n}</option>)}</select></label><small>{tx('dailyTimezone')}</small></div>{notice&&<p className="success-message"><CheckCircle2 size={15}/>{notice}</p>}</>}
 </section>;
}
