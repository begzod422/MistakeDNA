// Validation is kept independent of HTTP and MongoDB so it can be tested.
export function validateTeacherTest(input, topics){
  const title=typeof input?.title==='string'?input.title.trim():'';
  if(title.length<3||title.length>100)return {error:'Test title must contain 3–100 characters'};
  const topic=input?.topic;
  if(!topics.includes(topic))return {error:'Unknown test topic'};
  const raw=input?.questions;
  if(!Array.isArray(raw)||raw.length<4||raw.length>20)return {error:'A custom test needs 4–20 questions'};
  const questions=[];
  for(const q of raw){
    const text=typeof q?.text==='string'?q.text.trim():'';
    if(text.length<8||text.length>500)return {error:'Each question must have 8–500 characters'};
    if(!Array.isArray(q.options)||q.options.length!==4)return {error:'Every question needs four options'};
    const options=q.options.map(x=>typeof x==='string'?x.trim():'');
    if(options.some(x=>x.length<1||x.length>180)||new Set(options.map(x=>x.toLowerCase())).size!==4)return {error:'Answer options must be nonempty and distinct'};
    if(!Number.isInteger(q.correct)||q.correct<0||q.correct>3)return {error:'Choose the correct answer'};
    const explanation=typeof q.explanation==='string'?q.explanation.trim():'';
    if(explanation.length>500)return {error:'Explanation is too long'};
    questions.push({text,options,correct:q.correct,explanation});
  }
  return {value:{title,topic,questions}};
}
export const publicQuestion=q=>({id:q.id,text:q.text,topic:q.topic,options:q.options,difficulty:q.difficulty||'teacher'});
