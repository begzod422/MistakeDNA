'use client';
import {useState} from 'react';
import {api} from '../lib/api';
import {t17} from '../lib/v17';
export default function V17ReportQuestion({attemptId,questionId,locale}){
 const [description,setDescription]=useState(''),[done,setDone]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');const tx=k=>t17(locale,k);
 async function send(e){e.preventDefault();setBusy(true);setError('');try{await api('/questions/report',{method:'POST',body:{attemptId,questionId,description}});setDone(true)}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <details className="v17-report-question"><summary>{tx('reportQuestion')}</summary>{done?<p className="success-message">{tx('reportDone')}</p>:<form onSubmit={send} className="v17-form"><p>{tx('reportHint')}</p><textarea required minLength={2} maxLength={500} rows={2} value={description} onChange={e=>setDescription(e.target.value)}/><button className="button button-outline button-sm" disabled={busy} type="submit">{tx('reportSend')}</button>{error&&<p className="error-message">{error}</p>}</form>}</details>
}
