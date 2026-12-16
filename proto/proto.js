/* تجربة — prototype logic. No data, no network, nothing saved. */
(function () {
  'use strict';

  var TOTAL = 25 * 60;              // 25 minutes
  var CIRC = 2 * Math.PI * 52;      // ring circumference

  var state = {
    char: 'cat',
    tab: 'session',
    left: TOTAL,
    running: false,
    finished: false,
    stopped: false,
    fast: false,
    mood: 'idle',
    coach: 'idle',                  // idle | accepted | refused | replanned
    away: false,
    awayStart: 0,
    adhan: false,
    adhanWasRunning: false
  };

  var $ = function (s) { return document.querySelector(s); };
  var el = {
    stage: $('#stage'), who: $('#who'), bubble: $('#bubble'),
    clock: $('#clock'), ring: $('#ringProg'), minsLine: $('#minsLine'), stateLine: $('#stateLine'),
    btnStart: $('#btnStart'), btnStop: $('#btnStop'), btnDone: $('#btnDone'), fast: $('#fast'),
    mockApp: $('#mockApp'), awayClock: $('#awayClock'),
    btnLeave: $('#btnLeave'), btnBack: $('#btnBack'),
    adhanOverlay: $('#adhanOverlay'), adhanName: $('#adhanName'), adhanSmall: $('#adhanSmall'),
    btnAdhan: $('#btnAdhan'), btnResume: $('#btnResume'), adhanAt: $('#adhanAt'),
    coachTask: $('#coachTask'), coachSub: $('#coachSub'), dayList: $('#dayList'),
    replanChip: $('#replanChip'), btnAccept: $('#btnAccept'), btnRefuse: $('#btnRefuse'), btnLate: $('#btnLate'),
    catEyesOpen: $('#catEyesOpen'), catEyesHappy: $('#catEyesHappy'), catEyesSad: $('#catEyesSad'),
    catTail: $('#catTail'), lanternGlow: $('#lanternGlow'), lanternMouth: $('#lanternMouth'),
    duckTired: $('#duckTired'), duckvid: $('#duckvid')
  };

  var NAMES = { cat: 'قطة', lantern: 'فانوس', duck: 'البطة' };
  var PANELS = { session: '#p-session', coach: '#p-coach', away: '#p-away', adhan: '#p-adhan' };

  /* ── helpers ─────────────────────────────────────── */
  function fmt(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }
  function say(text) { el.bubble.innerHTML = text; }

  function setMood(mood) {
    state.mood = mood;
    el.stage.className = 'stage mood-' + mood;
    // cat eyes
    el.catEyesOpen.setAttribute('opacity', mood === 'happy' || mood === 'sad' ? '0' : '1');
    el.catEyesHappy.setAttribute('opacity', mood === 'happy' ? '1' : '0');
    el.catEyesSad.setAttribute('opacity', mood === 'sad' ? '1' : '0');
    // lantern face
    el.lanternMouth.setAttribute('d', mood === 'sad' ? 'M92 112c4-4 12-4 16 0' : 'M90 110c4 5 16 5 20 0');
    // duck
    el.duckTired.style.opacity = mood === 'sad' ? '1' : '0';
    el.duckTired.style.backgroundImage = mood === 'sad' ? "url('assets/duck/duck-tired-alpha.webp')" : 'none';
    el.duckTired.style.backgroundSize = 'cover';
    el.duckTired.style.backgroundPosition = 'center';
  }

  function glow() {
    var p = 1 - state.left / TOTAL;               // 0 → 1
    var base = state.running ? .55 : .3;
    var o = Math.min(.95, base + p * .4);
    if (state.mood === 'sad') o = .18;
    if (state.mood === 'dim') o = .12;
    el.lanternGlow.setAttribute('opacity', o.toFixed(2));
  }

  function paintTimer() {
    var p = 1 - state.left / TOTAL;
    el.clock.textContent = fmt(state.left);
    el.ring.setAttribute('stroke-dashoffset', (CIRC * (1 - p)).toFixed(1));
    el.adhanAt.textContent = fmt(state.left);
    glow();
  }

  /* ── timer ───────────────────────────────────────── */
  var tick = null, lastTs = 0;
  function startTimer() {
    if (state.running || state.left <= 0) return;
    state.running = true;
    state.finished = false;
    state.stopped = false;
    lastTs = Date.now();
    tick = setInterval(loop, 200);
    el.btnStart.classList.add('hide');
    el.btnStop.classList.remove('hide');
    el.btnDone.classList.remove('hide');
    el.stateLine.textContent = 'شغّالة';
    el.minsLine.textContent = 'قاعدين مع بعض';
    setMood('focus');
    say('قاعدين. مفيش حاجة تانية.');
    paintTimer();
  }
  function loop() {
    var now = Date.now();
    var dt = (now - lastTs) / 1000;
    lastTs = now;
    if (state.fast) dt *= 20;
    state.left -= dt;
    if (state.left <= 0) { state.left = 0; paintTimer(); finish(); return; }
    paintTimer();
    if (!state.halfSaid && state.left <= TOTAL / 2) {
      state.halfSaid = true;
      say('نص الطريق. كمّل، أنا لسه هنا.');
    }
  }
  function stopTimer(silent) {
    state.running = false;
    if (tick) { clearInterval(tick); tick = null; }
    el.btnStart.classList.remove('hide');
    el.btnStop.classList.add('hide');
    el.btnDone.classList.add('hide');
    if (!silent) el.stateLine.textContent = 'واقفة';
  }
  function finish() {
    stopTimer(true);
    state.finished = true;
    state.halfSaid = false;
    el.stateLine.textContent = 'خلصت';
    el.minsLine.textContent = '٢٥ دقيقة كاملة';
    setMood('happy');
    say('خلصت. قوم اتمشى، أنا هفضل هنا.');
  }
  function giveUp() {
    stopTimer(true);
    state.stopped = true;
    el.stateLine.textContent = 'وقفتها';
    el.minsLine.textContent = fmt(TOTAL - state.left) + ' اللي عملته';
    setMood('sad');
    say('سبتها بدري. مش هزعّق، بس أنا شايف.');
  }

  el.btnStart.addEventListener('click', function () {
    state.left = TOTAL;
    state.halfSaid = false;
    startTimer();
  });
  el.btnStop.addEventListener('click', giveUp);
  el.btnDone.addEventListener('click', finish);
  el.fast.addEventListener('change', function () { state.fast = el.fast.checked; });

  /* ── coach ───────────────────────────────────────── */
  function replan() {
    var items = Array.prototype.slice.call(el.dayList.children);
    items.forEach(function (li, i) {
      if (li.classList.contains('keep')) return;
      setTimeout(function () { li.classList.add('gone'); }, 120 + i * 170);
    });
    setTimeout(function () {
      el.replanChip.classList.add('show');
      el.btnLate.classList.add('hide');
      el.coachSub.textContent = 'اليوم كله راح. دي بس، ومش هتناقش.';
      el.coachTask.textContent = 'كورس CCNA — فيديو ٢١';
      say('مش لاقي وقت. شلت الباقي. خدت دي بس.');
      setMood('focus');
    }, 120 + items.length * 170);
  }

  el.btnAccept.addEventListener('click', function () {
    state.coach = 'accepted';
    setMood('focus');
    el.coachSub.textContent = '١٠ دقايق. أنا مستني، مش هفكرك تاني.';
    say('ابدأ دلوقتي. مش هسألك تاني.');
  });
  el.btnRefuse.addEventListener('click', function () {
    state.coach = 'refused';
    setMood('sad');
    el.coachSub.textContent = '٥ دقايق بس. أقل من كده مش ينفع.';
    say('تمام. بس مش هسيب اليوم يروح. ٥ دقايق بس.');
  });
  el.btnLate.addEventListener('click', function () {
    if (state.coach === 'replanned') return;
    state.coach = 'replanned';
    setMood('sad');
    say('فات الوقت وانت ماعملتهاش. هعيد ترتيب اليوم.');
    setTimeout(function () { setMood('focus'); replan(); }, 900);
  });

  /* ── away ────────────────────────────────────────── */
  var awayTimer = null;
  el.btnLeave.addEventListener('click', function () {
    state.away = true;
    state.awayStart = Date.now();
    el.mockApp.classList.add('show');
    el.btnLeave.classList.add('hide');
    el.btnBack.classList.remove('hide');
    setMood('focus');
    say('أنا هنا. لو رحت، هعرف.');
    awayTimer = setInterval(function () {
      var s = Math.round((Date.now() - state.awayStart) / 1000);
      el.awayClock.textContent = ar(s) + ' ثانية';
    }, 250);
  });
  el.btnBack.addEventListener('click', function () {
    var s = Math.max(1, Math.round((Date.now() - state.awayStart) / 1000));
    state.away = false;
    if (awayTimer) { clearInterval(awayTimer); awayTimer = null; }
    el.mockApp.classList.remove('show');
    el.btnLeave.classList.remove('hide');
    el.btnBack.classList.add('hide');
    setMood('sad');
    say('كنت بره <b>' + ar(s) + ' ثانية</b>. أنا شفت. مش زعلان، بس سجّلتها.');
  });

  /* ── adhan ───────────────────────────────────────── */
  el.btnAdhan.addEventListener('click', function () {
    state.adhan = true;
    state.adhanWasRunning = state.running;
    if (state.running) stopTimer(true);
    el.adhanOverlay.classList.add('show');
    el.adhanSmall.textContent = 'المؤقت وقف على ' + fmt(state.left);
    el.btnAdhan.classList.add('hide');
    el.btnResume.classList.remove('hide');
    setMood('dim');
    say('المغرب. كل حاجة تقف. أنا مستني معاك.');
  });
  el.btnResume.addEventListener('click', function () {
    state.adhan = false;
    el.adhanOverlay.classList.remove('show');
    el.btnAdhan.classList.remove('hide');
    el.btnResume.classList.add('hide');
    if (state.adhanWasRunning) startTimer();
    else setMood('idle');
    say('رجعنا من نفس النقطة. مفيش ثانية ضاعت.');
  });

  /* ── switches ────────────────────────────────────── */
  function setChar(c) {
    state.char = c;
    el.who.textContent = NAMES[c];
    ['cat', 'lantern', 'duck'].forEach(function (k) {
      $('#char-' + k).classList.toggle('hide', k !== c);
    });
    Array.prototype.forEach.call($('#chars').children, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.char === c));
    });
    if (c === 'duck' && el.duckvid && el.duckvid.play) {
      try { el.duckvid.play(); } catch (e) {}
    }
    glow();
  }

  function setTab(t) {
    state.tab = t;
    Object.keys(PANELS).forEach(function (k) {
      $(PANELS[k]).classList.toggle('hide', k !== t);
    });
    Array.prototype.forEach.call($('#tabs').children, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.tab === t));
    });
    // the character reacts to where you are
    if (t === 'session') {
      setMood(state.running ? 'focus' : state.finished ? 'happy' : state.stopped ? 'sad' : 'idle');
      say(state.running ? 'قاعدين. مفيش حاجة تانية.' : state.finished ? 'خلصت. قوم اتمشى.' : '٢٥ دقيقة. أنا قاعد معاك.');
    } else if (t === 'coach') {
      setMood('idle');
      say('النهاردة مهمة واحدة. مش بتختار.');
    } else if (t === 'away') {
      setMood('idle');
      say('أنا هنا. لو رحت، هعرف.');
    } else {
      setMood(state.adhan ? 'dim' : 'idle');
      say('وقت الصلاة، كل حاجة تقف.');
    }
    glow();
  }

  Array.prototype.forEach.call($('#chars').children, function (b) {
    b.addEventListener('click', function () { setChar(b.dataset.char); });
  });
  Array.prototype.forEach.call($('#tabs').children, function (b) {
    b.addEventListener('click', function () { setTab(b.dataset.tab); });
  });

  /* ── boot ────────────────────────────────────────── */
  el.ring.setAttribute('stroke-dasharray', CIRC.toFixed(1));
  el.ring.setAttribute('stroke-dashoffset', '0');
  setChar('cat');
  setMood('idle');
  paintTimer();
  say('أهلاً. أنا هنا. دوس ابدأ، وشوف الشكل اللي يعجبك فوق.');
})();
