/*
 * Tests for js/sets.js, the question-set parser shared by Showdown and Climb the Ladder.
 * The spec is the "Question sets (shared format)" section of PLAN.md.
 * Run from the repo root: node tests/sets.test.js
 * Plain Node, no packages.
 */
'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var S = require('../js/sets.js');
var Levels = require('../js/levels.js');

/* ---------- a tiny test runner ---------- */

var passed = 0;
var failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    failed++;
    console.log('FAIL  ' + name);
    console.log('      ' + String(e && e.message || e).split('\n').join('\n      '));
  }
}

/* ---------- helpers ---------- */

var HELP = 'Use Mild, Medium, Spicy, Extra Spicy or Ghost Pepper, or 1 to 5.';

function lines() { return Array.prototype.slice.call(arguments).join('\n'); }

function parse(text, kind) { return S.parseSet(text, kind ? { kind: kind } : undefined); }

// Asserts the exact error and warning messages, in order.
function expectMessages(r, errors, warnings) {
  assert.deepStrictEqual(r.errors.map(function (m) { return m.message; }), errors || [], 'errors');
  assert.deepStrictEqual(r.warnings.map(function (m) { return m.message; }), warnings || [], 'warnings');
}

function expectClean(r) { expectMessages(r, [], []); }

// The parts of a question that matter for play (no line numbers or ids).
function norm(q) {
  return {
    level: q.level, question: q.question, answer: q.answer,
    wrong: q.wrong.slice(), why: q.why.slice(),
    hint: q.hint, solution: q.solution, image: q.image, time: q.time, fixed: q.fixed
  };
}
function normAll(qs) { return qs.map(norm); }
function byLevel(qs) { return qs.slice().sort(function (a, b) { return a.level - b.level; }); }

// Rows of cells -> spreadsheet text. Cells here never hold commas, quotes or tabs.
function sheet(kind, rows) {
  var d = kind === 'csv' ? ',' : '\t';
  return rows.map(function (r) { return r.join(d); }).join('\n') + '\n';
}

/* ======================================================================
 * The example set
 * ==================================================================== */

test('example set: no errors or warnings, text kind, title, shuffle on', function () {
  var r = S.exampleSet();
  expectClean(r);
  assert.strictEqual(r.kind, 'text');
  assert.strictEqual(r.set.title, 'Long division');
  assert.strictEqual(r.set.shuffle, true);
});

test('example set: 9 questions, 3 per level, levels 1 to 3', function () {
  var qs = S.exampleSet().set.questions;
  assert.strictEqual(qs.length, 9);
  assert.deepStrictEqual(qs.map(function (q) { return q.level; }), [1, 1, 1, 2, 2, 2, 3, 3, 3]);
  assert.deepStrictEqual(qs.map(function (q) { return q.id; }), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepStrictEqual(qs.map(function (q) { return q.line; }), [5, 6, 7, 10, 13, 14, 17, 18, 19]);
  var c = S.levelCounts(S.exampleSet().set);
  assert.deepStrictEqual(c.counts, { 1: 3, 2: 3, 3: 3 });
  assert.deepStrictEqual(c.levels, [1, 2, 3]);
});

test('example set: open-answer questions', function () {
  var q = S.exampleSet().set.questions[0];
  assert.deepStrictEqual(norm(q), {
    level: 1, question: '122 ÷ 10', answer: '12 R2', wrong: [], why: [],
    hint: '', solution: '', image: '', time: 0, fixed: false
  });
  assert.strictEqual(S.exampleSet().set.questions[5].question, '1,151 ÷ 12');
});

test('example set: the multiple-choice question has its wrong options, WHY and HINT', function () {
  var q = S.exampleSet().set.questions[3];
  assert.strictEqual(q.question, '852 ÷ 8');
  assert.strictEqual(q.answer, '106 R4');
  assert.deepStrictEqual(q.wrong, ['16 R4', '106', '105 R12']);
  assert.deepStrictEqual(q.why, [
    'Left out the 0 in the tens place.',
    'Left out the remainder.',
    'The remainder is bigger than 8.'
  ]);
  assert.strictEqual(q.hint, 'How many 8s are in 85?');
  assert.strictEqual(q.solution, '');
});

test('example set: the SOLUTION goes with the last Spicy question', function () {
  var q = S.exampleSet().set.questions[8];
  assert.strictEqual(q.question, '15,623 ÷ 124');
  assert.strictEqual(q.answer, '125 R123');
  assert.strictEqual(q.solution, '124 × 125 = 15,500. 15,623 − 15,500 = 123.');
});

test('example set: sets/example.txt matches the built-in copy', function () {
  var file = fs.readFileSync(path.join(__dirname, '..', 'sets', 'example.txt'), 'utf8');
  assert.strictEqual(file, S.EXAMPLE_TEXT);
});

test('example set: the built-in copy matches the example in PLAN.md', function () {
  var plan = fs.readFileSync(path.join(__dirname, '..', 'PLAN.md'), 'utf8');
  var m = /### The text format\s*```\n([\s\S]*?)```/.exec(plan);
  assert.ok(m, 'found the example in PLAN.md');
  assert.strictEqual(m[1], S.EXAMPLE_TEXT);
});

/* ======================================================================
 * Text format: what it reads
 * ==================================================================== */

test('text: TITLE and SHUFFLE lines', function () {
  var r = parse(lines('TITLE: Facts', 'SHUFFLE: no', 'LEVEL: Mild', '2 + 2 | 4'));
  expectClean(r);
  assert.strictEqual(r.set.title, 'Facts');
  assert.strictEqual(r.set.shuffle, false);
  assert.strictEqual(parse(lines('SHUFFLE: yes', 'LEVEL: Mild', '2 + 2 | 4')).set.shuffle, true);
  assert.strictEqual(parse(lines('Shuffle: NO', 'LEVEL: Mild', '2 + 2 | 4')).set.shuffle, false);
  assert.strictEqual(parse(lines('LEVEL: Mild', '2 + 2 | 4')).set.shuffle, true, 'yes by default');
  assert.strictEqual(parse(lines('TITLE:', 'LEVEL: Mild', '2 + 2 | 4')).set.title, '', 'an empty TITLE is ignored');
});

test('text: level names in any letter case', function () {
  var r = parse(lines(
    'LEVEL: mild', 'a | 1',
    'LEVEL: MEDIUM', 'b | 2',
    'LEVEL: sPiCy', 'c | 3',
    'LEVEL: extra SPICY', 'd | 4',
    'LEVEL: Ghost pepper', 'e | 5',
    'level: ghost PEPPER', 'f | 6'
  ));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.level; }), [1, 2, 3, 4, 5, 5]);
});

test('text: levels as numbers 1 to 5', function () {
  for (var n = 1; n <= 5; n++) {
    var r = parse(lines('LEVEL: ' + n, 'q | a'));
    expectClean(r);
    assert.strictEqual(r.set.questions[0].level, n);
  }
});

test('text: levels in any order and more than once', function () {
  var r = parse(lines('LEVEL: Spicy', 'a | 1', 'LEVEL: Mild', 'b | 2', 'LEVEL: 3', 'c | 3', 'LEVEL: Ghost Pepper', 'd | 4'));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.level; }), [3, 1, 3, 5]);
  assert.deepStrictEqual(S.levelCounts(r.set).levels, [1, 3, 5]);
  assert.deepStrictEqual(S.levelCounts(r.set).counts, { 1: 1, 3: 2, 5: 1 });
});

test('text: # comments and blank lines are skipped but still counted in line numbers', function () {
  var r = parse(lines('# a comment', '', '   # an indented comment', 'LEVEL: Mild', '', '# 2 + 2 | 4', '3 + 3 | 6', '   ', '4 + 4 | 8'));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.question; }), ['3 + 3', '4 + 4']);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.line; }), [7, 9]);
});

