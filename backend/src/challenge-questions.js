import {questions} from './questions.js';
// Reviewed intermediate difficulty questions; adds rather than modifies existing IDs.
const extra=[
 ['present-simple','Neither my sister nor my brothers ___ late for school.',['is','are','was','be'],1,'subject_verb','With neither...nor, the verb usually agrees with the closest subject: brothers are.'],
 ['present-simple','How often ___ your teacher give you homework?',['do','does','is','has'],1,'auxiliary','Your teacher is singular, so use does.'],
 ['present-simple','One of my friends ___ French fluently.',['speak','speaks','speaking','are speaking'],1,'third_person','One of my friends is singular, so use speaks.'],
 ['past-simple','Yesterday, the class ___ at nine in the morning.',['start','started','starts','starting'],1,'regular_past','Yesterday indicates Past Simple: started.'],
 ['past-simple','I ___ know the answer, so I asked the teacher.',['did not','does not','am not','do not'],0,'past_auxiliary','Use did not with the base form know.'],
 ['past-simple','She ___ her keys but found them later.',['lose','losed','lost','losing'],2,'irregular_past','Lose has the irregular past form lost.'],
 ['articles','He is ___ honest student.',['a','an','the only','no article'],1,'a_an','Honest has a silent h, so it begins with a vowel sound.'],
 ['articles','She plays ___ piano beautifully.',['a','an','the','no article'],2,'the_article','We commonly say play the piano.'],
 ['articles','We had ___ lunch at noon.',['a','an','the','no article'],3,'zero_article','Meals in general often use no article: have lunch.'],
 ['prepositions','She has lived here ___ 2020.',['for','since','during','from'],1,'time_preposition','Since points to a starting moment: since 2020.'],
 ['prepositions','They succeeded ___ solving the problem.',['at','in','on','for'],1,'fixed_preposition','The expression is succeed in doing something.'],
 ['prepositions','He is responsible ___ the report.',['to','on','for','in'],2,'fixed_preposition','Use responsible for.'],
 ['word-order','Choose the correct question.',['Why she did leave?','Why did she leave?','Did why she leave?','Why leave she did?'],1,'question_order','Use why + did + subject + base verb.'],
 ['word-order','Choose the natural sentence.',['Only yesterday I understood the rule.','I understood yesterday only the rule.','I only yesterday the rule understood.','Understood I the rule yesterday.'],0,'sentence_order','Only yesterday I understood the rule is grammatical and natural.'],
 ['word-order','Choose the correct word order.',['He has always been helpful.','He always has been helpful.','He has been always helpful.','Has he always been helpful.'],0,'adverb_position','Always commonly follows have in the present perfect.'],
 ['present-continuous','Why ___ you wearing a coat indoors?',['do','are','is','have'],1,'be_ing','The present continuous question is why are you wearing.'],
 ['present-continuous','The number of participants ___ increasing.',['are','am','is','be'],2,'be_ing','The number is singular: is increasing.'],
 ['present-continuous','I ___ not feeling well today.',['is','am','are','do'],1,'negative_continuous','Use am not with I.'],
];
const localizedForTag=new Map(questions.map(q=>[q.tag,q.explanation]));
export const challengeQuestions=extra.map(([topic,text,options,correct,tag,explanation],i)=>({id:`v17ch${String(i+1).padStart(2,'0')}`,topic,text,options,correct,tag,explanation:{en:explanation,ru:localizedForTag.get(tag)?.ru||explanation,uz:localizedForTag.get(tag)?.uz||explanation},difficulty:'intermediate'}));
