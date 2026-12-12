// Pure helpers shared by class API and tests. The learner must still belong to the class.
export function assignmentsForStudent(assignments, studentId){
  return assignments.filter(a => !a.archived && (!a.studentId || a.studentId === studentId));
}
export function assignmentIsAvailable(assignment, user){
  return Boolean(assignment && !assignment.archived && user?.role === 'student' &&
    user.classIds?.includes(assignment.classId) &&
    (!assignment.studentId || assignment.studentId === user.id));
}
export function validatedNote(value){
  if(typeof value !== 'string')return null;
  const note=value.trim();
  return note.length >= 3 && note.length <= 600 ? note : null;
}
export function notesForStudent(notes, studentId, classIds){
  return notes.filter(n => n.studentId === studentId && classIds.includes(n.classId))
    .sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
}
export function progressAchievements(stats){
  const result=[];
  if(stats.attemptsCount >= 1)result.push('firstTest');
  if(stats.attemptsCount >= 5)result.push('fiveTests');
  if(stats.topics?.some(t=>t.total>=4&&t.accuracy>=80))result.push('strongTopic');
  if(stats.comparisons?.some(t=>t.delta>=10))result.push('improved');
  return result;
}
