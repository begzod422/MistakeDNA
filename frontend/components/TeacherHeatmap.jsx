'use client';
import {t16} from '../lib/v16';
export default function TeacherHeatmap({report,topics,locale}){
 if(!report?.studentHeatmap?.length)return null;
 const label=key=>topics.find(t=>t.key===key)?.name?.[locale]||key;
 const tx=k=>t16(locale,k);
 return <section className="panel heatmap-panel"><div className="panel-title"><div><h3>{tx('heatmapTitle')}</h3><p>{tx('heatmapHint')}</p></div></div>
 <div className="heatmap-scroller"><table className="heatmap-matrix"><thead><tr><th scope="col">{tx('students')}</th>{topics.map(t=><th scope="col" key={t.key} title={label(t.key)}>{label(t.key)}</th>)}</tr></thead><tbody>{report.studentHeatmap.map(s=><tr key={s.id}><th scope="row">{s.name}</th>{topics.map(t=>{const item=s.topics.find(x=>x.key===t.key);const n=item?.total||0;const percent=n>=4?item.accuracy:null;return <td key={t.key}><span className={`heatmap-cell ${percent===null?'heatmap-neutral':percent>=80?'heatmap-good':percent>=60?'heatmap-mid':'heatmap-low'}`} title={`${label(t.key)} — ${n} ${tx('questionCount')}`} aria-label={`${s.name}: ${label(t.key)} ${percent===null?tx('needMore'):percent+'%'}`}>{percent===null?'—':percent+'%'}</span></td>})}</tr>)}</tbody></table></div></section>;
}