test('text: spaces around | are ignored', function () {
  var r = parse(lines('LEVEL: Mild', '2+2|4|5', '   3 + 3    |   6   |  7  '));
  expectClean(r);
  assert.deepStrictEqual(normAll(r.set.questions).map(function (q) { return [q.question, q.answer, q.wrong]; }),
    [['2+2', '4', ['5']], ['3 + 3', '6', ['7']]]);
});

test('text: commas in numbers are kept', function () {
  var q = parse(lines('LEVEL: Spicy', '1,625 ÷ 22 | 73 R19 | 1,625')).set.questions[0];
  assert.strictEqual(q.question, '1,625 ÷ 22');
  assert.deepStrictEqual(q.wrong, ['1,625']);
});

test('text: multiple choice with 1 to 5 wrong options', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1 | 2', 'b | 1 | 2 | 3 | 4 | 5 | 6'));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions[0].wrong, ['2']);
  assert.deepStrictEqual(r.set.questions[1].wrong, ['2', '3', '4', '5', '6']);
});

test('text: \\| is a pipe inside a field', function () {
  var r = parse(lines(
    'LEVEL: Mild',
    '\\|−3\\| + 1 | 4 | \\|4\\| | −2',
    '  WHY: Kept the \\| marks. | Subtracted.'
  ));
  expectClean(r);
  var q = r.set.questions[0];
  assert.strictEqual(q.question, '|−3| + 1');
  assert.strictEqual(q.answer, '4');
  assert.deepStrictEqual(q.wrong, ['|4|', '−2']);
  assert.deepStrictEqual(q.why, ['Kept the | marks.', 'Subtracted.']);
});

test('text: a trailing | is ignored', function () {
  var r = parse(lines('LEVEL: Mild', '2 + 2 | 4 |', '3 + 3 | 6 | 7 |', '4 + 4 | 8 | 9 |  |'));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.wrong; }), [[], ['7'], ['9']]);
});

test('text: detail lines, indented with spaces or a tab, or not at all', function () {
  var r = parse(lines(
    'LEVEL: Medium',
    '852 ÷ 8 | 106 R4 | 16 R4 | 106',
    '  WHY: Left out the 0. | Left out the remainder.',
    '\tHINT: How many 8s are in 85?',
    'SOLUTION: 8 × 106 = 848, and 852 − 848 = 4.',
    '    IMAGE: images/bar-model-3.png',
    '  TIME: 240',
    '  ORDER: fixed'
  ), 'text');
  expectClean(r);
  assert.deepStrictEqual(norm(r.set.questions[0]), {
    level: 2, question: '852 ÷ 8', answer: '106 R4', wrong: ['16 R4', '106'],
    why: ['Left out the 0.', 'Left out the remainder.'],
    hint: 'How many 8s are in 85?', solution: '8 × 106 = 848, and 852 − 848 = 4.',
    image: 'images/bar-model-3.png', time: 240, fixed: true
  });
});

test('text: detail keys in any letter case (without a |), ORDER: Fixed', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1 | 2', '  hint: Count up.', '  Solution: 1.', '  time: 60', '  order: Fixed'));
  expectClean(r);
  var q = r.set.questions[0];
  assert.strictEqual(q.hint, 'Count up.');
  assert.strictEqual(q.solution, '1.');
  assert.strictEqual(q.time, 60);
  assert.strictEqual(q.fixed, true);
});

test('text: details go to the question just above them', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1', '  HINT: for a', 'b | 2', '', '# note', '  HINT: for b'));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.hint; }), ['for a', 'for b']);
});

test('text: WHY can skip a spot, and fewer notes than wrong options is fine', function () {
  var r = parse(lines(
    'LEVEL: Medium',
    'a | 1 | 2 | 3',
    '  WHY: | Left out the remainder.',
    'b | 1 | 2 | 3 | 4',
    '  WHY: First only.',
    'c | 1 | 2 | 3',
    '  WHY: x | |'
  ));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.why; }), [
    ['', 'Left out the remainder.'],
    ['First only.', '', ''],
    ['x', '']
  ]);
});

test('text: IMAGE takes a web address, a repo file or a data:image', function () {
  var r = parse(lines(
    'LEVEL: Mild',
    'a | 1', '  IMAGE: https://example.com/pic.png',
    'b | 2', '  IMAGE: images/bar-model-3.png',
    'c | 3', '  IMAGE: data:image/png;base64,AAAA'
  ));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.image; }),
    ['https://example.com/pic.png', 'images/bar-model-3.png', 'data:image/png;base64,AAAA']);
});

test('text: TIME from 5 to 3600 seconds', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1', '  TIME: 5', 'b | 2', '  TIME: 3600'));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.time; }), [5, 3600]);
});

test('text: a lower-case key line with a | is a question', function () {
  var r = parse(lines(
    'LEVEL: Mild',
    'Time: 3:15 to 4:00 | 45 minutes',
    'Order: 1/2, 1/3, 1/4 from least to greatest | 1/4, 1/3, 1/2',
    'hint: 2 + 2 | 4',
    'level: 7 + 7 | 14'
  ));
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return [q.level, q.question, q.answer]; }), [
    [1, 'Time: 3:15 to 4:00', '45 minutes'],
    [1, 'Order: 1/2, 1/3, 1/4 from least to greatest', '1/4, 1/3, 1/2'],
    [1, 'hint: 2 + 2', '4'],
    [1, 'level: 7 + 7', '14']
  ]);
});

test('text: a key in capitals stays a key even with a |, and why: always splits on |', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1 | 2 | 3', '  HINT: |−3| is 3.', '  why: one | two'));
  expectClean(r);
  assert.strictEqual(r.set.questions[0].hint, '|−3| is 3.');
  assert.deepStrictEqual(r.set.questions[0].why, ['one', 'two']);
  assert.strictEqual(r.set.questions.length, 1);
});

test('text: Windows (CRLF) and old Mac (CR) line endings', function () {
  var plain = S.exampleSet();
  ['\r\n', '\r'].forEach(function (eol) {
    var r = parse(S.EXAMPLE_TEXT.replace(/\n/g, eol));
    expectClean(r);
    assert.strictEqual(r.set.title, 'Long division');
    assert.deepStrictEqual(normAll(r.set.questions), normAll(plain.set.questions));
    assert.deepStrictEqual(r.set.questions.map(function (q) { return q.line; }), [5, 6, 7, 10, 13, 14, 17, 18, 19]);
    assert.ok(r.set.questions.every(function (q) {
      return !/\r/.test(q.question + q.answer + q.wrong.join('') + q.why.join('') + q.hint + q.solution);
    }), 'no stray \\r in any field');
  });
});

test('text: a file with a byte-order mark', function () {
  var r = parse('﻿' + S.EXAMPLE_TEXT);
  expectClean(r);
  assert.strictEqual(r.kind, 'text');
  assert.strictEqual(r.set.title, 'Long division');
  assert.strictEqual(r.set.questions.length, 9);
  var r2 = parse('﻿TITLE: Facts\r\nLEVEL: Mild\r\n2 + 2 | 4\r\n');
  expectClean(r2);
  assert.strictEqual(r2.set.title, 'Facts');
});

/* ======================================================================
 * Text format: every error, with its line number
 * ==================================================================== */

test('text error: the message object has kind, line, where, text and message', function () {
  var r = parse(lines('TITLE: T', '', 'LEVEL: Mild', '1 + 1 | 2', '2 + 2 | 4', '# next one is missing its answer', '3 + 3 |'));
  expectMessages(r, ['Line 7: this question needs an answer after the |.']);
  assert.deepStrictEqual(Object.assign({}, r.errors[0]), {
    kind: 'error', line: 7, where: 'Line 7',
    text: 'this question needs an answer after the |.',
    message: 'Line 7: this question needs an answer after the |.'
  });
  assert.strictEqual(r.set.questions.length, 2, 'the bad question is left out');
});

