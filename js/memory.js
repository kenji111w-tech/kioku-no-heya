/* ② 記憶の部屋 */
(function () {
  'use strict';
  var $ = NT.$;
  var GAME = 'memory';
  var COLS = 4, ROWS = 4, CELLS = COLS * ROWS;
  var QUESTIONS = 10;
  var ANSWER_MS = 10000;     // 1問の答える時間
  var BLACKOUT_MS = 450;     // 暗転
  var BASE = { normal: 100, hard: 150 };
  var SPEED_BONUS = 50;      // 早さのボーナス（すぐ答えると最大）
  var SPEED_MS = 6000;       // この時間でボーナス 0
  var GOOD = 8, BAD = 4;     // むずかしさ：8問以上で上げる／4問以下が2回で下げる
  var HARD_OPEN = 8;         // ふつうで8問正解すると上級

  /* ---------- 色と模様（色が変わるときは 模様も変える） ---------- */
  var COLORS = ['#E69F00', '#56B4E9', '#009E73', '#CC79A7', '#0072B2', '#F0E442'];
  var COLOR_NAMES = ['オレンジ', 'みずいろ', 'みどり', 'ピンク', 'あお', 'きいろ'];
  var PATS = ['none', 'stripe', 'dot', 'check'];

  /* ---------- 家具・小物（図形だけで描く。viewBox 0 0 100 100） ---------- */
  var K = '#2b2b2b';
  var ITEMS = {
    clock: { name: 'とけい', body: '<circle cx="50" cy="50" r="38"/>',
      extra: '<circle cx="50" cy="50" r="27" fill="#fffdf6" stroke="' + K + '" stroke-width="3"/><path d="M50 50V31M50 50l13 8" stroke="' + K + '" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill="' + K + '"/><path d="M50 26v4M74 50h-4M50 74v-4M26 50h4" stroke="' + K + '" stroke-width="3"/>' },
    vase: { name: 'かびん', body: '<path d="M38 50c-10 10-12 26-6 38h36c6-12 4-28-6-38V40H38z"/>',
      extra: '<path d="M50 40V18M44 40l-10-16M56 40l10-16" stroke="#2e7d4f" stroke-width="4" stroke-linecap="round" fill="none"/><g fill="#fff" stroke="' + K + '" stroke-width="2.5"><circle cx="50" cy="14" r="8"/><circle cx="32" cy="22" r="7"/><circle cx="68" cy="22" r="7"/></g><g fill="#F0C419"><circle cx="50" cy="14" r="3"/><circle cx="32" cy="22" r="2.6"/><circle cx="68" cy="22" r="2.6"/></g>' },
    books: { name: 'ほん', body: '<rect x="14" y="30" width="20" height="60" rx="3"/><rect x="38" y="20" width="18" height="70" rx="3"/><path d="M60 38l16-6 14 54-16 6z"/>',
      extra: '<path d="M14 42h20M14 78h20M38 32h18M38 78h18" stroke="' + K + '" stroke-width="3"/>' },
    cat: { name: 'ねこ', body: '<path d="M22 90c-4-22 4-40 18-46l-6-24 14 12h10l14-12-6 24c14 6 22 24 18 46z"/>',
      extra: '<circle cx="42" cy="44" r="4.5" fill="' + K + '"/><circle cx="62" cy="44" r="4.5" fill="' + K + '"/><path d="M48 54l4 3 4-3" stroke="' + K + '" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M88 84c10-6 8-20 0-24" stroke="' + K + '" stroke-width="5" fill="none" stroke-linecap="round"/>' },
    lamp: { name: 'ランプ', body: '<path d="M30 46l10-32h24l10 32z"/>',
      extra: '<path d="M52 46v36" stroke="' + K + '" stroke-width="6"/><rect x="34" y="82" width="36" height="9" rx="4" fill="' + K + '"/><path d="M38 52l-6 8M66 52l6 8M52 54v8" stroke="#F0C419" stroke-width="4" stroke-linecap="round"/>' },
    cup: { name: 'カップ', body: '<path d="M20 42h50l-6 42c-1 4-4 6-8 6H34c-4 0-7-2-8-6z"/>',
      extra: '<path d="M70 50c14 0 14 22-2 22" fill="none" stroke="' + K + '" stroke-width="6"/><path d="M36 14c-6 6 6 10 0 18M52 12c-6 6 6 10 0 18" fill="none" stroke="#9aa3b5" stroke-width="4" stroke-linecap="round"/>' },
    plant: { name: 'うえき', body: '<path d="M28 60h44l-6 30H34z"/>',
      extra: '<g fill="#3a9a5b" stroke="' + K + '" stroke-width="3"><path d="M50 60C34 52 22 36 28 18c14 6 22 22 22 42z"/><path d="M50 60c16-8 26-24 22-42-14 6-22 22-22 42z"/><path d="M50 60c-4-16 0-32 0-48 6 14 6 32 0 48z"/></g>' },
    chair: { name: 'いす', body: '<rect x="28" y="10" width="44" height="44" rx="8"/><rect x="22" y="54" width="56" height="12" rx="4"/>',
      extra: '<path d="M30 66v26M70 66v26" stroke="' + K + '" stroke-width="7" stroke-linecap="round"/>' },
    frame: { name: 'え', body: '<rect x="12" y="16" width="76" height="68" rx="4"/>',
      extra: '<rect x="22" y="26" width="56" height="48" fill="#fffdf6" stroke="' + K + '" stroke-width="3"/><path d="M24 72l16-22 10 12 8-8 18 18z" fill="#6a7fa8"/><circle cx="64" cy="38" r="6" fill="#F0C419"/>' },
    bear: { name: 'くま', body: '<circle cx="30" cy="22" r="10"/><circle cx="70" cy="22" r="10"/><circle cx="50" cy="38" r="24"/><ellipse cx="50" cy="76" rx="26" ry="18"/>',
      extra: '<ellipse cx="50" cy="46" rx="10" ry="7" fill="#fffdf6" stroke="' + K + '" stroke-width="2.5"/><circle cx="50" cy="43" r="3" fill="' + K + '"/><circle cx="41" cy="33" r="3.5" fill="' + K + '"/><circle cx="59" cy="33" r="3.5" fill="' + K + '"/>' }
  };
  var TYPES = Object.keys(ITEMS);

  function itemSVG(it) {
    var d = ITEMS[it.type];
    var col = COLORS[it.color];
    var pat = PATS[it.pat];
    return '<svg class="item" viewBox="0 0 100 100" aria-hidden="true">' +
      '<g fill="' + col + '" stroke="' + K + '" stroke-width="4" stroke-linejoin="round">' + d.body + '</g>' +
      (pat !== 'none' ? '<g fill="url(#pat-' + pat + ')" stroke="none">' + d.body + '</g>' : '') +
      d.extra + '</svg>';
  }
  function itemLabel(it) { return COLOR_NAMES[it.color] + 'の ' + ITEMS[it.type].name; }

  /* ---------- 生成（rng を渡すと同じ部屋になる） ---------- */
  function shuffle(rng, a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function sig(it) { return it ? it.type + ':' + it.color + ':' + it.pat : '-'; }
  function newItem(rng, room) {
    var used = {};
    room.forEach(function (it) { if (it) used[it.type + ':' + it.color] = 1; });
    for (var k = 0; k < 200; k++) {
      var it = { type: TYPES[Math.floor(rng() * TYPES.length)], color: Math.floor(rng() * COLORS.length), pat: Math.floor(rng() * PATS.length) };
      if (!used[it.type + ':' + it.color]) return it;
    }
    return { type: TYPES[0], color: 0, pat: 0 };
  }
  /* 物 n 個の部屋（長さ16の配列、空きは null） */
  function genRoom(rng, n) {
    var room = range(CELLS).map(function () { return null; });
    // 同じ種類は2つまで（見分けやすく）
    var cells = shuffle(rng, range(CELLS)).slice(0, n);
    var typeCount = {};
    cells.forEach(function (c) {
      var it;
      for (var k = 0; k < 50; k++) { it = newItem(rng, room); if ((typeCount[it.type] || 0) < 2) break; }
      typeCount[it.type] = (typeCount[it.type] || 0) + 1;
      room[c] = it;
    });
    return room;
  }
  /* k か所 変える。changes: [{kind, cells:[答えになるマス], at:主なマス}] */
  function genChange(rng, room, k) {
    var after = room.map(function (it) { return it ? { type: it.type, color: it.color, pat: it.pat } : null; });
    var used = {}, changes = [];
    for (var n = 0; n < k; n++) {
      var filled = range(CELLS).filter(function (c) { return after[c] && !used[c]; });
      var empty = range(CELLS).filter(function (c) { return !after[c] && !room[c] && !used[c]; });
      var kinds = [];
      if (filled.length) kinds.push('gone', 'color');
      if (empty.length) kinds.push('added');
      if (filled.length && empty.length) kinds.push('moved');
      var kind = kinds[Math.floor(rng() * kinds.length)];
      var c, d;
      if (kind === 'gone') {
        c = filled[Math.floor(rng() * filled.length)];
        after[c] = null; used[c] = 1;
        changes.push({ kind: kind, cells: [c], at: c });
      } else if (kind === 'color') {
        c = filled[Math.floor(rng() * filled.length)];
        var it = after[c];
        var taken = {};
        after.concat(room).forEach(function (o) { if (o && o.type === it.type) taken[o.color] = 1; });
        var free = range(COLORS.length).filter(function (x) { return !taken[x]; });
        var nc = free.length ? free[Math.floor(rng() * free.length)] : (it.color + 1 + Math.floor(rng() * (COLORS.length - 1))) % COLORS.length;
        var np = (it.pat + 1 + Math.floor(rng() * (PATS.length - 1))) % PATS.length;
        after[c] = { type: it.type, color: nc, pat: np }; used[c] = 1;
        changes.push({ kind: kind, cells: [c], at: c });
      } else if (kind === 'added') {
        c = empty[Math.floor(rng() * empty.length)];
        after[c] = newItem(rng, after.concat(room)); used[c] = 1;
        changes.push({ kind: kind, cells: [c], at: c });
      } else {
        c = filled[Math.floor(rng() * filled.length)];
        d = empty[Math.floor(rng() * empty.length)];
        after[d] = after[c]; after[c] = null; used[c] = 1; used[d] = 1;
        changes.push({ kind: kind, cells: [d, c], at: d, from: c });
      }
    }
    return { after: after, changes: changes };
  }
  var KIND_LABEL = { gone: 'きえた', added: 'ふえた', moved: 'うごいた', color: 'いろが かわった' };

  /* ---------- むずかしさ ---------- */
  function stageParams(L, i) {
    var start = (L - 1) * 0.12;
    var r = Math.min(1, start + (1 - start) * i / (QUESTIONS - 1));
    return { items: Math.round(4 + 8 * r), show: Math.round(3000 - 1500 * r) };
  }

  /* ---------- 部屋を描く ---------- */
  function boardHTML(room, opts) {
    opts = opts || {};
    var h = '';
    for (var c = 0; c < CELLS; c++) {
      var it = room[c];
      h += '<button class="cell" data-cell="' + c + '" aria-label="' + (Math.floor(c / COLS) + 1) + 'だんめ ' + (c % COLS + 1) + 'ばんめ' + (it ? '：' + itemLabel(it) : '：なにもない') + '"' + (opts.disabled ? ' tabindex="-1"' : '') + '>' +
        (it ? itemSVG(it) : '') + '</button>';
    }
    return h;
  }
  var DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<pattern id="pat-stripe" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="12" fill="rgba(255,255,255,.75)"/></pattern>' +
    '<pattern id="pat-dot" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.8" fill="rgba(255,255,255,.85)"/></pattern>' +
    '<pattern id="pat-check" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="rgba(0,0,0,.28)"/><rect x="8" y="8" width="8" height="8" fill="rgba(0,0,0,.28)"/></pattern>' +
    '</defs></svg>';
  document.body.insertAdjacentHTML('afterbegin', DEFS);

  /* ---------- 状態 ---------- */
  var S = null;
  var G = NT.shell({
    id: GAME, no: '②', title: '記憶の部屋', unit: '点',
    catch: 'へやを おぼえて、かわった ところを タップ！',
    kyuTut: 'よーく おぼえてね。かわった ところを タップだよ',
    kyuResult: 'おつかれさま！ きおく力、いい ちょうし',
    hero: '<div class="board hero-board" aria-hidden="true">' + boardHTML(genRoom(NT.rng(7), 7), { disabled: true }) + '</div>',
    modes: [
      { id: 'normal', label: 'ふつう', sub: '変化は 1か所・全10問' },
      { id: 'hard', label: '上級', sub: '変化が 2か所', lockText: 'ふつうで ' + HARD_OPEN + '問 正解すると ひらく' }
    ],
    onStart: start,
    tutorial: tutorial
  });

  function start() {
    var mode = G.mode;
    var L = G.isChallenge ? 3 : G.level(mode);
    var rng = G.isChallenge ? NT.rng(NT.challengeSeed(GAME)) : NT.rng((Math.random() * 4294967296) >>> 0);
    S = { mode: mode, level: L, rng: rng, i: 0, score: 0, correct: 0, times: [], maxItems: 0, phase: 'count', alive: true, timers: [] };
    $('#score').textContent = '0';
    $('#qnum').textContent = '1';
    $('#board').innerHTML = '';
    $('#msg').innerHTML = '';
    G.show('scr-play');
    var my = S;
    G.countdown($('#countdown'), function () { return S === my; }, function () {
      NT.sound.bgmStart();
      nextQuestion();
    });
  }
  function later(ms, fn) { var my = S; S.timers.push(setTimeout(function () { if (S === my) fn(); }, ms)); }

  function nextQuestion() {
    var p = stageParams(S.level, S.i);
    var k = S.mode === 'hard' ? 2 : 1;
    var n = Math.max(p.items, k + 3);
    S.room = genRoom(S.rng, n);
    S.ch = genChange(S.rng, S.room, k);
    S.found = [];
    S.maxItems = Math.max(S.maxItems, n);
    S.phase = 'look';
    $('#qnum').textContent = S.i + 1;
    var board = $('#board');
    board.className = 'board look';
    board.innerHTML = boardHTML(S.room, { disabled: true });
    $('#phase').innerHTML = '<span class="ph look">おぼえて！</span><span class="ph-sub">物 ' + n + 'こ</span>';
    $('#msg').textContent = '';
    timebar(p.show, 'look');
    later(p.show, function () {
      S.phase = 'dark';
      board.classList.add('dark');
      NT.sound.play('dark');
      $('#phase').innerHTML = '<span class="ph">…</span>';
      later(BLACKOUT_MS, function () {
        board.innerHTML = boardHTML(S.ch.after);
        board.className = 'board ask';
        S.phase = 'ask';
        S.askAt = performance.now();
        $('#phase').innerHTML = '<span class="ph ask">どこが かわった？</span>' + (k > 1 ? '<span class="ph-sub">2か所 さがそう</span>' : '');
        timebar(ANSWER_MS, 'ask');
        var qi = S.i; later(ANSWER_MS, function () { if (S.phase === 'ask' && S.i === qi) judge(false, null, true); }); // 前の問題の「時間ぎれ」が 次の問題で 発火しないように
      });
    });
  }
  var tbRaf = 0;
  function timebar(ms, cls) {
    cancelAnimationFrame(tbRaf);
    var fill = $('#qtime'), bar = $('#qbar'), t0 = performance.now(), my = S;
    bar.className = 'timebar ' + cls;
    (function f() {
      if (S !== my) return;
      var r = Math.max(0, 1 - (performance.now() - t0) / ms);
      fill.style.transform = 'scaleX(' + r.toFixed(3) + ')';
      bar.classList.toggle('low', cls === 'ask' && r < 0.3);
      if (r > 0) tbRaf = requestAnimationFrame(f);
    })();
  }

  function changeOf(cell) {
    for (var i = 0; i < S.ch.changes.length; i++) {
      var c = S.ch.changes[i];
      if (S.found.indexOf(i) < 0 && c.cells.indexOf(cell) >= 0) return i;
    }
    return -1;
  }
  function tap(cell) {
    if (!S || S.phase !== 'ask') return;
    var idx = changeOf(cell);
    if (idx < 0) {
      // 見つけ済みのマスをもう一度押したときは何もしない
      for (var j = 0; j < S.found.length; j++) if (S.ch.changes[S.found[j]].cells.indexOf(cell) >= 0) return;
      var b = $('#board [data-cell="' + cell + '"]');
      if (b) b.classList.add('miss');
      judge(false, cell);
      return;
    }
    S.found.push(idx);
    mark(idx, 'ok');
    if (S.found.length < S.ch.changes.length) { NT.sound.play('pon', 1); return; }
    judge(true, cell);
  }
  function mark(idx, cls) {
    var c = S.ch.changes[idx];
    c.cells.forEach(function (cell, k) {
      var b = $('#board [data-cell="' + cell + '"]');
      if (!b) return;
      b.classList.add('glow', cls);
      if (c.kind === 'moved' && k === 1) {
        b.classList.add('ghost');
        b.innerHTML = '<span class="ghost-item">' + itemSVG(S.room[cell]) + '</span>';
      }
      if (k === 0) b.insertAdjacentHTML('beforeend', '<span class="tag">' + KIND_LABEL[c.kind] + '</span>');
    });
  }
  function judge(ok, cell, timeout) {
    S.phase = 'show';
    cancelAnimationFrame(tbRaf);
    var t = performance.now() - S.askAt;
    S.times.push(t);
    var play = $('#scr-play');
    if (ok) {
      var bonus = Math.round(SPEED_BONUS * Math.max(0, 1 - t / SPEED_MS));
      var pts = BASE[S.mode] + bonus;
      S.score += pts; S.correct++;
      $('#score').textContent = S.score;
      $('#msg').innerHTML = '<b class="ok">○ せいかい</b> +' + BASE[S.mode] + (bonus ? '<small>（はやい +' + bonus + '）</small>' : '');
      float('+' + pts, 'plus');
      NT.sound.play('combo');
    } else {
      S.ch.changes.forEach(function (c, i) { if (S.found.indexOf(i) < 0) mark(i, 'ans'); });
      $('#msg').innerHTML = '<b class="ng">' + (timeout ? '時間ぎれ' : '× ざんねん') + '</b> ひかっている ところが 変化です';
      play.classList.remove('shake'); void play.offsetWidth; play.classList.add('shake');
      NT.sound.play('miss');
    }
    later(ok ? 1000 : 1900, function () {
      S.i++;
      if (S.i >= QUESTIONS) finish(); else nextQuestion();
    });
  }
  function float(text, cls) {
    var f = document.createElement('div');
    f.className = 'float ' + cls; f.textContent = text;
    $('#board-wrap').appendChild(f);
    setTimeout(function () { f.remove(); }, 900);
  }
  $('#board').addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.cell');
    if (!b) return;
    e.preventDefault();
    tap(+b.getAttribute('data-cell'));
  });
  $('#board').addEventListener('click', function (e) {
    if (e.detail !== 0) return; // キーボード
    var b = e.target.closest('.cell');
    if (b) tap(+b.getAttribute('data-cell'));
  });

  function stop() {
    if (!S) return;
    S.timers.forEach(clearTimeout);
    cancelAnimationFrame(tbRaf);
    S = null;
    NT.sound.bgmStop();
  }
  $('#quit').addEventListener('click', function () {
    stop();
    $('#countdown').hidden = true;
    G.paintReady(); G.show('scr-ready');
  });
  document.addEventListener('visibilitychange', function () {
    // 画面を離れたら その問題は やり直し（時間でずるくならないように）
    if (document.hidden && S && (S.phase === 'look' || S.phase === 'ask' || S.phase === 'dark')) {
      S.timers.forEach(clearTimeout); S.timers = [];
      S.paused = true;
    } else if (!document.hidden && S && S.paused) {
      S.paused = false; nextQuestion();
    }
  });

  function finish() {
    var my = S;
    stop();
    NT.sound.play('end');
    var avg = my.times.length ? my.times.reduce(function (a, b) { return a + b; }, 0) / my.times.length : 0;
    var acc = my.correct / QUESTIONS;
    var rec = { score: my.score, correct: my.correct, total: QUESTIONS, acc: Math.round(acc * 1000) / 1000, avg: Math.round(avg), items: my.maxItems, lv: my.level };
    var notes = [];
    if (!G.isChallenge) {
      var m = G.adjustLevel(my.mode, my.correct >= GOOD, my.correct <= BAD);
      if (m) notes.push(m);
    }
    if (my.mode === 'normal' && my.correct >= HARD_OPEN) { var o = G.openHard(); if (o) notes.push(o); }
    G.finish({
      mode: my.mode, rec: rec, notes: notes,
      modeTag: G.modeLabel(my.mode) + ' Lv.' + my.level,
      stats: [[my.correct + '<small>/10</small>', '正解', 'res-correct'], [(avg / 1000).toFixed(1) + '<small>秒</small>', '平均 回答時間', 'res-avg'], [my.maxItems + '<small>こ</small>', 'さいごの 物の数']],
      shareLines: ['🎯 ' + NT.bar(acc, 10) + ' ' + my.correct + '/10'],
      cardLines: ['正解 ' + my.correct + '/10', '平均 回答時間 ' + (avg / 1000).toFixed(1) + '秒', 'さいごの 物の数 ' + my.maxItems + 'こ'],
      chDetail: { acc: rec.acc }
    });
  }

  /* ---------- お手本 ---------- */
  function tutorial(G, stage) {
    var room = [null, ITEM('clock', 4, 0), null, null, null, null, ITEM('frame', 3, 0), null, ITEM('cat', 0, 0), null, null, null, null, null, ITEM('plant', 1, 1), null];
    function ITEM(t, c, p) { return { type: t, color: c, pat: p }; }
    stage.innerHTML = '<div class="board tut-board look" id="tut-board">' + boardHTML(room, { disabled: true }) + '</div>';
    var hand = G.tutHand();
    G.tutCap('まず へやを <em>おぼえます</em>（数秒）');
    var board = $('#tut-board');
    G.tutAt(2600, function () { board.classList.add('dark'); NT.sound.play('dark'); G.tutCap('くらくなって…'); });
    G.tutAt(3100, function () {
      var after = room.slice(); after[8] = ITEM('cat', 2, 2);
      board.className = 'board tut-board ask';
      board.innerHTML = boardHTML(after, { disabled: true });
      G.tutCap('1か所 かわります。<em>どこかな？</em>');
    });
    G.tutAt(4200, function () { G.handTo(hand, board.querySelector('[data-cell="8"]')); });
    G.tutAt(5100, function () {
      hand.classList.add('tap');
      var b = board.querySelector('[data-cell="8"]');
      b.classList.add('glow', 'ok'); b.insertAdjacentHTML('beforeend', '<span class="tag">いろが かわった</span>');
      NT.sound.play('combo');
      G.tutCap('ねこの いろが かわった！<br>かわった物を <em>タップ</em>');
    });
    G.tutAt(5400, function () { hand.classList.remove('tap'); });
    G.tutAt(7600, function () {
      G.tutCap('変化は <em>きえた・ふえた・うごいた・いろ</em><br>全10問。はやく答えると ボーナス');
      G.tutDone();
    });
  }

  G.firstTutorial();

  // テスト・確認用（遊びには影響しない）
  window.__memory = {
    G: G,
    genRoom: function (seed, n) { return genRoom(NT.rng(seed), n); },
    genChange: function (seed, room, k) { return genChange(NT.rng(seed), room, k); },
    sig: sig,
    stageParams: stageParams,
    phase: function () { return S ? S.phase : null; },
    question: function () { return S && S.ch ? { i: S.i, mode: S.mode, level: S.level, room: S.room.map(sig), changes: S.ch.changes } : null; }
  };
})();
