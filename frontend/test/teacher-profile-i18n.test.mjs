import test from 'node:test';
import assert from 'node:assert/strict';
import {copy,tExtra} from '../lib/copy.js';

const keys=[
 'studentProfile','viewStudent','backToClass','refreshProgress','loadingProfile',
 'studentProfilePrivacy','studentAccuracy','studentAccuracyInfo','studentAnswers',
 'studentCorrect','studentAttempts','studentAllQuizzes','lastQuiz','lastQuizNotLogin',
 'noStudentAttempts','studentTopicResults','studentAnswersShort','studentPatterns',
 'studentPatternsNote','noPatternsForStudent','recentStudentTests','lastTenTests',
 'allStudentTopics','studentAssignments','assignmentDone','assignmentPending',
 'noAssignmentsForStudent','studentProfileDisclosure','classShareConsent',
 'leaveClass','leaveClassConfirm','classLeft','studentTrend','studentReviewSuggested'
];

test('all student-profile and enrollment controls translated into three languages',()=>{
 for(const language of ['ru','uz','en'])for(const key of keys){
   assert.equal(typeof copy[language][key],'string',`${language}.${key}`);
   assert.ok(copy[language][key].trim().length>0,`${language}.${key}`);
   assert.notEqual(tExtra(language,key),key);
 }
});