test('text error: "Hot" isn\'t a level (PLAN example, line 3)', function () {
  var r = parse(lines('TITLE: T', '', 'LEVEL: Hot', '1 + 1 | 2', 'LEVEL: Mild', '2 + 2 | 4'));
  expectMessages(r, ['Line 3: "Hot" isn\'t a level. ' + HELP]);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return [q.level, q.question]; }), [[1, '2 + 2']],
    'questions under a bad LEVEL line are not added to any level');
});

test('text error: a long level name is cut short in the message', function () {
  var r = parse(lines('LEVEL: Hottest of the hot peppers', 'a | 1', 'LEVEL: Mild', 'b | 2'));
  expectMessages(r, ['Line 1: "Hottest of the hot pep…" isn\'t a level. ' + HELP]);
  expectMessages(parse(lines('LEVEL: 6', 'a | 1')), ['Line 1: "6" isn\'t a level. ' + HELP]);
  expectMessages(parse(lines('LEVEL: 0', 'a | 1')), ['Line 1: "0" isn\'t a level. ' + HELP]);
});

test('text error: LEVEL needs a name', function () {
  var r = parse(lines('TITLE: T', 'LEVEL:', '2 + 2 | 4', 'LEVEL: Mild', '3 + 3 | 6'));
  expectMessages(r, ['Line 2: LEVEL needs a name. ' + HELP]);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.question; }), ['3 + 3']);
});

test('text error: HINT needs a question above it (PLAN example, line 12)', function () {
  var r = parse(lines(
    'LEVEL: Mild', '1 + 1 | 2', '2 + 2 | 4', '3 + 3 | 6', '',
    'LEVEL: Medium', '# Medium questions', '12 + 12 | 24', '13 + 13 | 26', '',
    'LEVEL: Spicy', 'HINT: Add the tens first.', '99 + 99 | 198'
  ));
  expectMessages(r, ['Line 12: HINT needs a question above it.']);
  assert.strictEqual(r.set.questions[4].hint, '', 'the hint did not land on the Medium question');
});

test('text error: every detail line needs a question above it', function () {
  ['HINT: x', 'SOLUTION: x', 'WHY: x | y', 'IMAGE: images/a.png', 'TIME: 60', 'ORDER: fixed'].forEach(function (d) {
    var key = d.split(':')[0];
    expectMessages(parse(lines('LEVEL: Mild', d, '2 + 2 | 4')), ['Line 2: ' + key + ' needs a question above it.']);
    expectMessages(parse(lines(d, 'LEVEL: Mild', '2 + 2 | 4')), ['Line 1: ' + key + ' needs a question above it.']);
  });
});

test('text error: a question before the first LEVEL line', function () {
  var r = parse(lines('TITLE: T', '2 + 2 | 4', '  HINT: no extra error for this', '3 + 3 | 6', 'LEVEL: Mild', '4 + 4 | 8'));
  expectMessages(r, [
    'Line 2: this question needs a LEVEL line above it, like LEVEL: Mild.',
    'Line 4: this question needs a LEVEL line above it, like LEVEL: Mild.'
  ]);
  assert.strictEqual(r.set.questions.length, 1);
});

test('text error: a question with no |', function () {
  var r = parse(lines('LEVEL: Mild', '1 + 1 | 2', '2 + 2', '  HINT: no extra error for this'));
  expectMessages(r, ['Line 3: this question needs a | and then its answer.']);
  assert.strictEqual(r.set.questions[0].hint, '', 'the hint went to the bad question, not the one before');
});

test('text error: nothing before the |', function () {
  var r = parse(lines('LEVEL: Mild', '1 + 1 | 2', '| 4', '  | 4 | 5'));
  expectMessages(r, [
    'Line 3: this line needs a question before the |.',
    'Line 4: this line needs a question before the |.'
  ]);
});

test('text error: nothing after the |', function () {
  var r = parse(lines('LEVEL: Mild', '1 + 1 | 2', '2 + 2 |', '3 + 3 |   '));
  expectMessages(r, [
    'Line 3: this question needs an answer after the |.',
    'Line 4: this question needs an answer after the |.'
  ]);
});

test('text error: an empty wrong option', function () {
  var r = parse(lines('LEVEL: Mild', '1 + 1 | 2', 'a | 1 | | 3', 'b | 1 | 2 | | 4'));
  expectMessages(r, [
    'Line 3: wrong option 1 is empty. Take out the extra |.',
    'Line 4: wrong option 2 is empty. Take out the extra |.'
  ]);
});

test('text error: 7 options (PLAN example, line 15)', function () {
  var src = ['LEVEL: Mild'];
  for (var i = 1; i <= 13; i++) src.push(i + ' + 1 | ' + (i + 1));
  src.push('5 × 5 | 25 | 10 | 20 | 30 | 52 | 55 | 26');
  src.push('6 × 6 | 36 | 1 | 2 | 3 | 4 | 5 | 6 | 7');
  var r = parse(src.join('\n'));
  expectMessages(r, [
    'Line 15: this question has 7 options. Use 6 or fewer.',
    'Line 16: this question has 8 options. Use 6 or fewer.'
  ]);
  assert.strictEqual(r.set.questions.length, 13);
});

test('text error: IMAGE that is not a web address or a repo file', function () {
  var msg = 'IMAGE needs a web address (https://…) or a file in the images folder, like images/bar-model.png.';
  var r = parse(lines(
    'LEVEL: Mild', 'a | 1',
    '  IMAGE: javascript:alert(1)',
    '  IMAGE: //evil.example/x.png',
    '  IMAGE: images/a"b.png',
    '  IMAGE: ftp://example.com/x.png',
    '  IMAGE:'
  ));
  expectMessages(r, [3, 4, 5, 6, 7].map(function (n) { return 'Line ' + n + ': ' + msg; }));
  assert.strictEqual(r.set.questions[0].image, '');
});

test('text error: TIME outside 5 to 3600 or not a whole number', function () {
  var msg = 'TIME needs a number of seconds from 5 to 3600, like TIME: 90.';
  var r = parse(lines('LEVEL: Mild', 'a | 1', '  TIME: 4', '  TIME: 3601', '  TIME: 1.5', '  TIME: 90s', '  TIME:'));
  expectMessages(r, [3, 4, 5, 6, 7].map(function (n) { return 'Line ' + n + ': ' + msg; }));
  assert.strictEqual(r.set.questions[0].time, 0);
});

test('text error: ORDER can only be fixed', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1 | 2', '  ORDER: random'));
  expectMessages(r, ['Line 3: ORDER can only be "fixed".']);
  assert.strictEqual(r.set.questions[0].fixed, false);
});

test('text error: a set with no questions', function () {
  ['', '# only a comment\n\n', 'TITLE: Empty', '   \n\n'].forEach(function (src) {
    var r = parse(src);
    expectMessages(r, ['This set has no questions yet.']);
    assert.strictEqual(r.errors[0].line, 0);
    assert.strictEqual(r.errors[0].where, '');
  });
  // With other errors already listed, the "no questions" error is left out.
  expectMessages(parse(lines('2 + 2 | 4')), ['Line 1: this question needs a LEVEL line above it, like LEVEL: Mild.']);
});

test('text error: every problem in a set is listed, in line order', function () {
  var r = parse(lines(
    '2 + 2 | 4',                              // 1 no LEVEL yet
    'LEVEL: Hot',                             // 2 not a level
    '3 + 3 | 6',                              // 3 (under a bad LEVEL)
    'LEVEL: Mild',                            // 4
    'HINT: x',                                // 5 no question above
    '5 + 5',                                  // 6 no |
    '6 + 6 |',                                // 7 no answer
    '7 + 7 | 14 | 1 | 2 | 3 | 4 | 5 | 6',     // 8 7 options
    '8 + 8 | 16',                             // 9 fine
    '  TIME: 1',                              // 10 bad TIME
    '  WHY: a'                                // 11 warning: no wrong options
  ));
  assert.deepStrictEqual(r.errors.map(function (m) { return m.line; }), [1, 2, 5, 6, 7, 8, 10]);
  assert.deepStrictEqual(r.warnings.map(function (m) { return m.line; }), [11]);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.question; }), ['8 + 8']);
});

