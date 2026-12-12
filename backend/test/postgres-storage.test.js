import test from 'node:test';
import assert from 'node:assert/strict';
import {postgresTableForCollection,storageCollections} from '../src/storage.js';

test('PostgreSQL compatibility mapping covers all 20 v1.9 collections',()=>{
 assert.equal(storageCollections.length,20);
 assert.equal(postgresTableForCollection('teacherNotes'),'mdna_teacher_notes');
 assert.equal(postgresTableForCollection('reviewSchedules'),'mdna_review_schedules');
 assert.equal(postgresTableForCollection('supportTickets'),'mdna_support_tickets');
 assert.equal(postgresTableForCollection('notACollection'),null);
});
