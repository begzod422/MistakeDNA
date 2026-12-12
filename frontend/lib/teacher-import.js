/** Parse CSV import for the existing teacher test builder. No network calls. */
const HEADER=['question','option1','option2','option3','option4','correct','explanation'];
function error(code){const err=new Error(code);err.code=code;throw err}
export function parseCsvTable(input){
 const text=String(input||'').replace(/^\uFEFF/,'');
 const rows=[];let row=[],field='',quoted=false,atStart=true;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){
   if(c==='"'&&text[i+1]==='"'){field+='"';i++}
   else if(c==='"'){quoted=false;atStart=false}
   else field+=c;
  } else if(c==='"'){
   if(!atStart)error('INVALID_QUOTE');
   quoted=true;
  } else if(c===','){
   row.push(field);field='';atStart=true;
  } else if(c==='\r'||c==='\n'){
   if(c==='\r'&&text[i+1]==='\n')i++;
   row.push(field);
   if(row.some(v=>v.trim()!==''))rows.push(row);
   row=[];field='';atStart=true;
  } else {field+=c;atStart=false;}
 }
 if(quoted)error('INVALID_QUOTE');
 row.push(field);if(row.some(v=>v.trim()!==''))rows.push(row);
 return rows;
}
export function importTeacherQuestions(csv){
 const rows=parseCsvTable(csv);
 if(!rows.length)error('INVALID_COLUMNS');
 const header=rows[0].map(x=>x.trim().toLowerCase());
 if(header.length!==HEADER.length||header.some((x,i)=>x!==HEADER[i]))error('INVALID_COLUMNS');
 const lines=rows.slice(1);
 if(lines.length<4||lines.length>20)error('INVALID_COUNT');
 return lines.map(row=>{
  if(row.length!==HEADER.length)error('INVALID_COLUMNS');
  const [text,...rest]=row.map(v=>v.trim());
  const options=rest.slice(0,4),rawCorrect=rest[4],explanation=rest[5];
  if(text.length<8||text.length>500)error('INVALID_QUESTION');
  if(options.some(x=>!x||x.length>180)||new Set(options.map(s=>s.toLocaleLowerCase())).size!==4)error('INVALID_OPTIONS');
  if(!/^[1-4]$/.test(rawCorrect))error('INVALID_CORRECT');
  if(explanation.length>500)error('INVALID_QUESTION');
  return {text,options,correct:Number(rawCorrect)-1,explanation};
 });
}
export const csvExpectedHeader=HEADER.join(',');
