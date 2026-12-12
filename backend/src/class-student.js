import {analyze} from './analytics.js';

// Authorization is checked on every profile request, not only in the interface.
// A student is visible only while they belong to a class owned by this teacher.
export function canViewStudentInClass(klass, teacherId, student) {
  return Boolean(klass && teacherId && klass.teacherId === teacherId &&
    student && student.role === 'student' && Array.isArray(student.classIds) &&
    student.classIds.includes(klass.id));
}

export function buildStudentProgress(attempts = [], assignments = []) {
  const ordered = [...attempts].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
  const analysis = analyze(ordered);
  return {
    summary: {
      accuracy: analysis.accuracy,
      totalAnswers: analysis.totalAnswers,
      correctAnswers: analysis.correctAnswers,
      attemptsCount: analysis.attemptsCount,
      lastQuizAt: ordered[0]?.createdAt || null,
    },
    topics: analysis.topics,
    timeline: analysis.timeline,
    comparisons: analysis.comparisons,
    patterns: analysis.patterns.slice(0,8).map(p=>({tag:p.tag,topic:p.topic,count:p.count})),
    recommendations: analysis.recommendations,
    recentAttempts: ordered.slice(0,10).map(a=>({
      id:a.id, topic:a.topic, score:a.score, total:a.total,
      date:a.createdAt, assignmentId:a.assignmentId || null,
    })),
    assignments: assignments.map(a=>{
      const completed = ordered.find(x=>x.assignmentId===a.id);
      return {id:a.id,topic:a.topic,title:a.title,createdAt:a.createdAt,dueAt:a.dueAt||null,
        completed:!!completed, completedAt:completed?.createdAt||null,
        score:completed?.score??null, total:completed?.total??null};
    }),
  };
}
