/*
 * Heat levels and the chili drawing for the chili games.
 * This file is shared with aaronrausch/climb-the-ladder and must stay identical in both repos.
 * Works in the browser (window.ChiliLevels) and in Node (module.exports).
 */
(function (root) {
  'use strict';

  var COLORS = {
    paper: '#FDF2D0',
    card: '#FFFFFF',
    ink: '#000000',
    chili: '#CF2A1E',
    cap: '#50AC5F',
    shine: '#FFFFFF'
  };

  // Level 1 to 5. A level means "harder within one topic", not a grade level.
  var LEVELS = [
    { n: 1, key: 'mild', name: 'Mild', color: '#F7CD52', text: '#000000', points: 1 },
    { n: 2, key: 'medium', name: 'Medium', color: '#F59B3C', text: '#000000', points: 2 },
    { n: 3, key: 'spicy', name: 'Spicy', color: '#E85A3A', text: '#000000', points: 3 },
    { n: 4, key: 'extra', name: 'Extra Spicy', color: '#C22B45', text: '#FFFFFF', points: 4 },
    { n: 5, key: 'ghost', name: 'Ghost Pepper', color: '#45182E', text: '#FDF2D0', points: 5 }
  ];

  function level(n) {
    return LEVELS[n - 1] || null;
  }

  // "Mild", "extra spicy", "Ghost pepper", "3" -> 1..5. Anything else -> 0.
  function levelFromText(value) {
    var s = String(value == null ? '' : value).trim().toLowerCase().replace(/\s+/g, ' ');
    if (/^[1-5]$/.test(s)) return +s;
    if (/^level [1-5]$/.test(s)) return +s.slice(-1);
    for (var i = 0; i < LEVELS.length; i++) {
      if (LEVELS[i].name.toLowerCase() === s) return LEVELS[i].n;
    }
    if (s === 'extra-spicy' || s === 'extraspicy') return 4;
    if (s === 'ghost-pepper' || s === 'ghostpepper' || s === 'ghost') return 5;
    return 0;
  }

  /* ---------- Chili drawing ----------
   * One chili sits in a 100 x 100 box: the pod curls down to a tip on the left,
   * the green cap and stem sit at the top right, two short white strokes shine on the pod.
   */
  var POD = 'M3 61C9 75 20 81 30 78C43 74 49 55 59 37C68 27 92 27 98 45C100 70 72 98 41 98C22 98 6 84 3 61Z';
  var CAP = 'M56 39C57 27 69 20 80 22C90 20 99 28 99 42C94 37 88 38 84 43C80 37 73 36 69 41C65 36 60 36 56 39Z';
  var STEM = 'M80 25C83 17 88 11 86 5C85 1.5 81.5 1 79 3.5';
  var SHINE_1 = 'M64 42C62 49 60 54 57 60';
  var SHINE_2 = 'M51 68L48 73';

  var STEP = 55; // how far each extra chili sits to the right (out of 100)

  function chiliParts(x, outline) {
    var t = x ? ' transform="translate(' + x + ' 0)"' : '';
    var o = '';
    if (outline) {
      // A thin cream outline so chilis stand out on the darkest headers.
      o = '<g fill="none" stroke="' + outline + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">' +
        '<path d="' + POD + '"/><path d="' + CAP + '"/><path d="' + STEM + '" stroke-width="10"/></g>';
    }
    return '<g' + t + '>' + o +
      '<path d="' + STEM + '" fill="none" stroke="' + COLORS.cap + '" stroke-width="5.5" stroke-linecap="round"/>' +
      '<path d="' + POD + '" fill="' + COLORS.chili + '"/>' +
      '<path d="' + CAP + '" fill="' + COLORS.cap + '"/>' +
      '<g fill="none" stroke="' + COLORS.shine + '" stroke-width="4.2" stroke-linecap="round">' +
      '<path d="' + SHINE_1 + '"/><path d="' + SHINE_2 + '"/></g>' +
      '</g>';
  }

  // The width (out of a height of 100) of a row of `count` chilis.
  function chiliRowWidth(count) {
    count = Math.max(1, count | 0);
    return 100 + (count - 1) * STEP;
  }

  /*
   * SVG markup for a row of chilis, overlapping a little, the right one in front.
   * opts.outline: true (cream) or a color, for dark headers. opts.cls: class on the <svg>.
   * opts.title: an accessible name; without it the chilis are hidden from screen readers.
   */
  function chiliSVG(count, opts) {
    opts = opts || {};
    count = Math.max(1, Math.min(5, count | 0));
    var outline = opts.outline === true ? COLORS.paper : (opts.outline || '');
    var w = chiliRowWidth(count);
    var pad = outline ? 4 : 0;
    var parts = '';
    for (var i = 0; i < count; i++) parts += chiliParts(i * STEP, outline);
    var a11y = opts.title ? ' role="img" aria-label="' + String(opts.title).replace(/[&<>"]/g, '') + '"' : ' aria-hidden="true"';
    return '<svg class="' + (opts.cls || 'chilis') + '" viewBox="' + (-pad) + ' ' + (-pad) + ' ' + (w + pad * 2) + ' ' + (100 + pad * 2) +
      '" width="' + (w + pad * 2) + '" height="' + (100 + pad * 2) + '" preserveAspectRatio="xMaxYMax meet"' + a11y +
      ' focusable="false">' + parts + '</svg>';
  }

  // Whether a level's chilis need the cream outline (the red and dark levels, where a red chili would be lost).
  function needsOutline(n) {
    return n >= 3;
  }

  var api = {
    COLORS: COLORS,
    LEVELS: LEVELS,
    level: level,
    levelFromText: levelFromText,
    chiliSVG: chiliSVG,
    chiliRowWidth: chiliRowWidth,
    needsOutline: needsOutline
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ChiliLevels = api;
})(this);
