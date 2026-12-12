import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTrustProxy} from '../src/runtime-config.js';

test('TRUST_PROXY is off unless set', () => {
  assert.equal(parseTrustProxy(undefined), false);
  assert.equal(parseTrustProxy(''), false);
  assert.equal(parseTrustProxy('false'), false);
});

test('TRUST_PROXY accepts a hop count, a keyword or a subnet list', () => {
  assert.equal(parseTrustProxy('2'), 2);
  assert.equal(parseTrustProxy(' 1 '), 1);
  assert.equal(parseTrustProxy('loopback'), 'loopback');
  assert.deepEqual(parseTrustProxy('10.0.0.0/8, 172.16.0.0/12'), ['10.0.0.0/8', '172.16.0.0/12']);
});

test('TRUST_PROXY=true is refused because visitors could forge their IP', () => {
  assert.throws(() => parseTrustProxy('true'), /number of proxies/);
});
