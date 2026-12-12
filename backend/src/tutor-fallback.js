// Hand-reviewed beginner examples: available even without a paid AI key.
const examples={
 'present-simple':'She plays tennis every weekend.',
 'past-simple':'They watched a film yesterday.',
 'articles':'I saw an elephant at the zoo.',
 'prepositions':'The lesson starts at nine o’clock.',
 'word-order':'Where do you live?',
 'present-continuous':'We are studying English now.'
};
const labels={ru:{example:'Ещё один пример:',simple:'Коротко:',look:'Посмотри на правильную форму:'},uz:{example:'Yana bir misol:',simple:'Qisqacha:',look:'To‘g‘ri shaklga qarang:'},en:{example:'Another example:',simple:'In short:',look:'Look at the correct form:'}};
export function tutorFallback(row,locale='ru',mode='explain'){
 const lang=labels[locale]||labels.ru;
 const explanation=row?.explanation?.[locale]||row?.explanation?.en||'';
 const example=examples[row.topic]||row?.options?.[row.correct]||'';
 if(mode==='example')return `${lang.example} ${example}\n${explanation}`;
 if(mode==='simple')return `${lang.simple} ${explanation}\n${lang.look} ${row.options?.[row.correct]||''}`;
 return explanation||`${lang.look} ${row.options?.[row.correct]||''}`;
}
