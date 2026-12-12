import {randomUUID} from 'node:crypto';
import {store} from '../storage.js';
import {advanceReview} from '../review-engine.js';
import {topicExists} from './topic.service.js';

export async function recordReviews(userId,results){
 const grouping=new Map();for(const r of results){let g=grouping.get(r.topic)||{total:0,correct:0};g.total++;if(r.isCorrect)g.correct++;grouping.set(r.topic,g);}
 const existing=(await store.all('reviewSchedules')).filter(x=>x.userId===userId);
 for(const [topic,g] of grouping){if(g.total<3||!topicExists(topic))continue;
   const previous=existing.find(x=>x.topic===topic);
   const patch=advanceReview(previous,Math.round(g.correct*100/g.total));
   if(previous)await store.update('reviewSchedules',previous.id,patch);
   else await store.insert('reviewSchedules',{id:randomUUID(),userId,topic,...patch});
 }
}
