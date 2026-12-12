// Accessible browser print: supports Unicode and "Save as PDF" without extra dependencies.
// Data is inserted into HTML only after escaping, never as executable markup.
const clean=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const table=(titles,rows)=>`<table><thead><tr>${titles.map(x=>`<th>${clean(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${clean(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const labels={
 ru:{class:'Отчёт группы',student:'Отчёт ученика',name:'Ученик',tests:'Тесты',accuracy:'Точность',answers:'Ответы',topic:'Тема',weak:'Темы для повторения',patterns:'Повторяющиеся ошибки',attempts:'Последние тесты',date:'Дата',score:'Результат',disclaimer:'Показаны результаты выполненных заданий. Это не официальная оценка уровня знаний.',empty:'Недостаточно данных'},
 uz:{class:'Guruh hisoboti',student:'O‘quvchi hisoboti',name:'O‘quvchi',tests:'Testlar',accuracy:'Aniqlik',answers:'Javoblar',topic:'Mavzu',weak:'Takrorlash kerak bo‘lgan mavzular',patterns:'Takroriy xatolar',attempts:'Oxirgi testlar',date:'Sana',score:'Natija',disclaimer:'Faqat bajarilgan topshiriqlar natijalari ko‘rsatilgan, bu rasmiy baho emas.',empty:'Ma’lumot yetarli emas'},
 en:{class:'Class report',student:'Student report',name:'Student',tests:'Tests',accuracy:'Accuracy',answers:'Answers',topic:'Topic',weak:'Topics to review',patterns:'Repeated errors',attempts:'Recent tests',date:'Date',score:'Score',disclaimer:'Observed exercise results, not an official learning assessment.',empty:'Not enough data'}
};
const pct=x=>x===null||x===undefined?'—':`${x}%`;
export function printClassReport(report,locale='ru'){
 if(!report?.class)return;
 const l=labels[locale]||labels.ru;
 const rows=(report.students||[]).map(s=>[s.name,s.attemptsCount,pct(s.accuracy)]);
 const topics=(report.topicHeatmap||[]).map(s=>[s.key,s.total,pct(s.accuracy)]);
 const html=`<h1>${clean(l.class)}: ${clean(report.class.name)}</h1><p>MistakeDNA · ${clean(new Date().toLocaleDateString())}</p><h2>${clean(l.name)}</h2>${table([l.name,l.tests,l.accuracy],rows)}<h2>${clean(l.topic)}</h2>${table([l.topic,l.answers,l.accuracy],topics)}<p>${clean(l.disclaimer)}</p>`;
 openPrint(`${l.class} — ${report.class.name}`,html);
}
export function printStudentReport(data,locale='ru'){
 if(!data?.progress)return;
 const l=labels[locale]||labels.ru;
 const p=data.progress;
 const topics=(p.topics||[]).map(s=>[s.key,s.total,pct(s.accuracy)]);
 const recent=(p.recentAttempts||[]).map(a=>[a.topic,new Date(a.date).toLocaleDateString(),`${a.score}/${a.total}`]);
 const weak=(p.recommendations||[]).map(x=>x.topic).join(' · ')||l.empty;
 const html=`<h1>${clean(l.student)}: ${clean(data.student.name)}</h1><p>${clean(data.class.name)} · MistakeDNA · ${clean(new Date().toLocaleDateString())}</p><h2>${clean(l.accuracy)}: ${clean(pct(p.summary.accuracy))}</h2><p>${clean(l.answers)}: ${clean(p.summary.totalAnswers)} · ${clean(l.tests)}: ${clean(p.summary.attemptsCount)}</p><h2>${clean(l.topic)}</h2>${table([l.topic,l.answers,l.accuracy],topics)}<h2>${clean(l.weak)}</h2><p>${clean(weak)}</p><h2>${clean(l.attempts)}</h2>${table([l.topic,l.date,l.score],recent)}<p>${clean(l.disclaimer)}</p>`;
 openPrint(`${l.student} — ${data.student.name}`,html);
}
function openPrint(title,content){
 const win=window.open('','_blank');
 if(!win){window.alert('Разрешите всплывающие окна, чтобы сохранить PDF / Enable pop-ups to print PDF.');return;}
 const html=`<!doctype html><html><head><meta charset="utf-8"><title>${clean(title)}</title><style>body{font-family:Arial,system-ui,sans-serif;max-width:850px;margin:45px auto;color:#1e293b;padding:0 16px}h1{font-size:27px}h2{font-size:18px;margin-top:28px}table{border-collapse:collapse;width:100%;margin-top:15px}th,td{border-bottom:1px solid #dce3ea;text-align:left;padding:12px}th{background:#eef2ff}p{color:#64748b;line-height:1.5}@page{size:A4;margin:16mm}</style></head><body>${content}</body></html>`;
 win.document.open();win.document.write(html);win.document.close();win.focus();setTimeout(()=>{try{win.print()}catch{}},350);
}