/* ======================================================================
 * Text format: every warning, with its line number
 * ==================================================================== */

test('text warning: a level with no questions under it', function () {
  var r = parse(lines('LEVEL: Mild', 'LEVEL: Medium', '2 + 2 | 4', 'LEVEL: Spicy'));
  expectMessages(r, [], ['Line 1: Mild has no questions under it.', 'Line 4: Spicy has no questions under it.']);
  assert.strictEqual(r.warnings[0].kind, 'warning');
  assert.strictEqual(r.warnings[1].line, 4);
});

test('text warning: an empty HINT or SOLUTION', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1', '  HINT:', '  SOLUTION:   '));
  expectMessages(r, [], ['Line 3: HINT is empty, so it is skipped.', 'Line 4: SOLUTION is empty, so it is skipped.']);
});

test('text warning: a second HINT or SOLUTION (the last one is used)', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1', '  HINT: first', '  HINT: second', '  SOLUTION: one', '  SOLUTION: two'));
  expectMessages(r, [], [
    'Line 4: this question already has a HINT. The last one is used.',
    'Line 6: this question already has a SOLUTION. The last one is used.'
  ]);
  assert.strictEqual(r.set.questions[0].hint, 'second');
  assert.strictEqual(r.set.questions[0].solution, 'two');
});

test('text warning: an empty WHY', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1 | 2', '  WHY:', 'b | 1 | 2', '  WHY: |  | '));
  expectMessages(r, [], ['Line 3: WHY is empty, so it is skipped.', 'Line 5: WHY is empty, so it is skipped.']);
  assert.deepStrictEqual(r.set.questions[0].why, []);
});

test('text warning: WHY on an open-answer question', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1', '  WHY: Forgot to carry.'));
  expectMessages(r, [], ['Line 3: WHY explains wrong options, but this question has none, so WHY is skipped.']);
  assert.deepStrictEqual(r.set.questions[0].why, []);
});

test('text warning: WHY has more notes than wrong options (PLAN example, line 9)', function () {
  var r = parse(lines(
    'LEVEL: Medium', '1 | 1', '2 | 2', '3 | 3', '4 | 4', '5 | 5', '6 | 6',
    '852 ÷ 8 | 106 R4 | 16 R4 | 106',
    '  WHY: Left out the 0. | Left out the remainder. | An extra note.'
  ));
  expectMessages(r, [], ['Line 9: WHY has 3 notes, but the question has 2 wrong options. The extra note is skipped.']);
  assert.deepStrictEqual(r.set.questions[6].why, ['Left out the 0.', 'Left out the remainder.']);
});

test('text warning: WHY extra notes, singular and plural wording', function () {
  var r = parse(lines('LEVEL: Mild', 'a | 1 | 2', '  WHY: x | y', 'b | 1 | 2', '  WHY: w | x | y | z'));
  expectMessages(r, [], [
    'Line 3: WHY has 2 notes, but the question has 1 wrong option. The extra note is skipped.',
    'Line 5: WHY has 4 notes, but the question has 1 wrong option. The extra notes are skipped.'
  ]);
  assert.deepStrictEqual(r.set.questions[1].why, ['w']);
});

test('text warning: the answer is also a wrong option (any letter case)', function () {
  var r = parse(lines(
    'LEVEL: Mild',
    '2 + 2 | 4 | 5 | 4',
    'Is 7 prime? | Yes | yes | no',
    'Say it in words | The quotient is one hundred six | 5 | the quotient is one hundred six'
  ));
  expectMessages(r, [], [
    'Line 2: "4" is both the answer and a wrong option.',
    'Line 3: "Yes" is both the answer and a wrong option.',
    'Line 4: "The quotient is one hu…" is both the answer and a wrong option.'
  ]);
  assert.strictEqual(r.set.questions.length, 3, 'warnings do not drop the question');
});

test('text warning: SHUFFLE that is not yes or no', function () {
  var r = parse(lines('SHUFFLE: maybe', 'LEVEL: Mild', 'a | 1'));
  expectMessages(r, [], ['Line 1: SHUFFLE can be yes or no. The game uses yes.']);
  assert.strictEqual(r.set.shuffle, true);
});

/* ======================================================================
 * Spreadsheets: errors and warnings (each one checked as .csv and as pasted cells)
 * HINT/SOLUTION "empty" and "already has" can't happen in a spreadsheet (one cell each).
 * ==================================================================== */

var HEAD = ['Level', 'Question', 'Answer'];

['csv', 'tsv'].forEach(function (kind) {
  function p(rows) { return parse(sheet(kind, rows), kind); }

  test(kind + ' error: the header row is missing Level, Question or Answer', function () {
    var r = p([['Question', 'Answer', 'Wrong 1'], ['2+2', '4', '5']]);
    expectMessages(r, ['Row 1: the header row needs a column called Level.']);
    assert.strictEqual(r.set.questions.length, 0);
    expectMessages(p([['Level', 'Answer', 'Hint'], ['Mild', '4', 'x']]), ['Row 1: the header row needs a column called Question.']);
    expectMessages(p([['level', 'QUESTION', 'Notes'], ['Mild', '2+2', 'x']]), ['Row 1: the header row needs a column called Answer.']);
    var r2 = p([['TITLE: Facts'], ['Question', 'Answer']]);
    expectMessages(r2, ['Row 2: the header row needs a column called Level.']);
    assert.strictEqual(r2.errors[0].line, 2);
    assert.strictEqual(r2.errors[0].where, 'Row 2');
  });

  test(kind + ' error: a row with no level', function () {
    var r = p([HEAD, ['Mild', '1+1', '2'], ['', '2+2', '4']]);
    expectMessages(r, ['Row 3: this row needs a level. ' + HELP]);
    assert.strictEqual(r.set.questions.length, 1);
  });

  test(kind + ' error: a level that isn\'t a level', function () {
    expectMessages(p([HEAD, ['Hot', '2+2', '4']]), ['Row 2: "Hot" isn\'t a level. ' + HELP]);
    expectMessages(p([HEAD, ['6', '2+2', '4']]), ['Row 2: "6" isn\'t a level. ' + HELP]);
  });

  test(kind + ' error: a row with no answer', function () {
    var r = p([HEAD, ['Mild', '2+2', '']]);
    expectMessages(r, ['Row 2: this question needs an answer in the Answer column.']);
    assert.strictEqual(r.set.questions.length, 0);
  });

  test(kind + ' error: a row with a bad level and no answer lists both', function () {
    expectMessages(p([HEAD, ['Hot', '2+2', '']]), [
      'Row 2: "Hot" isn\'t a level. ' + HELP,
      'Row 2: this question needs an answer in the Answer column.'
    ]);
  });

  test(kind + ' error: too many options without a header row', function () {
    var r = p([['Mild', '5 × 5', '25', '1', '2', '3', '4', '5', '6'], ['Mild', '6 × 6', '36', '1', '2', '3', '4', '5', '6', '7']]);
    expectMessages(r, [
      'Row 1: this question has 7 options. Use 6 or fewer.',
      'Row 2: this question has 8 options. Use 6 or fewer.'
    ]);
    assert.strictEqual(r.set.questions.length, 0);
  });

  test(kind + ' error: bad Image, Time and Order cells', function () {
    var r = p([['Level', 'Question', 'Answer', 'Image', 'Time', 'Order'], ['Mild', '2+2', '4', 'javascript:alert(1)', '2', 'random']]);
    expectMessages(r, [
      'Row 2: IMAGE needs a web address (https://…) or a file in the images folder, like images/bar-model.png.',
      'Row 2: TIME needs a number of seconds from 5 to 3600, like TIME: 90.',
      'Row 2: ORDER can only be "fixed".'
    ]);
  });

  test(kind + ' error: no questions', function () {
    expectMessages(p([HEAD]), ['This set has no questions yet.']);
    expectMessages(p([HEAD, ['Mild', '', '4']]), ['This set has no questions yet.']);
  });

  test(kind + ' error: blank rows still count in row numbers', function () {
    var r = p([HEAD, [''], ['Mild', '1+1', '2'], ['', '', ''], ['Hot', '2+2', '4']]);
    expectMessages(r, ['Row 5: "Hot" isn\'t a level. ' + HELP]);
    assert.strictEqual(r.errors[0].line, 5);
  });

  test(kind + ' warning: SHUFFLE that is not yes or no', function () {
    var r = p([['SHUFFLE: maybe'], HEAD, ['Mild', '2+2', '4']]);
    expectMessages(r, [], ['Row 1: SHUFFLE can be yes or no. The game uses yes.']);
    assert.strictEqual(r.set.shuffle, true);
  });

  test(kind + ' warning: the answer is also a wrong option', function () {
    var r = p([['Mild', '2+2', '4', '4', '5']]);
    expectMessages(r, [], ['Row 1: "4" is both the answer and a wrong option.']);
    assert.strictEqual(r.set.questions.length, 1);
  });

  test(kind + ' warning: Why N without Wrong N', function () {
    var r = p([['Level', 'Question', 'Answer', 'Wrong 1', 'Wrong 2', 'Why 1', 'Why 2'], ['Mild', 'q', 'a', 'w1', '', 'n1', 'n2']]);
    expectMessages(r, [], ['Row 2: Why 2 has no Wrong 2 beside it, so it is skipped.']);
    assert.deepStrictEqual(r.set.questions[0].wrong, ['w1']);
    assert.deepStrictEqual(r.set.questions[0].why, ['n1']);
    assert.strictEqual(r.warnings[0].line, 2);
  });
});

