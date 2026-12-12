import {questions,balanceAnswerPosition} from './questions.js';
// Reviewed intermediate difficulty questions; adds rather than modifies existing IDs.
const extra=[
 ['present-simple','Neither my sister nor my brothers ___ late for school.',['is','are','was','be'],1,'subject_verb','With neither...nor, the verb usually agrees with the closest subject: brothers are.'],
 ['present-simple','How often ___ your teacher give you homework?',['do','does','is','has'],1,'auxiliary','Your teacher is singular, so use does.'],
 ['present-simple','One of my friends ___ French fluently.',['speak','speaks','speaking','are speaking'],1,'third_person','One of my friends is singular, so use speaks.'],
 ['past-simple','Yesterday, the class ___ at nine in the morning.',['start','started','starts','starting'],1,'regular_past','Yesterday indicates Past Simple: started.'],
 ['past-simple','I ___ know the answer, so I asked the teacher.',['did not','does not','am not','do not'],0,'past_auxiliary','Use did not with the base form know.'],
 ['past-simple','She ___ her keys but found them later.',['lose','losed','lost','losing'],2,'irregular_past','Lose has the irregular past form lost.'],
 ['articles','She wants to buy ___ university textbook.',['a','an','the only','no article'],0,'a_an','University begins with a consonant sound (/j/), so use a.'],
 ['articles','She plays ___ piano beautifully.',['a','an','the','no article'],2,'the_article','We commonly say play the piano.'],
 ['articles','We had ___ lunch at noon.',['a','an','the','no article'],3,'zero_article','Meals in general often use no article: have lunch.'],
 ['prepositions','She has lived here ___ 2020.',['for','since','during','from'],1,'time_preposition','Since points to a starting moment: since 2020.'],
 ['prepositions','They succeeded ___ solving the problem.',['at','in','on','for'],1,'fixed_preposition','The expression is succeed in doing something.'],
 ['prepositions','He is responsible ___ the report.',['to','on','for','in'],2,'fixed_preposition','Use responsible for.'],
 ['word-order','Choose the correct question.',['Why she did leave?','Why did she leave?','Did why she leave?','Why leave she did?'],1,'question_order','Use why + did + subject + base verb.'],
 ['word-order','Choose the natural sentence.',['I understood the rule only yesterday.','I understood only yesterday the rule.','I only yesterday the rule understood.','Understood I the rule yesterday.'],0,'sentence_order','A time expression such as only yesterday usually goes at the end: subject + verb + object + time.'],
 ['word-order','Choose the correct word order.',['He has always been helpful.','He always has been helpful.','He has been always helpful.','Has he always been helpful.'],0,'adverb_position','Adverbs like always go after the first auxiliary verb: has always been.'],
 ['present-continuous','Why ___ you wearing a coat indoors?',['do','are','is','have'],1,'be_ing','The present continuous question is why are you wearing.'],
 ['present-continuous','The number of participants ___ increasing.',['are','am','is','be'],2,'be_ing','The number is singular: is increasing.'],
 ['present-continuous','I ___ not feeling well today.',['is','am','are','do'],1,'negative_continuous','Use am not with I.'],
];
// Russian and Uzbek explanations written for each question (the tag-level text is too general for these).
const localized=[
 ['С neither...nor глагол согласуется с ближайшим подлежащим: brothers, значит are.','Neither...nor da fe’l eng yaqin egaga moslashadi: brothers, demak are.'],
 ['Teacher в единственном числе, поэтому в вопросе используем does.','Teacher birlikda, shuning uchun savolda does ishlatiladi.'],
 ['Подлежащее One в единственном числе, поэтому speaks.','Ega One birlikda, shuning uchun speaks.'],
 ['Yesterday указывает на Past Simple: started.','Yesterday Past Simple ni bildiradi: started.'],
 ['В отрицании Past Simple используем did not и начальную форму глагола: did not know.','Past Simple inkorida did not va fe’lning oddiy shakli ishlatiladi: did not know.'],
 ['Lose неправильный глагол, его форма в прошедшем времени: lost.','Lose noto‘g‘ri fe’l, o‘tgan zamon shakli: lost.'],
 ['University начинается с согласного звука /j/, поэтому используем a.','University undosh /j/ tovushi bilan boshlanadi, shuning uchun a ishlatiladi.'],
 ['С музыкальными инструментами обычно используем the: play the piano.','Musiqa asboblari bilan odatda the ishlatiladi: play the piano.'],
 ['С названиями приёмов пищи артикль обычно не нужен: have lunch.','Ovqat nomlari bilan odatda artikl ishlatilmaydi: have lunch.'],
 ['Since указывает на момент начала: since 2020. For используется с длительностью: for two years.','Since boshlanish nuqtasini bildiradi: since 2020. For davomiylik bilan ishlatiladi: for two years.'],
 ['Устойчивое выражение: succeed in doing something.','Barqaror ibora: succeed in doing something.'],
 ['Устойчивое выражение: responsible for.','Barqaror ibora: responsible for.'],
 ['Порядок в вопросе: why + did + подлежащее + начальная форма глагола.','Savolda tartib: why + did + ega + fe’lning oddiy shakli.'],
 ['Обстоятельство времени only yesterday обычно стоит в конце: подлежащее + глагол + дополнение + время.','Only yesterday kabi vaqt bildiruvchi so‘z odatda oxirida turadi: ega + fe’l + to‘ldiruvchi + vaqt.'],
 ['Наречие always стоит после первого вспомогательного глагола: has always been.','Always ravishi birinchi yordamchi fe’ldan keyin keladi: has always been.'],
 ['В вопросе с you в Present Continuous используем are: why are you wearing.','You bilan Present Continuous savolida are ishlatiladi: why are you wearing.'],
 ['The number в единственном числе, поэтому is increasing.','The number birlikda, shuning uchun is increasing.'],
 ['С I в отрицании используем am not: I am not feeling.','I bilan inkorda am not ishlatiladi: I am not feeling.'],
];
const localizedForTag=new Map(questions.map(q=>[q.tag,q.explanation]));
export const challengeQuestions=extra.map(([topic,text,options,correct,tag,explanation],i)=>({id:`v17ch${String(i+1).padStart(2,'0')}`,topic,text,...balanceAnswerPosition(options,correct,(questions.length+i)%4),tag,explanation:{en:explanation,ru:localized[i]?.[0]||localizedForTag.get(tag)?.ru||explanation,uz:localized[i]?.[1]||localizedForTag.get(tag)?.uz||explanation},difficulty:'intermediate'}));
