/**
 * Unit tests for localStorage persistence.
 *
 * Node has no localStorage, so a minimal in-memory stub is installed on
 * globalThis before the module is imported. That lets the malformed-data paths be
 * exercised for real rather than assumed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

/** Minimal localStorage stand-in with the three methods storage.js uses. */
class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
}

globalThis.localStorage = new MemoryStorage();

const { loadStudents, saveStudents, SAMPLE_STUDENTS } = await import('../src/data/storage.js');

const KEY = 'student-management:records:v1';

test('first load returns the sample records', () => {
  localStorage.clear();
  const result = loadStudents();
  assert.equal(result.records.length, SAMPLE_STUDENTS.length);
  assert.equal(result.recovered, false);
  assert.equal(result.error, null);
});

test('saved records survive a round trip', () => {
  localStorage.clear();
  const records = [
    {
      id: 'x1',
      name: 'Test Student',
      rollNumber: 'TEST001',
      email: 'test@example.com',
      course: 'BCA',
      semester: 2,
      phone: '',
    },
  ];
  const saved = saveStudents(records);
  assert.equal(saved.ok, true);

  const loaded = loadStudents();
  assert.deepEqual(loaded.records, records);
  assert.equal(loaded.recovered, false);
});

test('malformed JSON falls back to samples and reports the problem', () => {
  localStorage.clear();
  localStorage.setItem(KEY, '{not valid json');
  const result = loadStudents();
  assert.equal(result.recovered, true);
  assert.match(result.error, /could not be read/i);
  assert.equal(result.records.length, SAMPLE_STUDENTS.length);
});

test('a non-array payload falls back to samples', () => {
  localStorage.clear();
  localStorage.setItem(KEY, JSON.stringify({ oops: true }));
  const result = loadStudents();
  assert.equal(result.recovered, true);
  assert.match(result.error, /not a list/i);
});

test('incomplete records are skipped and reported', () => {
  localStorage.clear();
  localStorage.setItem(
    KEY,
    JSON.stringify([
      { id: 'ok', name: 'Kept Student', rollNumber: 'KEEP01', email: 'k@example.com', course: 'BCA', semester: 1, phone: '' },
      { id: 'bad', name: '', rollNumber: 'BAD01', email: 'b@example.com', course: 'BCA', semester: 1, phone: '' },
      null,
      'not an object',
    ])
  );
  const result = loadStudents();
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0].name, 'Kept Student');
  assert.equal(result.recovered, true);
  assert.match(result.error, /incomplete/i);
});

test('unknown fields are dropped rather than persisted', () => {
  localStorage.clear();
  localStorage.setItem(
    KEY,
    JSON.stringify([
      {
        id: 'x',
        name: 'Student',
        rollNumber: 'R1',
        email: 's@example.com',
        course: 'BCA',
        semester: 1,
        phone: '',
        password: 'should-not-survive',
      },
    ])
  );
  const result = loadStudents();
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0].password, undefined);
});

test('a full storage quota is reported instead of throwing', () => {
  const failing = new MemoryStorage();
  failing.setItem = () => {
    const error = new Error('quota');
    error.name = 'QuotaExceededError';
    throw error;
  };
  const original = globalThis.localStorage;
  globalThis.localStorage = failing;
  try {
    const result = saveStudents([]);
    assert.equal(result.ok, false);
    assert.match(result.error, /full/i);
  } finally {
    globalThis.localStorage = original;
  }
});