/* ======================================================================
 * Spreadsheets: what they read
 * ==================================================================== */

test('csv: header names in any order and letter case, other columns ignored', function () {
  var r = parse(lines(
    'ANSWER,wrong 2,Notes,Question,LEVEL,Wrong 1,why 1,HINT,solution,IMAGE,time,Order',
    '4,6,ignore me,2+2,mild,5,Added one.,Count up.,2 + 2 = 4.,images/a.png,90,Fixed'
  ), 'csv');
  expectClean(r);
  assert.deepStrictEqual(norm(r.set.questions[0]), {
    level: 1, question: '2+2', answer: '4', wrong: ['5', '6'], why: ['Added one.', ''],
    hint: 'Count up.', solution: '2 + 2 = 4.', image: 'images/a.png', time: 90, fixed: true
  });
});

test('csv: header names may use _ - or # (Wrong_1, Why-1, Wrong #2)', function () {
  var r = parse(lines('Level,Question,Answer,Wrong_1,Wrong #2,Why-1', 'Mild,q,a,w1,w2,n1'), 'csv');
  expectClean(r);
  assert.deepStrictEqual(r.set.questions[0].wrong, ['w1', 'w2']);
  assert.deepStrictEqual(r.set.questions[0].why, ['n1', '']);
});

test('csv: level names in any letter case and as numbers', function () {
  var r = parse(lines('Level,Question,Answer', 'MILD,a,1', 'medium,b,2', '3,c,3', 'Extra spicy,d,4', 'ghost PEPPER,e,5', '5,f,6'), 'csv');
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.level; }), [1, 2, 3, 4, 5, 5]);
});

test('csv: without a header row, columns are Level, Question, Answer, Wrong 1 to 5', function () {
  var r = parse(lines('Mild,2+2,4', 'spicy,9 × 9,81,72,18,80,90,91', '2,3+3,6,,7'), 'csv');
  expectClean(r);
  assert.deepStrictEqual(normAll(r.set.questions).map(function (q) { return [q.level, q.question, q.answer, q.wrong]; }), [
    [1, '2+2', '4', []],
    [3, '9 × 9', '81', ['72', '18', '80', '90', '91']],
    [2, '3+3', '6', ['7']]
  ]);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.line; }), [1, 2, 3]);
});

test('csv: a blank Wrong column in the middle is skipped, and the Why notes stay beside their Wrong', function () {
  var r = parse(lines('Level,Question,Answer,Wrong 1,Wrong 2,Wrong 3,Why 1,Why 2,Why 3', 'Mild,q,a,,w2,w3,,n2,n3'), 'csv');
  expectClean(r);
  assert.deepStrictEqual(r.set.questions[0].wrong, ['w2', 'w3']);
  assert.deepStrictEqual(r.set.questions[0].why, ['n2', 'n3']);
});

test('csv: TITLE: and SHUFFLE: rows, value in the same cell or the next one', function () {
  var r = parse(lines('"TITLE: Fractions, decimals"', 'SHUFFLE: no', 'Level,Question,Answer', 'Mild,a,1'), 'csv');
  expectClean(r);
  assert.strictEqual(r.set.title, 'Fractions, decimals');
  assert.strictEqual(r.set.shuffle, false);
  assert.strictEqual(r.set.questions[0].line, 4);
  var r2 = parse(lines('Title:,Long division,,', 'shuffle:,No', 'Mild,a,1'), 'csv');
  expectClean(r2);
  assert.strictEqual(r2.set.title, 'Long division');
  assert.strictEqual(r2.set.shuffle, false);
  assert.strictEqual(r2.set.questions.length, 1, 'no header row after the TITLE row');
});

test('csv: rows with an empty Question are skipped', function () {
  var r = parse(lines('Level,Question,Answer', 'Mild,,4', ',,', '', 'Spicy,  ,9', 'Mild,2+2,4'), 'csv');
  expectClean(r);
  assert.strictEqual(r.set.questions.length, 1);
  assert.strictEqual(r.set.questions[0].line, 6);
});

test('csv: quoted cells with commas and doubled quotes', function () {
  var r = parse(lines(
    'Level,Question,Answer,Wrong 1',
    'Spicy,"1,625 ÷ 22",73 R19,"1,625"',
    'Mild,"She said ""hi"" twice, then left. How many words?",ok,',
    'Mild,A 12" ruler is how many feet?,1,'
  ), 'csv');
  expectClean(r);
  assert.deepStrictEqual(normAll(r.set.questions).map(function (q) { return [q.question, q.answer, q.wrong]; }), [
    ['1,625 ÷ 22', '73 R19', ['1,625']],
    ['She said "hi" twice, then left. How many words?', 'ok', []],
    ['A 12" ruler is how many feet?', '1', []]
  ]);
});

test('csv: Windows line endings, with the right row and line numbers', function () {
  var src = ['Level,Question,Answer', 'Mild,"2+2",4', 'Hot,3+3,6', 'Mild,"Line one', 'Line two",5', 'Mild,4+4,'].join('\r\n') + '\r\n';
  var r = parse(src, 'csv');
  expectMessages(r, [
    'Row 3: "Hot" isn\'t a level. ' + HELP,
    'Row 5: this question needs an answer in the Answer column.'
  ]);
  assert.deepStrictEqual(r.errors.map(function (m) { return m.line; }), [3, 6]);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.question; }), ['2+2', 'Line one\nLine two']);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return q.line; }), [2, 4]);
});

test('csv: a file with a byte-order mark (as Excel saves it)', function () {
  var src = '﻿Level,Question,Answer\r\nMild,2+2,4\r\n';
  assert.strictEqual(S.detectKind(src), 'csv');
  var r = parse(src);
  expectClean(r);
  assert.strictEqual(r.kind, 'csv');
  assert.strictEqual(r.set.questions.length, 1);
  expectClean(parse(src, 'csv'));
});

