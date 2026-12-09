/*
 * Question sets for the chili games: parser, validator, math formatting, example set
 * and the shared recent-sets list.
 * This file is shared with aaronrausch/climb-the-ladder and must stay identical in both repos.
 * Works in the browser (window.ChiliSets, after js/levels.js) and in Node (module.exports).
 */
(function (root) {
  'use strict';

  var Levels = root.ChiliLevels || (typeof require === 'function' ? require('./levels.js') : null);

  var LEVEL_HELP = 'Use Mild, Medium, Spicy, Extra Spicy or Ghost Pepper, or 1 to 5.';
  var MAX_WRONG = 5;
  var DETAIL_KEYS = ['HINT', 'SOLUTION', 'WHY', 'IMAGE', 'TIME', 'ORDER'];
  var SET_KEYS = ['TITLE', 'SHUFFLE', 'LEVEL'];

  var EXAMPLE_TEXT = [
    '# Lines that start with # are skipped. Blank lines are skipped.',
    'TITLE: Long division',
    '',
    'LEVEL: Mild',
    '122 ÷ 10 | 12 R2',
    '63 ÷ 9 | 7',
    '155 ÷ 14 | 11 R1',
    '',
    'LEVEL: Medium',
    '852 ÷ 8 | 106 R4 | 16 R4 | 106 | 105 R12',
    '  WHY: Left out the 0 in the tens place. | Left out the remainder. | The remainder is bigger than 8.',
    '  HINT: How many 8s are in 85?',
    '623 ÷ 31 | 20 R3',
    '1,151 ÷ 12 | 95 R11',
    '',
    'LEVEL: Spicy',
    '1,625 ÷ 22 | 73 R19',
    '8,866 ÷ 78 | 113 R52',
    '15,623 ÷ 124 | 125 R123',
    '  SOLUTION: 124 × 125 = 15,500. 15,623 − 15,500 = 123.',
    ''
  ].join('\n');

  /* ---------- small helpers ---------- */

  function str(v) { return v == null ? '' : String(v); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function levelName(n) { var l = Levels.level(n); return l ? l.name : 'Level ' + n; }
  function quoteShort(s) { s = str(s); return '"' + (s.length > 24 ? s.slice(0, 22) + '…' : s) + '"'; }

  function newSet() {
    return { title: '', shuffle: true, questions: [] };
  }

  function newQuestion(level, question, answer, line) {
    return {
      level: level,
      question: question,
      answer: answer,
      wrong: [],
      why: [],
      hint: '',
      solution: '',
      image: '',
      time: 0,
      fixed: false,
      line: line
    };
  }

  // Splits a line on |, keeping \| as a literal pipe. Fields are trimmed.
  function splitPipes(s) {
    var out = [], cur = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c === '\\' && s.charAt(i + 1) === '|') { cur += '|'; i++; }
      else if (c === '|') { out.push(cur.trim()); cur = ''; }
      else cur += c;
    }
    out.push(cur.trim());
    return out;
  }

  function unescapePipes(s) {
    return s.replace(/\\\|/g, '|');
  }

  function hasPipe(s) {
    return splitPipes(s).length > 1;
  }

  // Collects messages. place is "Line" or "Row".
  function Reporter(place) {
    this.place = place;
    this.errors = [];
    this.warnings = [];
  }
  Reporter.prototype.add = function (kind, n, line, text) {
    var where = n ? this.place + ' ' + n : '';
    var m = {
      kind: kind,
      line: line || 0,
      where: where,
      text: text,
      message: where ? where + ': ' + text : text.charAt(0).toUpperCase() + text.slice(1)
    };
    (kind === 'error' ? this.errors : this.warnings).push(m);
    return m;
  };
  Reporter.prototype.error = function (n, line, text) { return this.add('error', n, line, text); };
  Reporter.prototype.warn = function (n, line, text) { return this.add('warning', n, line, text); };

  /* ---------- detail fields (shared by both formats) ---------- */

  function checkImage(v) {
    v = str(v).trim();
    if (/^https?:\/\/\S+$/i.test(v)) return v;
    if (/^data:image\//i.test(v)) return v;
    if (v && v.indexOf(':') < 0 && v.indexOf('//') !== 0 && !/[<>"]/.test(v)) return v;
    return null;
  }

  function checkTime(v) {
    v = str(v).trim();
    if (!/^\d+$/.test(v)) return null;
    var n = +v;
    return n >= 5 && n <= 3600 ? n : null;
  }

  // Applies a HINT/SOLUTION/IMAGE/TIME/ORDER value to q. Returns nothing; reports problems.
  function applyDetail(rep, n, line, key, value, q) {
    value = str(value).trim();
    if (key === 'HINT' || key === 'SOLUTION') {
      var field = key.toLowerCase();
      if (!value) { rep.warn(n, line, key + ' is empty, so it is skipped.'); return; }
      if (q[field]) rep.warn(n, line, 'this question already has a ' + key + '. The last one is used.');
      q[field] = value;
      return;
    }
    if (key === 'IMAGE') {
      var img = checkImage(value);
      if (img === null) { rep.error(n, line, 'IMAGE needs a web address (https://…) or a file in the images folder, like images/bar-model.png.'); return; }
      q.image = img;
      return;
    }
    if (key === 'TIME') {
      var t = checkTime(value);
      if (t === null) { rep.error(n, line, 'TIME needs a number of seconds from 5 to 3600, like TIME: 90.'); return; }
      q.time = t;
      return;
    }
    if (key === 'ORDER') {
      if (value.toLowerCase() !== 'fixed') { rep.error(n, line, 'ORDER can only be "fixed".'); return; }
      q.fixed = true;
    }
  }

  function applyWhy(rep, n, line, notes, q) {
    // Trailing empty notes mean nothing.
    while (notes.length && notes[notes.length - 1] === '') notes.pop();
    if (!notes.length) { rep.warn(n, line, 'WHY is empty, so it is skipped.'); return; }
    if (!q.wrong.length) {
      rep.warn(n, line, 'WHY explains wrong options, but this question has none, so WHY is skipped.');
      return;
    }
    if (notes.length > q.wrong.length) {
      var extra = notes.length - q.wrong.length;
      rep.warn(n, line, 'WHY has ' + plural(notes.length, 'note') + ', but the question has ' +
        plural(q.wrong.length, 'wrong option') + '. The extra ' + (extra === 1 ? 'note is' : 'notes are') + ' skipped.');
    }
    var why = [];
    for (var i = 0; i < q.wrong.length; i++) why.push(notes[i] || '');
    q.why = why;
  }

  function checkDuplicates(rep, n, line, q) {
    var a = q.answer.toLowerCase();
    for (var i = 0; i < q.wrong.length; i++) {
      if (q.wrong[i].toLowerCase() === a) {
        rep.warn(n, line, quoteShort(q.answer) + ' is both the answer and a wrong option.');
        return;
      }
    }
  }

  function parseShuffle(rep, n, line, value, set) {
    var v = str(value).trim().toLowerCase();
    if (v === 'yes' || v === 'y' || v === 'true' || v === 'on') set.shuffle = true;
    else if (v === 'no' || v === 'n' || v === 'false' || v === 'off') set.shuffle = false;
    else rep.warn(n, line, 'SHUFFLE can be yes or no. The game uses yes.');
  }

  /* ---------- the text format ---------- */

  function parseText(src) {
    var rep = new Reporter('Line');
    var set = newSet();
    var lines = src.split(/\r\n|\r|\n/);
    var level = 0;          // 0: no LEVEL line yet; -1: the last LEVEL line was wrong
    var levelLine = 0;
    var levelCount = 0;
    var q = null;           // the question that detail lines attach to

    function closeLevel() {
      if (level > 0 && levelCount === 0) rep.warn(levelLine, levelLine, levelName(level) + ' has no questions under it.');
    }

    for (var i = 0; i < lines.length; i++) {
      var ln = i + 1;
      var line = lines[i].trim();
      if (!line || line.charAt(0) === '#') continue;

      var m = /^([A-Za-z]+)\s*:\s*([\s\S]*)$/.exec(line);
      var key = m ? m[1].toUpperCase() : '';
      var known = key && (SET_KEYS.indexOf(key) >= 0 || DETAIL_KEYS.indexOf(key) >= 0);
      // A line like "Time: 3:15 to 4:00 | 45 minutes" is a question: keys typed in lower case
      // only count when the line has no |. Keys in capitals always count, and WHY always has |.
      if (known && m[1] !== key && key !== 'WHY' && hasPipe(line)) known = false;

      if (known) {
        var value = m[2].trim();
        if (key === 'TITLE' || key === 'HINT' || key === 'SOLUTION') value = unescapePipes(value);
        if (key === 'TITLE') { if (value) set.title = value; continue; }
        if (key === 'SHUFFLE') { parseShuffle(rep, ln, ln, value, set); continue; }
        if (key === 'LEVEL') {
          closeLevel();
          q = null;
          levelCount = 0;
          levelLine = ln;
          var lv = Levels.levelFromText(value);
          if (!value) { rep.error(ln, ln, 'LEVEL needs a name. ' + LEVEL_HELP); level = -1; }
          else if (!lv) { rep.error(ln, ln, quoteShort(value) + " isn't a level. " + LEVEL_HELP); level = -1; }
          else level = lv;
          continue;
        }
        // Detail lines
        if (!q) { rep.error(ln, ln, key + ' needs a question above it.'); continue; }
        if (key === 'WHY') applyWhy(rep, ln, ln, splitPipes(value), q);
        else applyDetail(rep, ln, ln, key, value, q);
        continue;
      }

      // A question line. \# at the start keeps a leading # (a line starting with # is a comment).
      var fields = splitPipes(line.indexOf('\\#') === 0 ? line.slice(1) : line);
      // Trailing empty fields (a stray | at the end) are ignored, but the answer spot stays.
      while (fields.length > 2 && fields[fields.length - 1] === '') fields.pop();
      // Details under a question with a mistake go to a stand-in, so they don't add more errors.
      var standIn = newQuestion(0, '', '', ln);
      if (level === 0) {
        rep.error(ln, ln, 'this question needs a LEVEL line above it, like LEVEL: Mild.');
        q = standIn;
        continue;
      }
      if (level < 0) { q = standIn; continue; }
      if (fields.length === 1) {
        rep.error(ln, ln, 'this question needs a | and then its answer.');
        q = standIn;
        continue;
      }
      var bad = false;
      if (!fields[0]) { rep.error(ln, ln, 'this line needs a question before the |.'); bad = true; }
      else if (!fields[1]) { rep.error(ln, ln, 'this question needs an answer after the |.'); bad = true; }
      var wrong = fields.slice(2);
      if (!bad) {
        for (var w = 0; w < wrong.length; w++) {
          if (!wrong[w]) { rep.error(ln, ln, 'wrong option ' + (w + 1) + ' is empty. Take out the extra |.'); bad = true; break; }
        }
      }
      if (!bad && wrong.length > MAX_WRONG) {
        rep.error(ln, ln, 'this question has ' + (wrong.length + 1) + ' options. Use 6 or fewer.');
        bad = true;
      }
      if (bad) { q = standIn; continue; }
      q = newQuestion(level, fields[0], fields[1], ln);
      q.wrong = wrong;
      checkDuplicates(rep, ln, ln, q);
      set.questions.push(q);
      levelCount++;
    }
    closeLevel();
    return finish(set, rep);
  }

  /* ---------- spreadsheets: pasted cells (tsv) and .csv files ---------- */

  // Reads delimited text into rows of cells. Handles quotes, doubled quotes, line breaks
  // inside quotes and CRLF. Each row remembers the line it starts on.
  function readDelimited(src, delim) {
    var rows = [];
    var row = [], cell = '', quoted = false, atStart = true;
    var line = 1, rowLine = 1;
    for (var i = 0; i < src.length; i++) {
      var c = src.charAt(i);
      if (quoted) {
        if (c === '"') {
          if (src.charAt(i + 1) === '"') { cell += '"'; i++; }
          else quoted = false;
        } else if (c === '\r') {
          // A CRLF inside quotes becomes one line break (the \n adds it on the next pass).
          if (src.charAt(i + 1) !== '\n') { cell += '\n'; line++; }
        } else {
          if (c === '\n') line++;
          cell += c;
        }
        continue;
      }
      if (c === '"' && atStart) { quoted = true; atStart = false; continue; }
      if (c === delim) { row.push(cell); cell = ''; atStart = true; continue; }
      if (c === '\r' || c === '\n') {
        if (c === '\r' && src.charAt(i + 1) === '\n') i++;
        row.push(cell);
        rows.push({ cells: row, line: rowLine });
        row = []; cell = ''; atStart = true;
        line++;
        rowLine = line;
        continue;
      }
      cell += c;
      atStart = false;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push({ cells: row, line: rowLine }); }
    if (quoted) rows.openQuote = rows.length;
    return rows;
  }

  var HEADER_NAMES = {
    level: 'level', heat: 'level', heatlevel: 'level',
    question: 'question', problem: 'question',
    answer: 'answer', correct: 'answer', correctanswer: 'answer',
    hint: 'hint', solution: 'solution', image: 'image', picture: 'image', time: 'time', seconds: 'time', order: 'order',
    wrong: 'wrong1', why: 'why1'
  };
  for (var k = 1; k <= MAX_WRONG; k++) {
    HEADER_NAMES['wrong' + k] = 'wrong' + k;
    HEADER_NAMES['wrongoption' + k] = 'wrong' + k;
    HEADER_NAMES['why' + k] = 'why' + k;
  }

  function headerKey(cell) {
    var s = str(cell).toLowerCase().replace(/[\s_\-#.]+/g, '');
    return HEADER_NAMES[s] || '';
  }

  function isBlankRow(cells) {
    for (var i = 0; i < cells.length; i++) if (str(cells[i]).trim()) return false;
    return true;
  }

  function parseSheet(src, kind) {
    var rep = new Reporter('Row');
    var set = newSet();
    var rows = readDelimited(src, kind === 'csv' ? ',' : '\t');
    var cols = null;        // field -> column index
    var headerSeen = false;
    var defaultCols = { level: 0, question: 1, answer: 2, wrong1: 3, wrong2: 4, wrong3: 5, wrong4: 6, wrong5: 7 };
    if (rows.openQuote) {
      var oq = rows[rows.openQuote - 1];
      rep.error(rows.openQuote, oq.line, 'a quote mark (") in this row is never closed, so everything after it reads as one cell.');
    }

    for (var r = 0; r < rows.length; r++) {
      var n = r + 1;
      var line = rows[r].line;
      var cells = rows[r].cells.map(function (c) { return str(c).trim(); });
      if (isBlankRow(cells)) continue;

      // TITLE: and SHUFFLE: rows
      var set1 = /^(TITLE|SHUFFLE)\s*:\s*([\s\S]*)$/i.exec(cells[0]);
      if (set1) {
        var val = set1[2].trim();
        if (!val) for (var c = 1; c < cells.length; c++) if (cells[c]) { val = cells[c]; break; }
        if (set1[1].toUpperCase() === 'TITLE') { if (val) set.title = val; }
        else parseShuffle(rep, n, line, val, set);
        continue;
      }

      if (!headerSeen) {
        headerSeen = true;
        var found = {}, hits = 0;
        for (var h = 0; h < cells.length; h++) {
          var key = headerKey(cells[h]);
          if (key && found[key] === undefined) {
            found[key] = h;
            if (key === 'level' || key === 'question' || key === 'answer') hits++;
          }
        }
        if (hits >= 2) {
          var missing = ['level', 'question', 'answer'].filter(function (f) { return found[f] === undefined; });
          if (missing.length) {
            missing.forEach(function (f) {
              rep.error(n, line, 'the header row needs a column called ' + f.charAt(0).toUpperCase() + f.slice(1) + '.');
            });
            return finish(set, rep);
          }
          cols = found;
          continue;
        }
        cols = defaultCols;
      }

      var get = function (field) { var i = cols[field]; return i === undefined ? '' : (cells[i] || ''); };
      var question = get('question');
      if (!question) continue;

      var bad = false;
      var levelText = get('level');
      var level = Levels.levelFromText(levelText);
      if (!levelText) { rep.error(n, line, 'this row needs a level. ' + LEVEL_HELP); bad = true; }
      else if (!level) { rep.error(n, line, quoteShort(levelText) + " isn't a level. " + LEVEL_HELP); bad = true; }
      var answer = get('answer');
      if (!answer) { rep.error(n, line, 'this question needs an answer in the Answer column.'); bad = true; }

      var q = newQuestion(level, question, answer, line);
      var whyNotes = [];
      for (var w = 1; w <= MAX_WRONG; w++) {
        var wrong = get('wrong' + w), why = get('why' + w);
        if (wrong) { q.wrong.push(wrong); whyNotes.push(why); }
        else if (why) rep.warn(n, line, 'Why ' + w + ' has no Wrong ' + w + ' beside it, so it is skipped.');
      }
      if (cols === defaultCols) {
        var extra = 0;
        for (var x = 8; x < cells.length; x++) if (cells[x]) extra++;
        if (extra) {
          var total = 1 + q.wrong.length + extra;
          rep.error(n, line, total > 6 ? 'this question has ' + total + ' options. Use 6 or fewer.'
            : 'this row has a cell after Wrong 5. Move it into an empty Wrong cell, or take it out.');
          bad = true;
        }
      }
      ['HINT', 'SOLUTION', 'IMAGE', 'TIME', 'ORDER'].forEach(function (key) {
        var v = get(key.toLowerCase());
        if (v) applyDetail(rep, n, line, key, v, q);
      });
      if (bad) continue;
      for (var y = 0; y < whyNotes.length; y++) if (whyNotes[y]) { q.why = whyNotes; break; }
      checkDuplicates(rep, n, line, q);
      set.questions.push(q);
    }
    return finish(set, rep);
  }

  /* ---------- shared finish ---------- */

  function finish(set, rep) {
    if (!set.questions.length && !rep.errors.length) rep.error(0, 0, 'this set has no questions yet.');
    set.questions.forEach(function (q, i) { q.id = i; });
    return { set: set, errors: rep.errors, warnings: rep.warnings };
  }

  /* ---------- public parsing API ---------- */

  function stripBOM(s) { return s.charCodeAt(0) === 0xFEFF ? s.slice(1) : s; }

  // Tells pasted text apart: tabs mean spreadsheet cells; a "Level,Question,…" header means CSV.
  function detectKind(text) {
    text = stripBOM(str(text));
    if (/\S\t/.test(text)) return 'tsv';
    var lines = text.split(/\r\n|\r|\n/);
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (!l || l.charAt(0) === '#') continue;
      if (/^title\s*:/i.test(l) && l.indexOf(',') < 0) continue;
      var cells = l.toLowerCase().split(',').map(function (c) { return c.replace(/"/g, '').trim(); });
      return (cells.indexOf('level') >= 0 && cells.indexOf('question') >= 0) ? 'csv' : 'text';
    }
    return 'text';
  }

  // parseSet(text, {kind: 'text' | 'tsv' | 'csv'}) -> {set, errors, warnings}
  function parseSet(text, opts) {
    var src = stripBOM(str(text));
    var kind = (opts && opts.kind) || detectKind(src);
    var result = kind === 'csv' || kind === 'tsv' ? parseSheet(src, kind) : parseText(src);
    result.kind = kind;
    return result;
  }

  // Question counts per level: {1: 3, 2: 3, ...}, and the levels that have questions.
  function levelCounts(set) {
    var counts = {}, levels = [];
    (set && set.questions || []).forEach(function (q) { counts[q.level] = (counts[q.level] || 0) + 1; });
    for (var n = 1; n <= 5; n++) if (counts[n]) levels.push(n);
    return { counts: counts, levels: levels };
  }

  /* ---------- writing sets back out ---------- */

  function escField(s) {
    return str(s).replace(/\|/g, '\\|').replace(/\r\n|\r|\n/g, '\\n');
  }

  // The text format. Returns {text, lines}: lines[i] is the question index written on line i+1.
  function toText(set) {
    var out = [], lineOf = [];
    function push(s, qi) { out.push(s); lineOf.push(qi === undefined ? -1 : qi); }
    if (set.title) push('TITLE: ' + escField(set.title));
    if (set.shuffle === false) push('SHUFFLE: no');
    for (var lv = 1; lv <= 5; lv++) {
      var qs = [];
      set.questions.forEach(function (q, i) { if (q.level === lv) qs.push(i); });
      if (!qs.length) continue;
      if (out.length) push('');
      push('LEVEL: ' + levelName(lv));
      qs.forEach(function (i) {
        var q = set.questions[i];
        var qline = [q.question, q.answer].concat(q.wrong || []).map(escField).join(' | ');
        push(/^#/.test(qline.trim()) ? '\\' + qline.trim() : qline, i);
        var why = (q.why || []).slice(0, (q.wrong || []).length);
        while (why.length && !why[why.length - 1]) why.pop();
        if (why.length) push('  WHY: ' + why.map(escField).join(' | '), i);
        if (q.hint) push('  HINT: ' + escField(q.hint), i);
        if (q.solution) push('  SOLUTION: ' + escField(q.solution), i);
        if (q.image) push('  IMAGE: ' + q.image, i);
        if (q.time) push('  TIME: ' + q.time, i);
        if (q.fixed) push('  ORDER: fixed', i);
      });
    }
    return { text: out.join('\n') + '\n', lines: lineOf };
  }

  function csvCell(s) {
    s = str(s);
    return /[",\r\n]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  // A .csv file (with a byte-order mark, so Excel reads ÷ and × correctly).
  function toCSV(set) {
    var qs = set.questions.slice().sort(function (a, b) { return a.level - b.level; });
    var maxWrong = 0, any = { why: false, hint: false, solution: false, image: false, time: false, order: false };
    qs.forEach(function (q) {
      maxWrong = Math.max(maxWrong, (q.wrong || []).length);
      if ((q.why || []).some(Boolean)) any.why = true;
      if (q.hint) any.hint = true;
      if (q.solution) any.solution = true;
      if (q.image) any.image = true;
      if (q.time) any.time = true;
      if (q.fixed) any.order = true;
    });
    var head = ['Level', 'Question', 'Answer'];
    var i;
    for (i = 1; i <= maxWrong; i++) head.push('Wrong ' + i);
    if (any.why) for (i = 1; i <= maxWrong; i++) head.push('Why ' + i);
    if (any.hint) head.push('Hint');
    if (any.solution) head.push('Solution');
    if (any.image) head.push('Image');
    if (any.time) head.push('Time');
    if (any.order) head.push('Order');
    var rows = [];
    if (set.title) rows.push(['TITLE: ' + set.title]);
    if (set.shuffle === false) rows.push(['SHUFFLE: no']);
    rows.push(head);
    qs.forEach(function (q) {
      var r = [levelName(q.level), q.question, q.answer];
      for (var w = 0; w < maxWrong; w++) r.push((q.wrong || [])[w] || '');
      if (any.why) for (w = 0; w < maxWrong; w++) r.push((q.why || [])[w] || '');
      if (any.hint) r.push(q.hint || '');
      if (any.solution) r.push(q.solution || '');
      if (any.image) r.push(q.image || '');
      if (any.time) r.push(q.time ? String(q.time) : '');
      if (any.order) r.push(q.fixed ? 'fixed' : '');
      rows.push(r);
    });
    return '﻿' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }

  /* ---------- math formatting ---------- */

  function escapeHTML(s) {
    return str(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /*
   * Set text -> safe HTML. The text is escaped first; only these spans are added:
   * {3/4} stacked fraction, 2{1/2} mixed number, 10^3 and x^{12} exponents,
   * a lone * between numbers -> ×, \n (typed) or a real line break -> <br>.
   */
  function formatMath(text) {
    var s = escapeHTML(text);
    s = s.replace(/\\n|\r\n|\r|\n/g, '<br>');
    s = s.replace(/\^\{([^{}]*)\}/g, '<sup>$1</sup>');
    s = s.replace(/\^([−-]?\d+(?:\.\d+)?)/g, '<sup>$1</sup>');
    s = s.replace(/\{\s*([^{}\/<>]+?)\s*\/\s*([^{}\/<>]+?)\s*\}/g,
      '<span class="frac"><span class="frac-n">$1</span><span class="frac-d">$2</span></span>');
    var prev;
    do { prev = s; s = s.replace(/(\d)(\s?)\*(\s?)(?=\d)/g, '$1$2×$3'); } while (s !== prev);
    return s;
  }

  // The same text with the math markers taken out, for plain places like a file name.
  function plainMath(text) {
    return str(text).replace(/\\n/g, ' ').replace(/\^\{([^{}]*)\}/g, '^$1')
      .replace(/\{\s*([^{}\/]+?)\s*\/\s*([^{}\/]+?)\s*\}/g, ' $1/$2').replace(/(\d)(\s?)\*(\s?)(?=\d)/g, '$1$2×$3')
      .replace(/\s+/g, ' ').trim();
  }

  /* ---------- recent sets (shared by both chili games) ---------- */

  var STORE_KEY = 'chiliGames.sets.v1';
  var MAX_RECENT = 10;

  function storeRead() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(STORE_KEY);
      var d = raw ? JSON.parse(raw) : null;
      if (!d || !Array.isArray(d.recent)) d = { recent: [] };
      d.recent = d.recent.filter(function (e) { return e && typeof e.text === 'string'; });
      return d;
    } catch (e) {
      return { recent: [] };
    }
  }

  function storeWrite(d) {
    try { root.localStorage.setItem(STORE_KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }

  function recentSets() {
    return storeRead().recent;
  }

  // Keeps a set at the top of the recent list. Same text, or the same title, replaces the older copy.
  function rememberSet(text, kind, title) {
    var d = storeRead();
    title = str(title).trim();
    var entry = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: title, text: str(text), kind: kind || 'text', when: Date.now() };
    d.recent = d.recent.filter(function (e) { return e.text !== entry.text && !(title && e.title === title); });
    d.recent.unshift(entry);
    if (d.recent.length > MAX_RECENT) d.recent.length = MAX_RECENT;
    storeWrite(d);
    return entry;
  }

  function forgetSet(id) {
    var d = storeRead();
    d.recent = d.recent.filter(function (e) { return e.id !== id; });
    storeWrite(d);
  }

  function lastSet() {
    return storeRead().recent[0] || null;
  }

  var api = {
    EXAMPLE_TEXT: EXAMPLE_TEXT,
    STORE_KEY: STORE_KEY,
    parseSet: parseSet,
    detectKind: detectKind,
    levelCounts: levelCounts,
    splitPipes: splitPipes,
    readDelimited: readDelimited,
    toText: toText,
    toCSV: toCSV,
    escapeHTML: escapeHTML,
    formatMath: formatMath,
    plainMath: plainMath,
    exampleSet: function () { return parseSet(EXAMPLE_TEXT, { kind: 'text' }); },
    recentSets: recentSets,
    rememberSet: rememberSet,
    forgetSet: forgetSet,
    lastSet: lastSet
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ChiliSets = api;
})(this);
