export const REVIEW_DAYS=[1,3,7,14,30];
export function advanceReview(previous, percentage, at=new Date()){
  if(!Number.isFinite(percentage)||percentage<0||percentage>100)throw new Error('Invalid review result');
  const passed=percentage>=80;
  const nextStep=passed?Math.min((previous?.step??-1)+1,REVIEW_DAYS.length-1):0;
  const days=REVIEW_DAYS[nextStep];
  const now=new Date(at);
  if(Number.isNaN(now.getTime()))throw new Error('Invalid date');
  return {step:nextStep,intervalDays:days,lastAccuracy:Math.round(percentage),updatedAt:now.toISOString(),dueAt:new Date(now.getTime()+days*86400000).toISOString()};
}
export function reviewCards(schedules,now=Date.now()){
  return [...schedules].map(s=>({...s,due:Date.parse(s.dueAt)<=now})).sort((a,b)=>Date.parse(a.dueAt)-Date.parse(b.dueAt));
}