test('tsv: cells pasted from Google Sheets (tabs, a multi-line cell in quotes)', function () {
  var src = [
    'Level\tQuestion\tAnswer\tWrong 1\tWhy 1',
    'Mild\t"Sam has 3 bags.\nEach holds ""4"" apples.\nHow many apples?"\t12\t7\tAdded instead of multiplying.',
    'Medium\t1,625 ÷ 22\t73 R19\t\t',
    'Spicy\t15,623 ÷ 124\t\t\t',
    'Mild\tA 12" ruler is how many feet?\t1\t\t'
  ].join('\n');
  var r = parse(src);
  assert.strictEqual(r.kind, 'tsv');
  expectMessages(r, ['Row 4: this question needs an answer in the Answer column.']);
  assert.strictEqual(r.errors[0].line, 6, 'the paste-box line, after the 3-line cell');
  var qs = r.set.questions;
  assert.deepStrictEqual(normAll(qs).map(function (q) { return [q.level, q.question, q.answer, q.wrong, q.why]; }), [
    [1, 'Sam has 3 bags.\nEach holds "4" apples.\nHow many apples?', '12', ['7'], ['Added instead of multiplying.']],
    [2, '1,625 ÷ 22', '73 R19', [], []],
    [1, 'A 12" ruler is how many feet?', '1', [], []]
  ]);
  assert.deepStrictEqual(qs.map(function (q) { return q.line; }), [2, 5, 7]);
  // The same cells copied on Windows (CRLF) read the same way.
  var r2 = parse(src.replace(/\n/g, '\r\n'));
  assert.deepStrictEqual(normAll(r2.set.questions), normAll(qs));
  assert.deepStrictEqual(r2.errors.map(function (m) { return [m.message, m.line]; }), [[r.errors[0].message, 6]]);
});

test('tsv: pasted cells without a header row', function () {
  var r = parse('Mild\t2+2\t4\t5\nSpicy\t9 × 9\t81');
  assert.strictEqual(r.kind, 'tsv');
  expectClean(r);
  assert.deepStrictEqual(r.set.questions.map(function (q) { return [q.level, q.question, q.wrong]; }), [[1, '2+2', ['5']], [3, '9 × 9', []]]);
});

/* ======================================================================
 * detectKind
 * ==================================================================== */

test('detectKind: tabs mean pasted spreadsheet cells', function () {
  assert.strictEqual(S.detectKind('Level\tQuestion\tAnswer'), 'tsv');
  assert.strictEqual(S.detectKind('Mild\t2+2\t4'), 'tsv');
});

test('detectKind: a Level,Question header means CSV', function () {
  assert.strictEqual(S.detectKind('Level,Question,Answer\nMild,2+2,4'), 'csv');
  assert.strictEqual(S.detectKind('"Level","Question","Answer"'), 'csv');
  assert.strictEqual(S.detectKind('TITLE: Facts\nlevel, question, answer'), 'csv');
  assert.strictEqual(S.detectKind('# made by hand\n\nQuestion,Answer,Level'), 'csv');
  assert.strictEqual(S.detectKind('﻿Level,Question,Answer'), 'csv');
});

test('detectKind: everything else is the text format', function () {
  assert.strictEqual(S.detectKind(S.EXAMPLE_TEXT), 'text');
  assert.strictEqual(S.detectKind(''), 'text');
  assert.strictEqual(S.detectKind('Mild,2+2,4'), 'text');
  assert.strictEqual(S.detectKind('TITLE: Add, subtract\nLEVEL: Mild\n2+2 | 4'), 'text');
});

test('parseSet: a given kind overrides detection', function () {
  var r = parse('Level,Question,Answer\nMild,2+2,4', 'text');
  assert.strictEqual(r.kind, 'text');
  assert.ok(r.errors.length > 0);
  assert.strictEqual(parse('Level,Question,Answer\nMild,2+2,4').kind, 'csv');
});

/* ======================================================================
 * Small helpers: splitPipes, readDelimited, levelCounts
 * ==================================================================== */

test('splitPipes', function () {
  assert.deepStrictEqual(S.splitPipes('a | b'), ['a', 'b']);
  assert.deepStrictEqual(S.splitPipes('a|b|c'), ['a', 'b', 'c']);
  assert.deepStrictEqual(S.splitPipes('a \\| b | c'), ['a | b', 'c']);
  assert.deepStrictEqual(S.splitPipes('no pipe'), ['no pipe']);
  assert.deepStrictEqual(S.splitPipes('a\\b | c'), ['a\\b', 'c']);
  assert.deepStrictEqual(S.splitPipes(' a | '), ['a', '']);
});

test('readDelimited: rows, quotes and the line each row starts on', function () {
  assert.deepStrictEqual(S.readDelimited('a,b\n"c\nd",e\nf,g', ','), [
    { cells: ['a', 'b'], line: 1 },
    { cells: ['c\nd', 'e'], line: 2 },
    { cells: ['f', 'g'], line: 4 }
  ]);
  assert.deepStrictEqual(S.readDelimited('"x""y",z', ','), [{ cells: ['x"y', 'z'], line: 1 }]);
  assert.deepStrictEqual(S.readDelimited('a,b\r\nc,d\r\n', ','), [{ cells: ['a', 'b'], line: 1 }, { cells: ['c', 'd'], line: 2 }]);
  assert.deepStrictEqual(S.readDelimited('a\n\nb', ','), [{ cells: ['a'], line: 1 }, { cells: [''], line: 2 }, { cells: ['b'], line: 3 }]);
  assert.deepStrictEqual(S.readDelimited('"a\r\nb"\tc\r\nd', '\t'), [{ cells: ['a\nb', 'c'], line: 1 }, { cells: ['d'], line: 3 }]);
});

test('levelCounts', function () {
  assert.deepStrictEqual(S.levelCounts(null), { counts: {}, levels: [] });
  var r = parse(lines('LEVEL: 5', 'a | 1', 'LEVEL: 2', 'b | 2', 'c | 3'));
  assert.deepStrictEqual(S.levelCounts(r.set), { counts: { 2: 2, 5: 1 }, levels: [2, 5] });
});

test('levels.js: levelFromText', function () {
  assert.strictEqual(Levels.levelFromText('Extra  Spicy'), 4);
  assert.strictEqual(Levels.levelFromText(' ghost pepper '), 5);
  assert.strictEqual(Levels.levelFromText('Hot'), 0);
  assert.strictEqual(Levels.levelFromText('6'), 0);
  assert.strictEqual(Levels.levelFromText(''), 0);
});

/* ======================================================================
 * Math formatting
 * ==================================================================== */

var FRAC = function (n, d) {
  return '<span class="frac"><span class="frac-n">' + n + '</span><span class="frac-d">' + d + '</span></span>';
};

test('formatMath: fractions and mixed numbers', function () {
  assert.strictEqual(S.formatMath('{3/4}'), FRAC('3', '4'));
  assert.strictEqual(S.formatMath('{ 3 / 4 } of 12'), FRAC('3', '4') + ' of 12');
  assert.strictEqual(S.formatMath('2{1/2}'), '2' + FRAC('1', '2'));
});

test('formatMath: plain 3/4 and dates stay as typed', function () {
  assert.strictEqual(S.formatMath('3/4'), '3/4');
  assert.strictEqual(S.formatMath('12/25/2026'), '12/25/2026');
});

test('formatMath: exponents, both forms', function () {
  assert.strictEqual(S.formatMath('10^3'), '10<sup>3</sup>');
  assert.strictEqual(S.formatMath('x^{12}'), 'x<sup>12</sup>');
  assert.strictEqual(S.formatMath('10^-2'), '10<sup>-2</sup>');
  assert.strictEqual(S.formatMath('2^10 + 3^2'), '2<sup>10</sup> + 3<sup>2</sup>');
});

test('formatMath: a lone * between numbers shows as ×', function () {
  assert.strictEqual(S.formatMath('3 * 4'), '3 × 4');
  assert.strictEqual(S.formatMath('3*4'), '3×4');
  assert.strictEqual(S.formatMath('2*3*4'), '2×3×4');
  assert.strictEqual(S.formatMath('a * b'), 'a * b');
  assert.strictEqual(S.formatMath('3 ** 4'), '3 ** 4');
  assert.strictEqual(S.formatMath('*5'), '*5');
});

