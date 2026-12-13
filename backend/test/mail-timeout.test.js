import test from 'node:test';
import assert from 'node:assert/strict';
import {sendMail,setMailTransportForTests,setMailTimeoutForTests} from '../src/services/mail.service.js';

test('a mail server that never answers fails quickly instead of hanging registration', async () => {
  setMailTransportForTests({sendMail: () => new Promise(() => {})});
  setMailTimeoutForTests(60);
  const started = Date.now();
  await assert.rejects(sendMail({to: 'a@b.test', subject: 's', text: 't'}), /did not answer in time/);
  assert.ok(Date.now() - started < 1000);
  setMailTransportForTests(null); setMailTimeoutForTests(10000);
});

test('a mail server that answers in time still delivers', async () => {
  let sent = null;
  setMailTransportForTests({sendMail: async message => { sent = message; }});
  const result = await sendMail({to: 'a@b.test', subject: 's', text: 't'});
  assert.equal(result.delivered, true);
  assert.equal(sent.to, 'a@b.test');
  setMailTransportForTests(null);
});
