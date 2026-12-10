/*
 * Tests for the words in Help (js/help.js). Run with: node tests/help.test.js
 */
'use strict';

var assert = require('assert');
var S = require('../js/sets.js');
var H = require('../js/help.js');

var passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed++; console.log('FAIL ' + name + '\n  ' + e.message); }
}

test('help: three tabs, and every block is a kind the page can draw', function () {
  assert.deepStrictEqual(H.tabs.map(function (t) { return t.title; }), ['Problem Sets', 'Setup', 'Gameplay']);
  var kinds = ['p', 'list', 'steps', 'code', 'table', 'keys'];
  H.tabs.forEach(function (tab) {
    assert.ok(tab.sections.length >= 5, tab.title + ' has sections');
    tab.sections.forEach(function (sec) {
      assert.ok(sec.title && sec.blocks.length, tab.title + ': a section has a title and words');
      sec.blocks.forEach(function (b) {
        assert.ok(kinds.indexOf(b[0]) >= 0, 'unknown block ' + b[0]);
        if (b[0] === 'table') b[1].rows.forEach(function (r) { assert.strictEqual(r.length, b[1].head.length, sec.title + ': a row matches its header'); });
        if (b[0] === 'keys') b[1].forEach(function (k) { assert.strictEqual(k.length, 2); });
        // Marks are closed: an odd count would print stars or backticks on screen.
        var texts = b[0] === 'p' ? [b[1]] : b[0] === 'list' || b[0] === 'steps' ? b[1] : b[0] === 'table' ? [].concat.apply([], b[1].rows) : [];
        texts.forEach(function (t) {
          assert.strictEqual((t.match(/\*\*/g) || []).length % 2, 0, 'open ** in: ' + t);
          assert.strictEqual((t.match(/`/g) || []).length % 2, 0, 'open ` in: ' + t);
        });
      });
    });
  });
});

test('help: the example set in Problem Sets is a set the game accepts', function () {
  var code = null;
  H.tabs[0].sections.forEach(function (sec) { sec.blocks.forEach(function (b) { if (b[0] === 'code') code = b[1]; }); });
  var p = S.parseSet(code, { kind: 'text' });
  assert.strictEqual(p.errors.length, 0);
  assert.strictEqual(p.warnings.length, 0);
  assert.strictEqual(p.set.title, 'Long division');
  assert.strictEqual(p.set.questions.length, 4);
});

console.log(passed + ' passed, ' + failed + ' failed, ' + (passed + failed) + ' tests');
if (failed) process.exit(1);