test('formatMath: \\n (typed) and real line breaks become <br>', function () {
  assert.strictEqual(S.formatMath('Line one\\nLine two'), 'Line one<br>Line two');
  assert.strictEqual(S.formatMath('a\nb\r\nc'), 'a<br>b<br>c');
});

test('formatMath: HTML is escaped, so <script> and tags can\'t get through', function () {
  assert.strictEqual(S.formatMath('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  ['x^{<img src=x onerror=alert(1)>}', '{<b>/2}', '{1/<i>}', '2{<svg onload=alert(1)>/3}', '"><script>'].forEach(function (s) {
    var out = S.formatMath(s);
    assert.ok(!/<(?!\/?(span|sup|br)\b)/.test(out), 'only span/sup/br tags in: ' + out);
    assert.ok(!/<(span|sup|br)[^>]*\son\w+=/i.test(out), 'no event handlers in: ' + out);
  });
  assert.strictEqual(S.formatMath('5 & 6 "a" \'b\''), '5 &amp; 6 &quot;a&quot; &#39;b&#39;');
});

test('formatMath: ordinary math text is unchanged', function () {
  assert.strictEqual(S.formatMath('1,625 ÷ 22 − 3 × 4 ≤ 5 ≥ 6 ≠ 7°'), '1,625 ÷ 22 − 3 × 4 ≤ 5 ≥ 6 ≠ 7°');
});

test('plainMath: math markers taken out', function () {
  assert.strictEqual(S.plainMath('{3/4} of 12'), '3/4 of 12');
  assert.strictEqual(S.plainMath('2{1/2}'), '2 1/2');
  assert.strictEqual(S.plainMath('x^{12}'), 'x^12');
  assert.strictEqual(S.plainMath('a\\nb'), 'a b');
  assert.strictEqual(S.plainMath('3*4'), '3×4');
  assert.strictEqual(S.plainMath('  a   b  '), 'a b');
});

