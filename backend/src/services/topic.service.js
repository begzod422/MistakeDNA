import {topicDefinitions} from '../questions.js';
export const topicExists = topic => topicDefinitions.some(t => t.key === topic);