test('escapeHTML', function () {
  assert.strictEqual(S.escapeHTML('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  assert.strictEqual(S.escapeHTML(null), '');
});

/* ======================================================================
 * Writing sets back out: toText and toCSV round trips
 * ==================================================================== */

var RICH = lines(
  'TITLE: Mixed review',
  'SHUFFLE: no',
  '',
  'LEVEL: Mild',
  '2 + 2 | 4',
  '{3/4} of 12 | 9 | 8 | 3 | 12',
  '  WHY: | Used {1/4} instead of {3/4}. | Left the whole unchanged.',
  '  HINT: Find {1/4} of 12 first.',
  '  SOLUTION: 12 ÷ 4 = 3, and 3 × 3 = 9.',
  'LEVEL: Medium',
  'Is 7 \\| 7 a pipe? | yes | no',
  '  ORDER: fixed',
  '  TIME: 90',
  '1,625 ÷ 22 | 73 R19 | 73 | 74 R1 | 7 R19 | 73 R9 | 703 R19',
  '  WHY: a | b | c | d | e',
  'LEVEL: Spicy',
  'Look at the model.\\nHow long is the bar? | 2{1/2}',
  '  IMAGE: images/bar-model-3.png',
  'He said "hi", then left. How many words? | 4 | 5',
  'LEVEL: Extra Spicy',
  '10^3 × 2 | 2,000',
  'LEVEL: Ghost Pepper',
  'x^{2} = 49. What is x? | 7 | 49 | 14',
  '  IMAGE: https://example.com/pic.png'
);

test('round trip: the rich test set parses cleanly', function () {
  var r = parse(RICH);
  expectClean(r);
  assert.strictEqual(r.set.questions.length, 8);
});

test('round trip: parseSet(toText(set).text) gives the same set (example and rich set)', function () {
  [S.exampleSet().set, parse(RICH).set].forEach(function (set) {
    var back = parse(S.toText(set).text);
    expectClean(back);
    assert.strictEqual(back.kind, 'text');
    assert.strictEqual(back.set.title, set.title);
    assert.strictEqual(back.set.shuffle, set.shuffle);
    assert.deepStrictEqual(normAll(back.set.questions), normAll(byLevel(set.questions)));
  });
});

test('round trip: parseSet(toCSV(set), {kind: "csv"}) gives the same set (example and rich set)', function () {
  [S.exampleSet().set, parse(RICH).set].forEach(function (set) {
    var back = parse(S.toCSV(set), 'csv');
    expectClean(back);
    assert.strictEqual(back.set.title, set.title);
    assert.strictEqual(back.set.shuffle, set.shuffle);
    assert.deepStrictEqual(normAll(back.set.questions), normAll(byLevel(set.questions)));
  });
});

test('round trip: toText puts levels in order', function () {
  var set = parse(lines('LEVEL: Spicy', 'c | 3', 'LEVEL: Mild', 'a | 1', 'LEVEL: Spicy', 'd | 4')).set;
  var back = parse(S.toText(set).text).set;
  assert.deepStrictEqual(back.questions.map(function (q) { return q.question; }), ['a', 'c', 'd']);
  assert.strictEqual(S.toText(set).text, 'LEVEL: Mild\na | 1\n\nLEVEL: Spicy\nc | 3\nd | 4\n');
});

test('toText: lines[i] is the question written on line i+1', function () {
  var out = S.toText(S.exampleSet().set);
  var back = parse(out.text).set;
  back.questions.forEach(function (q, i) { assert.strictEqual(out.lines[q.line - 1], i); });
  var text = out.text.split('\n');
  assert.strictEqual(text[9], '  WHY: Left out the 0 in the tens place. | Left out the remainder. | The remainder is bigger than 8.');
  assert.strictEqual(out.lines[9], 3, 'a detail line points at its question');
  assert.strictEqual(out.lines[0], -1, 'the TITLE line points at no question');
  assert.strictEqual(out.lines[2], -1, 'a LEVEL line points at no question');
});

test('toCSV: byte-order mark, CRLF, TITLE row, then the header', function () {
  var csv = S.toCSV(S.exampleSet().set);
  assert.strictEqual(csv.charCodeAt(0), 0xFEFF);
  var rows = csv.slice(1).split('\r\n');
  assert.strictEqual(rows[0], 'TITLE: Long division');
  assert.strictEqual(rows[1], 'Level,Question,Answer,Wrong 1,Wrong 2,Wrong 3,Why 1,Why 2,Why 3,Hint,Solution');
  assert.strictEqual(rows[2], 'Mild,122 ÷ 10,12 R2,,,,,,,,');
  assert.strictEqual(rows[rows.length - 1], '', 'ends with a line break');
  assert.ok(csv.indexOf('"1,151 ÷ 12"') > 0, 'a comma in a cell is quoted');
});

test('round trip: a multi-line spreadsheet cell comes back from toText as \\n, and looks the same', function () {
  var set = parse('Level\tQuestion\tAnswer\nMild\t"Line one\nLine two"\t4\n').set;
  var out = S.toText(set).text;
  assert.ok(out.indexOf('Line one\\nLine two | 4') >= 0);
  var back = parse(out).set.questions[0];
  assert.strictEqual(back.question, 'Line one\\nLine two');
  assert.strictEqual(S.formatMath(back.question), S.formatMath(set.questions[0].question));
});

// Known problems (see the report): these fail today.

test('round trip: a | in a HINT, SOLUTION or TITLE survives toText', function () {
  var set = parse(lines(
    'TITLE: Absolute value |x|',
    'LEVEL: Mild',
    '\\|−3\\| + 1 | 4',
    '  HINT: |−3| is the distance from 0 to −3.',
    '  SOLUTION: |−3| = 3, and 3 + 1 = 4.'
  )).set;
  assert.strictEqual(set.title, 'Absolute value |x|');
  var back = parse(S.toText(set).text);
  expectClean(back);
  assert.strictEqual(back.set.title, set.title);
  assert.deepStrictEqual(normAll(back.set.questions), normAll(set.questions));
});

test('round trip: a question that starts with # survives toText', function () {
  var set = parse(lines('Level,Question,Answer', 'Mild,# of sides on a hexagon,6', 'Mild,2+2,4'), 'csv').set;
  assert.strictEqual(set.questions.length, 2);
  var back = parse(S.toText(set).text);
  assert.deepStrictEqual(normAll(back.set.questions), normAll(set.questions));
});

test('csv: the too-many-options message never says "6 options. Use 6 or fewer" (blank Wrong cell before the extra)', function () {
  var r = parse('Mild,5 × 5,25,1,2,,4,5,6\n', 'csv');
  r.errors.forEach(function (m) {
    assert.ok(!/has [1-6] options\. Use 6 or fewer/.test(m.message), 'contradictory message: ' + m.message);
  });
});

/* ======================================================================
 * Recent sets (localStorage). In Node, sets.js looks for localStorage on its own
 * module scope, so these load levels.js and sets.js the way a browser does, in a
 * vm context with a fake localStorage.
 * ==================================================================== */

function fakeStorage(opts) {
  opts = opts || {};
  var data = {};
  return {
    data: data,
    getItem: function (k) { if (opts.broken) throw new Error('blocked'); return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem: function (k, v) { if (opts.broken) throw new Error('blocked'); data[k] = String(v); },
    removeItem: function (k) { delete data[k]; }
  };
}

function loadInBrowser(storage) {
  var ctx = vm.createContext({ localStorage: storage });
  ['levels.js', 'sets.js'].forEach(function (f) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx, { filename: f });
  });
  return ctx;
}

function plain(x) { return JSON.parse(JSON.stringify(x)); }

test('browser load: window.ChiliLevels and window.ChiliSets, same results as Node', function () {
  var ctx = loadInBrowser(fakeStorage());
  assert.ok(ctx.ChiliLevels && ctx.ChiliSets);
  assert.deepStrictEqual(plain(ctx.ChiliSets.exampleSet()), plain(S.exampleSet()));
  assert.strictEqual(ctx.ChiliSets.STORE_KEY, 'chiliGames.sets.v1');
});

test('recent sets: rememberSet stores the set under chiliGames.sets.v1', function () {
  var store = fakeStorage();
  var C = loadInBrowser(store).ChiliSets;
  assert.deepStrictEqual(plain(C.recentSets()), []);
  assert.strictEqual(C.lastSet(), null);
  var e = C.rememberSet(S.EXAMPLE_TEXT, 'text', '  Long division ');
  assert.strictEqual(e.title, 'Long division');
  assert.strictEqual(e.kind, 'text');
  assert.strictEqual(typeof e.id, 'string');
  assert.strictEqual(typeof e.when, 'number');
  var saved = JSON.parse(store.data['chiliGames.sets.v1']);
  assert.strictEqual(saved.recent.length, 1);
  assert.strictEqual(saved.recent[0].text, S.EXAMPLE_TEXT);
  assert.strictEqual(C.lastSet().id, e.id);
});

test('recent sets: newest first; same text or same title replaces the older copy', function () {
  var C = loadInBrowser(fakeStorage()).ChiliSets;
  C.rememberSet('text A', 'text', 'Fractions');
  C.rememberSet('text B', 'text', 'Decimals');
  C.rememberSet('text A', 'text', 'Fractions (again)');
  assert.deepStrictEqual(plain(C.recentSets()).map(function (e) { return e.title; }), ['Fractions (again)', 'Decimals']);
  C.rememberSet('text C', 'csv', 'Decimals');
  assert.deepStrictEqual(plain(C.recentSets()).map(function (e) { return [e.title, e.text, e.kind]; }),
    [['Decimals', 'text C', 'csv'], ['Fractions (again)', 'text A', 'text']]);
  C.rememberSet('untitled 1', 'text', '');
  C.rememberSet('untitled 2', 'text', '');
  assert.strictEqual(C.recentSets().length, 4, 'untitled sets are not merged by title');
});

test('recent sets: up to 10', function () {
  var C = loadInBrowser(fakeStorage()).ChiliSets;
  for (var i = 1; i <= 12; i++) C.rememberSet('text ' + i, 'text', 'Set ' + i);
  var titles = plain(C.recentSets()).map(function (e) { return e.title; });
  assert.strictEqual(titles.length, 10);
  assert.strictEqual(titles[0], 'Set 12');
  assert.strictEqual(titles[9], 'Set 3');
});

test('recent sets: forgetSet removes one by id', function () {
  var C = loadInBrowser(fakeStorage()).ChiliSets;
  var a = C.rememberSet('a', 'text', 'A');
  var b = C.rememberSet('b', 'text', 'B');
  C.forgetSet(b.id);
  assert.deepStrictEqual(plain(C.recentSets()).map(function (e) { return e.id; }), [a.id]);
  assert.strictEqual(C.lastSet().id, a.id);
});

test('recent sets: both games share one list', function () {
  var store = fakeStorage();
  var showdown = loadInBrowser(store).ChiliSets;
  var ladder = loadInBrowser(store).ChiliSets;
  showdown.rememberSet(S.EXAMPLE_TEXT, 'text', 'Long division');
  assert.strictEqual(ladder.lastSet().title, 'Long division');
});

test('recent sets: broken or blocked storage gives an empty list, not a crash', function () {
  var store = fakeStorage();
  store.data['chiliGames.sets.v1'] = '{not json';
  assert.deepStrictEqual(plain(loadInBrowser(store).ChiliSets.recentSets()), []);
  store.data['chiliGames.sets.v1'] = JSON.stringify({ recent: [{ title: 'no text' }, null, { text: 'ok', title: 'Ok' }] });
  assert.deepStrictEqual(plain(loadInBrowser(store).ChiliSets.recentSets()).map(function (e) { return e.title; }), ['Ok']);
  var C = loadInBrowser(fakeStorage({ broken: true })).ChiliSets;
  assert.deepStrictEqual(plain(C.recentSets()), []);
  assert.strictEqual(C.rememberSet('a', 'text', 'A').title, 'A');
  assert.strictEqual(C.lastSet(), null);
});

test('recent sets: in Node without localStorage they do nothing and don\'t throw', function () {
  assert.deepStrictEqual(S.recentSets(), []);
  S.rememberSet('a', 'text', 'A');
  assert.strictEqual(S.lastSet(), null);
});

/* ---------- fixes found by these tests ---------- */

test('csv: an unclosed quote is reported on the row where it starts', function () {
  var r = parse(lines('Level,Question,Answer', 'Mild,"5 inches,5', 'Mild,a,b'), 'csv');
  assert.ok(r.errors.some(function (m) { return m.message === 'Row 2: a quote mark (") in this row is never closed, so everything after it reads as one cell.'; }),
    r.errors.map(function (m) { return m.message; }).join(' / '));
});

test('detectKind: tab-indented detail lines are still the text format', function () {
  assert.strictEqual(S.detectKind('LEVEL: Mild\n852 ÷ 8 | 1 | 2\n\tWHY: a | b'), 'text');
  assert.strictEqual(S.detectKind('Mild\t63 ÷ 9\t7'), 'tsv');
});

test('spreadsheet without a header: a cell after Wrong 5 with a blank Wrong cell before it', function () {
  var r = parse('Mild,5 × 5,25,1,2,,4,5,6', 'csv');
  assert.strictEqual(r.errors[0].message, 'Row 1: this row has a cell after Wrong 5. Move it into an empty Wrong cell, or take it out.');
});

test('text: \\# at the start of a question keeps the #', function () {
  var r = parse(lines('LEVEL: Mild', '\\# of sides on a hexagon | 6'));
  assert.deepStrictEqual(r.errors, []);
  assert.strictEqual(r.set.questions[0].question, '# of sides on a hexagon');
});

/* ---------- summary ---------- */

console.log('\n' + passed + ' passed, ' + failed + ' failed, ' + (passed + failed) + ' tests');
if (failed) process.exit(1);
