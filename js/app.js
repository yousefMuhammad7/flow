/* ============================================================
   WHERE I'M AT — Flow
   A soft, rounded take on the same data. Reads wia.v1 when the
   app runs on its real origin; otherwise runs on local demo data.
   ============================================================ */
(function () {
  'use strict';

  const KEY = 'wia.v1';          // the live app's store - READ ONLY, never written here
  const FLOW_KEY = 'wia.v3.flow'; // Flow's own store - everything Flow writes goes here
  const DEMO_KEY = 'wia.v3.demo1';
  const PREFS_KEY = 'wia.v3.prefs';
  const SESSION_MIN = 25;
  const DUCK_WORK = ['uff… one more task.', 'okay. five more pages.', 'not tired. just done.', 'almost there. promise.', 'one more. then a snack.'];
  const DUCK_DONE = ['told you. worth it.', 'the duck is proud.', 'same time tomorrow?'];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ── dates ─────────────────────────────────────────────── */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DOW1 = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const TODAY = iso(new Date());

  function mondayOf(dateStr) {
    const d = parseISO(dateStr);
    const wd = (d.getDay() + 6) % 7; // Mon = 0
    return addDays(d, -wd);
  }
  const shortDate = s => { const d = parseISO(s); return d.getDate() + ' ' + MONTH[d.getMonth()]; };
  const longDate = s => { const d = parseISO(s); return DOW[d.getDay()] + ', ' + d.getDate() + ' ' + MONTH_FULL[d.getMonth()] + ' ' + d.getFullYear(); };
  function stamp(ms) {
    if (!ms) return '—';
    const d = new Date(ms);
    return d.getDate() + ' ' + MONTH[d.getMonth()];
  }

  /* ── store ─────────────────────────────────────────────── */
  let real = false;
  let storeSource = 'demo'; // 'flow' | 'derived' | 'demo'
  let store = null;

  function seed() {
    const t = new Date();
    const day = 86400000;
    const mk = (i, d, title, est, done, subs) => ({
      id: 'demo' + i, title, tag: 'Study', date: iso(d), notes: '', done,
      subs: subs || [], prio: 'medium', est, kind: '', link: '', time: '',
      remind: 'off', repeat: 'never', repeatDays: [], repeatStart: '', repeatEnd: '',
      u: Date.now()
    });
    const sessions = [];
    for (let i = 0; i < 4; i++) {
      sessions.push({
        id: 'demo-s' + i,
        date: iso(addDays(t, -i)),
        start: Date.now() - (i * day) - 3600000,
        secs: i === 0 ? 40 * 60 : 50 * 60,
        manual: true
      });
    }
    const note = (i, title, sub, time, body) => ({
      id: 'demo-d' + i, title, sub, time, status: '', progress: 0, type: 'video', body, src: 'demo'
    });
    return {
      tasks: [
        mk(1, t, 'CCNA — routing fundamentals', 45, true, [
          { id: 'demo-s1', title: 'Watch the OSPF lesson', done: true },
          { id: 'demo-s2', title: 'Build it in Packet Tracer', done: true }
        ]),
        mk(2, t, 'Read 20 pages of Deep Work', 30, false, [
          { id: 'demo-s3', title: 'Pages 1–10', done: true },
          { id: 'demo-s4', title: 'Pages 11–20', done: false }
        ]),
        mk(3, t, 'SOC notes — IOC triage', 15, false),
        mk(4, addDays(t, -1), 'Packet Tracer lab', 45, true)
      ],
      sessions,
      settings: { theme: 'light', font: 'plain', goalMin: 25, dayGoalMin: 120 },
      freezes: 2,
      frozen: [iso(addDays(t, -3))],
      items: {
        apps: [
          { id: 'demo-a1', title: 'SOC Analyst — Acme', sub: 'LinkedIn', status: 'Submitted', progress: 0, time: '', type: 'video', created: Date.now() - 0.4 * day, src: 'mine', u: Date.now() },
          { id: 'demo-a2', title: 'IT Support — Nimbus', sub: 'Wuzzuf', status: 'Planned', progress: 0, time: '', type: 'video', created: Date.now() - 1.2 * day, src: 'mine', u: Date.now() },
          { id: 'demo-a3', title: 'Cybersecurity Intern — Orca', sub: 'Company site', status: 'Interview', progress: 0, time: '', type: 'video', created: Date.now() - 2.5 * day, src: 'mine', u: Date.now() },
          { id: 'demo-a4', title: 'Helpdesk — Delta', sub: 'Indeed', status: 'Rejected', progress: 0, time: '', type: 'video', created: Date.now() - 4.5 * day, src: 'mine', u: Date.now() }
        ],
        courses: [
          { id: 'demo-c1', title: 'CompTIA Security+', sub: 'Professor Messer', status: '', progress: 42, time: '', type: 'video', link: '', created: Date.now() - 6 * day, u: Date.now() },
          { id: 'demo-c2', title: 'CCNA 200-301', sub: "Jeremy's IT Lab", status: '', progress: 18, time: '', type: 'video', link: '', created: Date.now() - 10 * day, u: Date.now() },
          { id: 'demo-c3', title: 'Deep Work', sub: 'Cal Newport', status: '', progress: 65, time: '', type: 'book', link: '', created: Date.now() - 15 * day, u: Date.now() }
        ],
        daily: [
          note(1, 'OSI model', 'Seven layers, one map for every packet.', '7 Dec', 'OSI model\nSeven layers, one map for every packet.\nPhysical, data link, network, transport, session, presentation, application.\nسؤال: طبقة الـIP بتاعة الـrouting رقم كام؟'),
          note(2, 'TCP three-way handshake', 'SYN, SYN-ACK, ACK — before any data moves.', '6 Dec', 'TCP three-way handshake\nSYN, SYN-ACK, ACK — before any data moves.\nلو شفت SYN متكرر من نفس المصدر، فكّر في scan أو محاولة فتح بورتات.'),
          note(3, 'Windows Event ID 4625', 'A failed logon. Count them before you panic.', '5 Dec', 'Windows Event ID 4625\nA failed logon. Count them before you panic.\nخمس محاولات ورا بعض من IP غريب = تستاهل نظرة.')
        ]
      },
      drafts: [
        { id: 'demo-p1', name: 'Desk lamp for the setup', cat: 'Buy later', at: Date.now() - 0.3 * day, src: null, link: null },
        { id: 'demo-p2', name: 'Post idea: SOC notes', cat: 'Ideas', at: Date.now() - 1.4 * day, src: null, link: null },
        { id: 'demo-p3', name: 'Security+ course link', cat: 'Courses', at: Date.now() - 3 * day, src: null, link: 'https://example.com/secplus' }
      ],
      demo: true
    };
  }

  function normalize(o) {
    if (!o || !Array.isArray(o.tasks)) return null;
    o.tasks.forEach(t => { if (t && typeof t === 'object' && !Array.isArray(t.subs)) t.subs = []; });
    if (!o.items || typeof o.items !== 'object') o.items = {};
    for (const k of ['apps', 'courses', 'daily', 'drafts']) {
      if (!Array.isArray(o.items[k])) o.items[k] = [];
    }
    if (!Array.isArray(o.drafts)) o.drafts = [];
    if (!Array.isArray(o.sessions)) o.sessions = [];
    o.sessions = dropGone(o.sessions, o.sdel);
    o.items.apps = dropGone(o.items.apps, o.adel);
    o.items.courses = dropGone(o.items.courses, o.cdel);
    o.items.daily = dropGone(o.items.daily, o.ddel);
    o.drafts = dropGone(o.drafts, o.ddel);
    if (!o.settings || typeof o.settings !== 'object') o.settings = {};
    return o;
  }

  const gone = (map, id) => Array.isArray(map) ? map.indexOf(id) >= 0 : !!(map && map[id]);
  const dropGone = (arr, map) => (Array.isArray(arr) ? arr : []).filter(x => x && !gone(map, x.id));

  function deriveFromLive(src) {
    const s = JSON.parse(JSON.stringify(src || {}));
    const items = (src && src.items && typeof src.items === 'object') ? src.items : {};
    s.tasks = Array.isArray(src && src.tasks) ? src.tasks : [];
    s.items = Object.assign({}, items, {
      apps: dropGone(items.apps, src && src.adel),
      courses: dropGone(items.courses, src && src.cdel),
      daily: dropGone(items.daily, src && src.ddel),
      drafts: dropGone(items.drafts, src && src.ddel)
    });
    s.drafts = dropGone(Array.isArray(src && src.drafts) ? src.drafts
      : (Array.isArray(items.drafts) ? items.drafts : []), src && src.ddel);
    s.sessions = dropGone(src && src.sessions, src && src.sdel);
    s.settings = Object.assign({}, (src && src.settings) || {});
    s.derivedFrom = KEY;
    s.derivedAt = Date.now();
    return s;
  }

  function loadStore() {
    // 1. Flow's own store always wins
    let raw = null;
    try { raw = localStorage.getItem(FLOW_KEY); } catch (e) {}
    if (raw) {
      try {
        const o = normalize(JSON.parse(raw));
        if (o) { real = true; storeSource = 'flow'; return o; }
      } catch (e) {}
    }
    // 2. first run: derive once from the live app's store, read-only
    try {
      const live = localStorage.getItem(KEY);
      if (live) {
        const o = normalize(deriveFromLive(JSON.parse(live)));
        if (o) {
          real = true;
          storeSource = 'derived';
          try { localStorage.setItem(FLOW_KEY, JSON.stringify(o)); } catch (e) {}
          if (o.settings && (o.settings.theme === 'dark' || o.settings.theme === 'light')) {
            try {
              const pr = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null') || {};
              if (!pr.theme) { pr.theme = o.settings.theme; localStorage.setItem(PREFS_KEY, JSON.stringify(pr)); }
            } catch (e) {}
          }
          return o;
        }
      }
    } catch (e) {}
    // 3. nothing to derive from: demo
    real = false;
    storeSource = 'demo';
    try {
      const d = localStorage.getItem(DEMO_KEY);
      if (d) {
        const o = normalize(JSON.parse(d));
        if (o) return o;
      }
    } catch (e) {}
    const s = seed();
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }

  const TRACK_NAME = t => {
    const k = String(t || '').toLowerCase();
    if (k === 'soc') return 'SOC / Cyber';
    if (k === 'it support') return 'IT support';
    if (k === 'training') return 'Training';
    return 'Other';
  };

  async function seedApplications() {
    if (!store || store.appsSeed === 'tracker-v1') return;
    try {
      const res = await fetch('data/applications.json', { cache: 'no-cache' });
      if (!res.ok) return;
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return;
      const mapped = rows.map((x, i) => ({
        id: 'trk' + String(i).padStart(3, '0'),
        title: String(x.company || 'Unknown').trim(),
        sub: [x.role, x.source].filter(Boolean).join(' · ') || 'Not recorded',
        status: x.status === 'Applied' ? 'Submitted' : (x.status || 'Submitted'),
        track: x.track || '',
        url: x.url || null,
        progress: 0,
        time: '',
        type: 'video',
        created: x.date ? Date.parse(x.date + 'T09:00:00') : Date.now(),
        src: 'tracker',
        u: Date.now()
      }));
      store.items.apps = mapped;
      store.appsSeed = 'tracker-v1';
      store.appsSeedAt = Date.now();
      save();
      render();
    } catch (e) {}
  }

  function save() {
    // Flow never writes to wia.v1 or anything else the live app owns.
    try { localStorage.setItem(real ? FLOW_KEY : DEMO_KEY, JSON.stringify(store)); } catch (e) {}
  }

  function loadPrefs() {
    const base = {
      theme: 'light', name: '', tagline: '',
      font: 'hand', textSize: 'm', motion: false,
      about: { email: '', location: '', role: '', linkedin: '', github: '' }
    };
    try {
      const o = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
      if (o && typeof o === 'object') {
        if (o.theme === 'dark' || o.theme === 'light') base.theme = o.theme;
        if (typeof o.name === 'string') base.name = o.name.slice(0, 24);
        if (typeof o.tagline === 'string') base.tagline = o.tagline.slice(0, 48);
        if (['hand', 'clean', 'plain'].includes(o.font)) base.font = o.font;
        if (['s', 'm', 'l'].includes(o.textSize)) base.textSize = o.textSize;
        base.motion = !!o.motion;
        if (o.about && typeof o.about === 'object') base.about = Object.assign(base.about, o.about);
      }
    } catch (e) {}
    return base;
  }

  function applyPrefs() {
    const r = document.documentElement;
    r.dataset.font = prefs.font || 'hand';
    r.dataset.size = prefs.textSize || 'm';
    r.dataset.motion = prefs.motion ? 'reduce' : 'full';
  }

  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function applyTheme() {
    const dark = prefs.theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0D1714' : '#EEF3F0');
  }

  /* ── derives ───────────────────────────────────────────── */
  const tasksOn = d => store.tasks.filter(t => t.date === d);
  const dayOf = v => String(v == null ? '' : v).slice(0, 10);
  const sessionSecs = s => {
    if (!s) return 0;
    const n = Number(s.secs);
    if (Number.isFinite(n) && n > 0) return n;
    const a = Number(s.start), b = Number(s.end);
    if (Number.isFinite(a) && Number.isFinite(b) && b > a) return Math.round((b - a) / 1000);
    return 0;
  };
  const sessionsOn = d => (store.sessions || []).filter(s => s && dayOf(s.date) === d);
  const minutesOn = d => Math.round(sessionsOn(d).reduce((a, s) => a + sessionSecs(s), 0) / 60);
  const totalSecs = () => (store.sessions || []).reduce((a, s) => a + sessionSecs(s), 0);
  const goal = () => Number(store.settings && store.settings.dayGoalMin) || 120;
  const freezes = () => Number(store.freezes) || 0;

  function streak() {
    let n = 0;
    let d = new Date();
    if (!sessionsOn(iso(d)).length) d = addDays(d, -1);
    for (let i = 0; i < 400; i++) {
      if (sessionsOn(iso(d)).length) { n++; d = addDays(d, -1); }
      else break;
    }
    return n;
  }

  function dayStatus(dateStr) {
    const tasks = tasksOn(dateStr);
    const min = minutesOn(dateStr);
    if ((store.frozen || []).includes(dateStr)) return 'frozen';
    if (min > 0 || (tasks.length && tasks.every(t => t.done))) return 'done';
    if (dateStr === TODAY && running) return 'planned';
    if (dateStr < TODAY && tasks.length) return 'miss';
    if (tasks.length) return 'planned';
    return '';
  }

  /* ── items ─────────────────────────────────────────────── */
  const items = () => store.items;
  const apps = () => items().apps || [];
  const courses = () => items().courses || [];
  const dailyItems = () => items().daily || [];
  const drafts = () => store.drafts || [];

  const uid = () => 'v3' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const createdOf = it => Number(it.created || it.u || it.at || 0);

  function trackOf(title) {
    const s = String(title || '').toLowerCase();
    if (/(soc|cyber|security|siem|threat|pentest|penetration)/.test(s)) return 'SOC / Cyber';
    if (/(train|instructor|teacher|coach|mentor)/.test(s)) return 'Training';
    if (/(support|help ?desk|service desk|desktop|it specialist|network|sysadmin|system admin)/.test(s)) return 'IT support';
    return 'Other';
  }

  const statusKey = s => String(s || '').toLowerCase();

  function catClass(cat) {
    const k = String(cat || '').toLowerCase();
    if (k.startsWith('buy')) return 'cat-buy';
    if (k.startsWith('idea')) return 'cat-ideas';
    if (k.startsWith('course')) return 'cat-courses';
    return '';
  }

  const COURSE_TYPES = { video: 'Videos', book: 'Books', path: 'Paths' };
  const APP_STATUSES = ['Planned', 'Submitted', 'Interview', 'Rejected', 'Offer'];
  const DRAFT_CATS = ['Buy later', 'Ideas', 'Courses'];

  function sortedApps() { return [...apps()].sort((a, b) => createdOf(b) - createdOf(a)); }
  function sortedCourses() { return [...courses()].sort((a, b) => createdOf(b) - createdOf(a)); }
  function sortedDrafts() { return [...drafts()].sort((a, b) => (b.at || 0) - (a.at || 0)); }

  function dailyParagraphs(it) {
    const raw = String(it.body || '').split('\n').map(s => s.trim()).filter(Boolean);
    if (raw[0] && raw[0] === it.title) raw.shift();
    if (raw[0] && raw[0] === it.sub) raw.shift();
    return raw;
  }

  function hostOf(link) {
    try { return new URL(link).hostname.replace(/^www\./, ''); } catch (e) { return 'open link'; }
  }
  function safeLink(raw) {
    const s = String(raw || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  /* ── ui state ──────────────────────────────────────────── */
  const ROUTES = ['tasks', 'apps', 'courses', 'drafts', 'daily', 'profile', 'settings', 'calendar', 'course', 'achievements', 'history', 'review'];
  const HELLO = ['Small steps', "Let's begin", 'One thing', 'Steady on', 'Begin here', 'Here we go'];
  const YT_API = 'https://wia-yt.yousefmuhammad217.workers.dev';
  const REAL_TABS = ['tasks', 'apps', 'courses', 'drafts', 'daily'];
  const S = {
    date: TODAY,
    tab: 'tasks',
    lastTab: 'tasks',
    openMenu: null,
    openSubs: null,
    sheet: null,
    viewer: null,
    est: 25,
    appFilter: 'all',
    draftCat: 'all',
    courseFilter: 'all',
    focusOpen: false,
    focusDone: false,
    focusInfo: null,
    calMonth: '',
    openCourse: null,
    courseLoad: null,
    courseErr: null,
    courseId: null
  };
  let prefs = loadPrefs();
  let running = null;
  let ticker = 0;
  let notifOpen = false;
  let duckTapIdx = 0;
  let duckBoopTimer = 0;

  /* ── copy ──────────────────────────────────────────────── */
  function statusFor(dateStr) {
    const tasks = tasksOn(dateStr);
    const min = minutesOn(dateStr);
    const g = goal();
    if (dateStr > TODAY) return ['Still blank.', 'Plan a small step.'];
    if (dateStr < TODAY) {
      if (!min && !tasks.length) return ['A quiet day.', 'Leave it there.'];
      if (min >= g) return ['Goal met.', 'Take the win.'];
      if (min > 0) return ['A day in review.', 'Whatever it held.'];
      return ['A quiet day.', 'Leave it there.'];
    }
    if (min >= g) return ['Goal met.', 'Take the win.'];
    if (tasks.length && tasks.every(t => t.done)) return ['Day closed.', 'Rest is earned.'];
    if (min > 0) return ['Behind, not out.', 'Keep the thread.'];
    if (new Date().getHours() < 12) return ['Fresh start.', 'Small steps count.'];
    return ['The day is open.', 'Begin where you are.'];
  }

  /* EN-START — display-only English for records that hold Arabic text.
     The stored string is never changed; only what the screen shows. */
  const ARX = /[\u0600-\u06FF]/;
  const ARD = v => String(v).replace(/[\u0660-\u0669]/g, c => String.fromCharCode(0x30 + c.charCodeAt(0) - 0x0660));
  const DAY_AR = { 'السبت': 'Sat', 'الأحد': 'Sun', 'الاثنين': 'Mon', 'الثلاثاء': 'Tue', 'الأربعاء': 'Wed', 'الخميس': 'Thu', 'الجمعة': 'Fri' };
  const EN_RULES = [
    [/الترقيم هو رقم الصفحة المطبوع داخل الكتاب، وليس عدّاد PDF\./g, 'Page numbers are the printed numbers inside the book, not the PDF counter.'],
    [/البداية المصححة بناءً على كلامك هي/g, 'The corrected start, per what you said, is'],
    [/والصفحات 124–173 غير مطلوبة في هذه الخطة\./g, 'and pages 124-173 are not part of this plan.'],
    [/حصة القراءة الحالية جزء/g, 'This reading slot is part'],
    [/اقرأ الصفحات ([\d]+) إلى ([\d]+) شاملًا\./g, 'Read pages $1 to $2 inclusive.'],
    [/في النسخة المرسلة تقابل صفحات PDF ([\d]+) إلى ([\d]+)\./g, 'In the copy you sent that is PDF pages $1 to $2.'],
    [/٣٠ دقيقة ملاحظات وتطبيق على موضوع اليوم/g, '30 min of notes and practice on today\'s topic'],
    [/دقيقة ملاحظات وتطبيق على موضوع اليوم/g, 'min of notes and practice on today\'s topic'],
    [/مراجعة الأسبوع/g, 'Weekly review'],
    [/المهام اللي فاتت/g, 'the tasks I missed'],
    [/كتاب مصطفى يحيى/g, 'Mostafa Yahya book'],
    [/نهاية محتوى الكتاب/g, 'end of the book'],
    [/الأجهزة والتحكم عن بعد والصلاحيات/g, 'devices, remote control and permissions'],
    [/استرجاع الباسورد والكلاود/g, 'password and cloud recovery'],
    [/سرقة الباسوردات والهاش/g, 'password and hash theft'],
    [/السيكيوريتي والهجمات/g, 'security and attacks'],
    [/أهم فيديوهات للـ SOC/g, 'key videos for the SOC'],
    [/حماية السويتش/g, 'switch security'],
    [/أول قضية LetsDefend/g, 'first LetsDefend case'],
    [/طبق اللاب/g, 'do the lab'],
    [/لاب شامل/g, 'full lab'],
    [/لابين/g, 'two labs'],
    [/وأول/g, 'and first '],
    [/ويندوز سيرفر/g, 'Windows Server'],
    [/إعداد Active Directory الأولي/g, 'initial Active Directory setup'],
    [/على VM/g, 'on a VM'],
    [/كورس شبكات الجديد من الصفر للاحتراف ٢٠٢٥/g, 'new networking course from zero to pro 2025'],
    [/الكورس الجديد/g, ''],
    [/مينوكسيديل حلو/g, 'Nice minoxidil'],
    [/فيديوهين/g, 'two videos'],
    [/فيديو/g, 'video'],
    [/كتاب/g, 'Book'],
    [/درس/g, 'lesson'],
    [/اختياري/g, 'optional'],
    [/لاب/g, 'lab'],
    [/صفحة/g, 'pages'],
    [/\bص\s/g, 'pp. '],
    [/اليوم/g, 'Day'],
    [/يوم/g, 'Day'],
    [/ إلى /g, ' to '],
    [/ لـ /g, ' to '],
    [/ و /g, ' and '],
    [/،/g, ','],
    [/1 pages/g, '1 page'],
    [/[“”]/g, '"']
  ];
  function enLine(x) {
    let v = ARD(String(x == null ? '' : x));
    if (!ARX.test(v)) return v;
    for (const [re, to] of EN_RULES) v = v.replace(re, to);
    for (const k in DAY_AR) v = v.split(k).join(DAY_AR[k]);
    v = v.replace(/[\u0600-\u06FF\u064B-\u0652]+/g, ' ');
    v = v.replace(/\(\s*\)/g, '').replace(/\s+([,.;:])/g, '$1').replace(/,\s*,/g, ',').replace(/\s{2,}/g, ' ').replace(/^[\s,;:]+|[\s,;:]+$/g, '').trim();
    return v;
  }
  function en(x) {
    const raw = String(x == null ? '' : x);
    if (!ARX.test(raw)) return raw;
    if (raw.indexOf('\n') < 0) return enLine(raw) || 'Task';
    const kept = raw.split('\n').map(l => (ARX.test(l) ? enLine(l) : l.trim())).filter(l => l && l.length);
    return kept.join('\n') || 'Arabic note kept on your device.';
  }
  /* EN-END */

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const icon = id => `<svg class="ic" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const iconFor = kind => ({ task: 'tasks', app: 'apps', course: 'courses', draft: 'drafts', daily: 'daily' }[kind] || 'tasks');

  /* ── ring ──────────────────────────────────────────────── */
  const RING_R = 52;
  const RING_C = 2 * Math.PI * RING_R;

  function ringMarkup() {
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <circle class="ring-track" cx="60" cy="60" r="${RING_R}"/>
      <circle class="ring-fill" id="ringFill" cx="60" cy="60" r="${RING_R}"
        stroke-dasharray="${RING_C.toFixed(1)}" stroke-dashoffset="${RING_C.toFixed(1)}"/>
    </svg>`;
  }

  function paintRing(p) {
    const f = $('#ringFill');
    if (!f) return;
    const v = Math.max(0, Math.min(1, p));
    f.style.strokeDashoffset = (RING_C * (1 - v)).toFixed(1);
  }

  const clock = ms => {
    const t = Math.max(0, Math.ceil(ms / 1000));
    return pad(Math.floor(t / 60)) + ':' + pad(t % 60);
  };

  /* ── shared view bits ──────────────────────────────────── */
  function pageHead(title, sub, addKind, addLabel) {
    return `
    <header class="page-head">
      <div>
        <h1>${esc(title)}</h1>
        ${sub ? `<p class="head-sub">${esc(sub)}${real ? '' : ' · <span class="pv">preview data</span>'}</p>` : (real ? '' : '<p class="head-sub"><span class="pv">preview data</span></p>')}
      </div>
      ${addKind ? `<button class="add" data-add="${addKind}" aria-label="${esc(addLabel || 'Add')}">${icon('plus')}</button>` : ''}
    </header>`;
  }

  function emptyBlock(title, sub, actionLabel, addKind) {
    return `<div class="empty">
      <span class="empty-ico">${icon(addKind ? iconFor(addKind) : iconFor(S.tab === 'tasks' ? 'task' : S.tab))}</span>
      <p class="empty-title">${esc(title)}</p>
      <p class="empty-sub">${esc(sub)}</p>
      ${addKind ? `<button class="btn-soft" data-add="${addKind}">${esc(actionLabel)}</button>` : ''}
    </div>`;
  }

  function railChips(options, current, kind) {
    return `<div class="pills" role="tablist" aria-label="Filter">` + options.map(op => {
      const val = typeof op === 'string' ? op : op.value;
      const label = typeof op === 'string' ? op : op.label;
      const on = current === val;
      return `<button class="pill${on ? ' on' : ''}" data-${kind}="${esc(val)}" role="tab" aria-selected="${on}">${esc(label)}</button>`;
    }).join('') + `</div>`;
  }

  /* ── tasks ─────────────────────────────────────────────── */
  function tasksHead(dateStr) {
    const d = parseISO(dateStr);
    const isToday = dateStr === TODAY;
    const tasks = tasksOn(dateStr);
    const done = tasks.filter(t => t.done).length;
    const bits = [DOW[d.getDay()]];
    if (tasks.length) bits.push(done + ' of ' + tasks.length + ' done');
    const sub = isToday ? HELLO[d.getDate() % HELLO.length] : bits.join(' · ');
    return `<header class="page-head">
      <div>
        <h1>${d.getDate()} ${MONTH_FULL[d.getMonth()]}</h1>
        <p class="head-sub">${sub}</p>
      </div>
      <button class="add" data-add="task" aria-label="Add task">${icon('plus')}</button>
    </header>`;
  }

  function heroMarkup(dateStr) {
    const min = minutesOn(dateStr);
    const g = goal();
    const tasks = tasksOn(dateStr);
    const done = tasks.filter(t => t.done).length;
    const sessions = sessionsOn(dateStr).length;
    const open = tasks.length - done;
    const left = Math.max(0, g - min);
    const [l1, l2] = statusFor(dateStr);
    const p = g > 0 ? Math.min(1, min / g) : 0;
    const isToday = dateStr === TODAY;
    const showTimer = running && isToday;
    const note = !isToday ? 'Viewing ' + shortDate(dateStr)
      : !tasks.length ? 'Nothing planned yet'
      : open === 0 ? 'All tasks done'
      : open + ' open task' + (open === 1 ? '' : 's');
    const num = showTimer ? clock(remainingMs()) : min;
    const cap = showTimer ? (running.paused ? 'paused' : 'remaining') : 'of ' + g + ' min';
    const kicker = isToday ? "Today's focus" : dateStr > TODAY ? 'Looking ahead' : 'A day in review';

    return `
    <section class="hero">
      <div class="hero-top">
        <div>
          <span class="hero-kicker">${kicker}</span>
          <p class="hero-say">${esc(l1)}<br><span>${esc(l2.replace(/\.$/, ''))}<i>.</i></span></p>
          <span class="hero-note">${esc(note)}</span>
        </div>
        <div class="ring" role="img" aria-label="${min} of ${g} minutes">
          ${ringMarkup()}
          <div class="ring-core">
            <b id="ringNum"${showTimer ? ' class="time"' : ''}>${num}</b>
            <span id="ringCap">${cap}</span>
          </div>
        </div>
      </div>
      <dl class="hero-stats">
        <div><dt>Left</dt><dd id="lgLeft">${left}<small>m</small></dd></div>
        <div><dt>Sessions</dt><dd id="lgSessions">${sessions}</dd></div>
        <div><dt>Tasks</dt><dd>${done}<small>/${tasks.length}</small></dd></div>
      </dl>
      <button class="hero-cta${showTimer ? ' is-run' : ''}" data-act="start" id="cta">
        ${icon('play').replace('class="ic"', 'class="ic cta-play"')}
        ${icon('stop').replace('class="ic"', 'class="ic cta-stop"')}
        <span id="ctaLabel">${showTimer ? 'Back to focus · ' + clock(remainingMs()) : isToday ? 'Start ' + SESSION_MIN + ' min' : 'Back to today'}</span>
      </button>
    </section>`;
  }

  function tasksMarkup(dateStr) {
    const tasks = tasksOn(dateStr);
    const done = tasks.filter(t => t.done).length;
    const isToday = dateStr === TODAY;

    const body = tasks.length ? `<ul class="tasklist">` + tasks.map(t => {
      const subs = t.subs || [];
      const sdone = subs.filter(s => s.done).length;
      const open = S.openSubs === t.id;
      return `
      <li class="task${t.done ? ' done' : ''}" data-id="${esc(t.id)}">
        <div class="task-row">
          <button class="tcheck" data-act="toggle" aria-pressed="${t.done}" aria-label="${t.done ? 'Mark not done' : 'Mark done'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg>
          </button>
          <div class="tmain">
            <span class="ttitle" dir="auto">${esc(en(t.title))}</span>
            <div class="tmeta">
              ${t.tag && t.tag !== 'General' ? `<span class="ttag${t.prio === 'high' ? ' hi' : ''}" dir="auto">${esc(t.tag)}</span><i class="tdot" aria-hidden="true"></i>` : (t.prio === 'high' ? '<span class="ttag hi">High</span><i class="tdot" aria-hidden="true"></i>' : '')}
              ${t.est ? `<span class="test">${t.est}m</span><i class="tdot" aria-hidden="true"></i>` : ''}
              <button class="tsubs${subs.length ? ' has' : ''}${open ? ' open' : ''}" data-act="subs" aria-expanded="${open}" aria-label="${subs.length ? sdone + ' of ' + subs.length + ' subtasks' : 'Add a subtask'}">
                ${subs.length ? `<span>${sdone}/${subs.length} subtask${subs.length === 1 ? '' : 's'}</span>${icon('chev')}` : `${icon('plus')}<span>Add subtask</span>`}
              </button>
            </div>
          </div>
          <button class="tmore" data-act="menu" aria-label="Task options" aria-expanded="${S.openMenu === t.id}">${icon('more')}</button>
          ${S.openMenu === t.id ? `<div class="tmenu" role="menu">
            ${!t.done && isToday ? `<button data-act="rowstart" role="menuitem">Focus ${SESSION_MIN} min</button>` : ''}
            <button class="danger" data-act="delete" role="menuitem">Delete task</button>
          </div>` : ''}
        </div>
        ${open ? `<div class="subs">
          ${subs.map(s => `<div class="sub-row${s.done ? ' done' : ''}" data-sub="${esc(s.id)}">
            <button class="subcheck" data-act="sub-toggle" aria-pressed="${s.done}" aria-label="${s.done ? 'Mark step not done' : 'Mark step done'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg>
            </button>
            <span class="sub-t" dir="auto">${esc(en(s.title))}</span>
            <button class="sub-x" data-act="sub-del" aria-label="Remove step">${icon('x')}</button>
          </div>`).join('')}
          <div class="sub-add">
            <input class="sub-input" data-sub-input="${esc(t.id)}" type="text" dir="auto" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="${subs.length ? 'Add another step…' : 'Add a step…'}">
            <button data-act="sub-add" aria-label="Add subtask">${icon('plus')}</button>
          </div>
        </div>` : ''}
      </li>`;
    }).join('') + `</ul>`
      : emptyBlock('Nothing here yet', 'Add the first task for this day.', 'Add task', 'task');

    return `
    <section class="block">
      <div class="block-head">
        <h2>Tasks</h2>
        <span class="count">${done} / ${tasks.length}</span>
      </div>
      ${body}
    </section>`;
  }

  function weekMarkup() {
    const base = parseISO(S.date);
    const start = addDays(base, -((base.getDay() + 6) % 7) - 7);
    const cells = [];
    for (let i = 0; i < 21; i++) {
      const d = addDays(start, i);
      const ds = iso(d);
      const st = dayStatus(ds);
      const cls = ['day'];
      if (st) cls.push('s-' + st);
      if (ds === S.date) cls.push('on');
      if (ds > TODAY) cls.push('future');
      cells.push(`<button class="${cls.join(' ')}" data-date="${ds}" aria-label="${longDate(ds)}"${ds === S.date ? ' aria-current="date"' : ''}>
        <span class="dow">${DOW1[(d.getDay() + 6) % 7]}</span>
        <span class="num">${d.getDate()}</span>
        <span class="dot ${st}"></span>
      </button>`);
    }
    return `
    <section class="block">
      <div class="block-head days-head">
        <h2>Days</h2>
        <button class="meta cal-btn" data-cal="open" aria-label="Open calendar">
          <span>${MONTH_FULL[base.getMonth()]} · swipe</span>${icon('cal')}
        </button>
      </div>
      <div class="week" id="weekStrip">${cells.join('')}</div>
      <div class="week-legend" aria-hidden="true">
        <span><i class="done"></i>Done</span>
        <span><i class="miss"></i>Missed</span>
        <span><i class="frozen"></i>Frozen</span>
        <span><i class="planned"></i>Planned</span>
      </div>
    </section>`;
  }

  function centerWeek() {
    const strip = $('#weekStrip');
    if (!strip) return;
    const on = strip.querySelector('.day.on');
    if (!on) return;
    const sr = strip.getBoundingClientRect();
    const br = on.getBoundingClientRect();
    strip.scrollLeft += br.left - sr.left - (strip.clientWidth - br.width) / 2;
  }

  function calMonthDate() {
    if (!S.calMonth) S.calMonth = S.date.slice(0, 7);
    const p = S.calMonth.split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, 1);
  }

  function calendarView() {
    const first = calMonthDate();
    const y = first.getFullYear();
    const m = first.getMonth();
    const pad = (first.getDay() + 6) % 7;
    const total = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < pad; i++) cells.push('<span class="cal-pad" aria-hidden="true"></span>');
    for (let d = 1; d <= total; d++) {
      const ds = iso(new Date(y, m, d));
      const st = dayStatus(ds);
      const n = tasksOn(ds).length;
      const cls = ['cal-day'];
      if (st) cls.push('s-' + st);
      if (ds === S.date) cls.push('on');
      if (ds === TODAY) cls.push('today');
      if (ds > TODAY) cls.push('future');
      const dots = n ? new Array(Math.min(n, 3)).fill('<i class="cd ' + (st || 'planned') + '"></i>').join('') : '';
      cells.push(`<button class="${cls.join(' ')}" data-cal-day="${ds}" aria-label="${longDate(ds)}"${ds === S.date ? ' aria-current="date"' : ''}>
        <span class="cnum">${d}</span><span class="cdots">${dots}</span>
      </button>`);
    }
    const sel = tasksOn(S.date);
    const rows = sel.length ? sel.map(t => `
      <li class="cal-task${t.done ? ' done' : ''}">
        <span class="cal-check${t.done ? ' on' : ''}">${t.done ? icon('check') : ''}</span>
        <span class="cal-tt" dir="auto">${esc(en(t.title))}</span>
      </li>`).join('') : '<li class="cal-empty">Nothing planned for this day.</li>';
    return `<header class="page-head cal-page-head">
      <div>
        <h1>Calendar</h1>
        <p class="head-sub">${longDate(S.date)}</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    <section class="block">
      <div class="cal-head">
        <button class="cal-arrow" data-cal="prev" aria-label="Previous month">${icon('back')}</button>
        <b class="cal-title">${MONTH_FULL[m]} ${y}</b>
        <button class="cal-arrow" data-cal="next" aria-label="Next month">${icon('chev')}</button>
      </div>
      <div class="cal-dow">${DOW1.map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cal-grid">${cells.join('')}</div>
    </section>
    <section class="block">
      <div class="block-head">
        <h2>Tasks</h2>
        <span class="count">${sel.filter(t => t.done).length} / ${sel.length}</span>
      </div>
      <ul class="cal-tasks">${rows}</ul>
    </section>`;
  }

  function shiftMonth(dir) {
    const d = parseISO(S.date);
    const t = new Date(d.getFullYear(), d.getMonth() + dir, 1);
    const dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    S.date = iso(new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), dim)));
    S.openMenu = null;
    S.openSubs = null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function wireWeekSwipe() {
    const strip = $('#weekStrip');
    if (!strip) return;
    let x0 = null, y0 = null;
    strip.addEventListener('touchstart', e => {
      const t = e.touches[0];
      if (!t) return;
      x0 = t.clientX; y0 = t.clientY;
    }, { passive: true });
    strip.addEventListener('touchend', e => {
      if (x0 == null) return;
      const t = e.changedTouches[0];
      if (!t) { x0 = null; return; }
      const dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) shiftMonth(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  function tasksView() {
    return tasksHead(S.date) + heroMarkup(S.date) + weekMarkup() + tasksMarkup(S.date);
  }

  /* ── apps ──────────────────────────────────────────────── */
  function appsView() {
    const all = sortedApps();
    const total = all.length;
    const interviews = all.filter(a => a.status === 'Interview').length;
    const last7 = all.filter(a => createdOf(a) >= Date.now() - 7 * 86400000).length;
    const filtered = S.appFilter === 'all' ? all : all.filter(a => a.status === S.appFilter);

    const trackNames = ['IT support', 'SOC / Cyber', 'Training'];
    const counts = { Other: 0 };
    trackNames.forEach(n => counts[n] = 0);
    all.forEach(a => {
      const tr = a.track ? TRACK_NAME(a.track) : trackOf(a.title);
      counts[tr] = (counts[tr] || 0) + 1;
    });
    const rows = [];
    trackNames.forEach((name, i) => {
      const n = counts[name] || 0;
      const pct = total ? Math.round(n / total * 100) : 0;
      const color = i === 0 ? 'var(--brand)' : i === 1 ? 'var(--indigo)' : 'var(--amber)';
      rows.push(`<div class="track"><span class="tname">${name}</span><span class="tbar"><i style="width:${pct}%;background:${color}"></i></span><span class="tpct">${pct}%</span></div>`);
    });
    if (counts.Other) {
      const pct = Math.round(counts.Other / total * 100);
      rows.push(`<div class="track"><span class="tname">Other</span><span class="tbar"><i style="width:${pct}%;background:var(--muted)"></i></span><span class="tpct">${pct}%</span></div>`);
    }

    const list = filtered.length ? `<div class="list-card"><div class="list-stack">` + filtered.map(a => {
      const k = statusKey(a.status);
      const tint = k === 'interview' ? ' amber' : k === 'rejected' ? ' coral' : k === 'submitted' ? ' indigo' : '';
      const initial = (a.title || '?').trim().charAt(0).toUpperCase() || '?';
      return `<button class="app-row" data-app="${esc(a.id)}">
        <span class="ini${tint}">${esc(initial)}</span>
        <span class="app-main">
          <b dir="auto">${esc(a.title)}</b>
          <small dir="auto">${esc(a.sub || 'No source')} · ${stamp(createdOf(a))}</small>
        </span>
        <span class="st st-${k || 'planned'}"><i></i>${esc(a.status || 'Planned')}</span>
      </button>`;
    }).join('') + `</div></div>`
      : emptyBlock('No applications here', 'Nothing matches this filter yet.', '', '');

    return pageHead('Applications', total ? `${total} logged · ${last7} this week` : 'The pipeline is open', 'app', 'Add application')
      + `<div class="tiles">
          <div class="tile tile-brand"><span class="tile-ico">${icon('apps')}</span><b>${total}</b><span class="tile-lbl">Total</span></div>
          <div class="tile tile-indigo"><span class="tile-ico">${icon('chat')}</span><b>${interviews}</b><span class="tile-lbl">Interviews</span></div>
          <div class="tile tile-amber"><span class="tile-ico">${icon('daily')}</span><b>${last7}</b><span class="tile-lbl">This week</span></div>
        </div>
        <section class="block">
          <div class="block-head"><h2>Tracks</h2><span class="meta">by role</span></div>
          <div class="card pad"><div class="tracks">${rows.join('')}</div></div>
        </section>
        <section class="block">
          <div class="block-head"><h2>Pipeline</h2><span class="meta">${filtered.length} of ${total}</span></div>
          ${railChips([{ value: 'all', label: 'All' }, { value: 'Planned', label: 'Planned' }, { value: 'Submitted', label: 'Submitted' }, { value: 'Interview', label: 'Interview' }, { value: 'Offer', label: 'Offer' }, { value: 'Rejected', label: 'Rejected' }], S.appFilter, 'filter')}
          ${list}
        </section>`;
  }

  /* ── courses ───────────────────────────────────────────── */
  function coursesView() {
    const all = sortedCourses();
    const total = all.length;
    const avg = total ? Math.round(all.reduce((a, c) => a + (Number(c.progress) || 0), 0) / total) : 0;
    const active = all.filter(c => (Number(c.progress) || 0) > 0 && (Number(c.progress) || 0) < 100).length;
    const list = S.courseFilter === 'all' ? all : all.filter(c => (c.type || 'video') === S.courseFilter);
    const featured = S.courseFilter === 'all' ? all.find(c => { const p = Number(c.progress) || 0; return p > 0 && p < 100; }) : null;

    const featureMarkup = featured ? `<button class="continue" data-course="${esc(featured.id)}">
      <span class="continue-top">
        <span class="continue-ico">${icon('book')}</span>
        <span class="continue-kn">Pick up where you left off</span>
        <span class="continue-pct">${Math.max(0, Math.min(100, Number(featured.progress) || 0))}%</span>
      </span>
      <b dir="auto">${esc(featured.title)}</b>
      ${featured.sub ? `<span class="continue-sub" dir="auto">${esc(featured.sub)}</span>` : ''}
      <span class="continue-bar"><i style="width:${Math.max(0, Math.min(100, Number(featured.progress) || 0))}%"></i></span>
    </button>` : '';

    const listMarkup = list.length ? `<div class="list-card"><div class="list-stack">` + list.map(c => {
      const type = c.type || 'video';
      const p = Math.max(0, Math.min(100, Number(c.progress) || 0));
      return `<button class="course-row" data-course="${esc(c.id)}">
        <span class="type-ico ${type}">${icon(type === 'book' ? 'book' : type === 'path' ? 'path' : 'video')}</span>
        <span class="cbody">
          <b dir="auto">${esc(c.title)}</b>
          ${c.sub ? `<small dir="auto">${esc(c.sub)}</small>` : ''}
          <span class="bar"><i style="width:${p}%"></i></span>
        </span>
        <span class="cpct">${p}%</span>
        <span class="cchev">${icon('chev')}</span>
      </button>`;
    }).join('') + `</div></div>`
      : emptyBlock(total ? 'Nothing in this shelf' : 'The shelf is empty',
          total ? 'No courses of this type yet.' : 'Add the first course you are working through.',
          total ? '' : 'Add course', total ? '' : 'course');

    return pageHead('Courses', total ? `${active} in progress · ${avg}% average` : 'Books, videos, and paths', 'course', 'Add course')
      + featureMarkup
      + (total ? `<div class="pills-wrap">${railChips([{ value: 'all', label: 'All' }, { value: 'video', label: 'Videos' }, { value: 'book', label: 'Books' }, { value: 'path', label: 'Paths' }], S.courseFilter, 'ctype')}</div>` : '')
      + listMarkup;
  }

  /* ── drafts ────────────────────────────────────────────── */
  function draftsView() {
    const all = sortedDrafts();
    const total = all.length;
    const filtered = S.draftCat === 'all' ? all : all.filter(d => d.cat === S.draftCat);

    const grid = filtered.length ? `<div class="drafts-grid">` + filtered.map(d => {
      const initial = (d.name || '·').trim().charAt(0).toUpperCase() || '·';
      return `<button class="draft" data-draft="${esc(d.id)}">
        <span class="draft-thumb ${catClass(d.cat)}">
          ${d.src ? `<img src="${esc(d.src)}" alt="">` : `<span class="init">${esc(initial)}</span>`}
          <span class="draft-cat">${esc(d.cat || 'Ideas')}</span>
        </span>
        <span class="draft-body">
          <span class="draft-name" dir="auto">${esc(en(d.name) || 'Untitled')}</span>
          <span class="draft-meta">${stamp(d.at)}</span>
        </span>
      </button>`;
    }).join('') + `</div>`
      : emptyBlock(total ? 'Nothing in this folder' : 'No drafts yet',
          total ? 'Try another category.' : 'Save links, photos, and things to buy later.',
          total ? '' : 'Save draft', total ? '' : 'draft');

    return pageHead('Drafts', total ? `${total} saved` : 'For later, ideas, and course links', 'draft', 'Save draft')
      + railChips([{ value: 'all', label: 'All' }, ...DRAFT_CATS.map(c => ({ value: c, label: c }))], S.draftCat, 'cat')
      + `<div class="drafts-wrap">${grid}</div>`;
  }

  /* ── daily ─────────────────────────────────────────────── */
  function dailyView() {
    const all = dailyItems();
    const total = all.length;
    const feature = all[0];
    const earlier = all.slice(1);

    if (!total) {
      return pageHead('Daily', 'One note a day', 'daily', 'Add note')
        + emptyBlock('No notes yet', 'Write the first thing worth keeping.', 'Add note', 'daily');
    }

    const featureMarkup = `<button class="daily-feature" data-daily="${esc(feature.id)}">
      <span class="df-date">${esc(feature.time || stamp(createdOf(feature)))}</span>
      <h3 dir="auto">${esc(en(feature.title))}</h3>
      ${feature.sub ? `<p dir="auto">${esc(feature.sub)}</p>` : ''}
      <span class="df-cta">Read note ${icon('chev')}</span>
    </button>`;

    const earlierMarkup = earlier.length ? `<section class="block">
      <div class="block-head"><h2>Earlier</h2><span class="meta">${earlier.length} note${earlier.length === 1 ? '' : 's'}</span></div>
      <div class="list-card"><div class="list-stack">
        ${earlier.map(it => `<button class="daily-row" data-daily="${esc(it.id)}">
          <span class="d-date">${esc(it.time || stamp(createdOf(it)))}</span>
          <span class="dmain"><b dir="auto">${esc(en(it.title))}</b>${it.sub ? `<small dir="auto">${esc(it.sub)}</small>` : ''}</span>
          <span class="dchev">${icon('chev')}</span>
        </button>`).join('')}
      </div></div>
    </section>` : '';

    return pageHead('Daily', `${total} note${total === 1 ? '' : 's'} · newest first`, 'daily', 'Add note')
      + featureMarkup
      + earlierMarkup;
  }

  /* ── profile / settings ────────────────────────────────── */
  function profileName() {
    const fromPrefs = (prefs.name || '').trim();
    if (fromPrefs) return fromPrefs;
    const fromStore = store && store.settings && typeof store.settings.name === 'string'
      ? store.settings.name.trim() : '';
    if (fromStore) return fromStore;
    return 'Yousef';
  }

  function focusByDay() {
    const map = {};
    (store.sessions || []).forEach(s => {
      const d = dayOf(s.date);
      if (!d) return;
      const secs = sessionSecs(s);
      if (secs <= 0) return;
      map[d] = (map[d] || 0) + secs;
    });
    return map;
  }

  const fmtDur = secs => {
    const m = Math.round(secs / 60);
    if (m < 60) return m + 'm';
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? h + 'h ' + r + 'm' : h + 'h';
  };

  function heatGrid(weeks, metric) {
    const today = parseISO(TODAY);
    const dow = (today.getDay() + 6) % 7;
    const end = addDays(today, 6 - dow);
    const start = addDays(end, -(weeks * 7 - 1));
    const byDay = focusByDay();
    const cells = [];
    let max = 0;
    for (let i = 0; i < weeks * 7; i++) {
      const d = addDays(start, i);
      const ds = iso(d);
      let v = -1;
      if (ds <= TODAY) {
        if (metric === 'focus') v = Math.round((byDay[ds] || 0) / 60);
        else if (metric === 'study') v = tasksOn(ds).filter(t => t.done && t.tag && t.tag !== 'General').length;
        else v = tasksOn(ds).filter(t => t.done).length;
        if (v > max) max = v;
      }
      cells.push({ ds, v });
    }
    const lvlOf = v => {
      if (v < 0) return 'x';
      if (!v) return 0;
      if (max <= 0) return 1;
      if (v <= max * 0.25) return 1;
      if (v <= max * 0.5) return 2;
      if (v <= max * 0.8) return 3;
      return 4;
    };
    const cols = [];
    const months = [];
    let lastMonth = -1;
    for (let w = 0; w < weeks; w++) {
      const first = parseISO(cells[w * 7].ds);
      if (first.getMonth() !== lastMonth) {
        lastMonth = first.getMonth();
        months.push({ w, label: MONTH[lastMonth] });
      }
      const col = [];
      for (let k = 0; k < 7; k++) {
        const c = cells[w * 7 + k];
        col.push(`<span class="hm-c l${lvlOf(c.v)}" title="${c.ds}${c.v > 0 ? ' · ' + c.v : ''}"></span>`);
      }
      cols.push(`<span class="hm-w">${col.join('')}</span>`);
    }
    const monthRow = `<div class="hm-months">${months.map(m => `<span style="left:${(m.w / weeks) * 100}%">${m.label}</span>`).join('')}</div>`;
    return { grid: `<div class="hm-scroll"><div class="hm">${cols.join('')}</div>${monthRow}</div>`, months };
  }

  function profileView() {
    const name = profileName();
    const tagline = (prefs.tagline || '').trim() || 'One line about you';
    const byDay = focusByDay();
    const days = Object.keys(byDay);
    const totalSecs = days.reduce((a, d) => a + byDay[d], 0);
    const bestSecs = days.reduce((a, d) => Math.max(a, byDay[d]), 0);
    const doneTasks = store.tasks.filter(t => t.done).length;
    const st = streak();
    const metric = S.pm || 'focus';
    const hg = heatGrid(22, metric);
    const w = weekTotals();
    const bars = weekBars(byDay);
    const metricLabel = metric === 'focus' ? fmtDur(totalSecs) : metric === 'study'
      ? store.tasks.filter(t => t.done && t.tag && t.tag !== 'General').length
      : doneTasks;
    const metricName = metric === 'focus' ? 'Focused' : metric === 'study' ? 'Study tasks' : 'Tasks done';
    const ach = achievementsData();
    const courseRows = courses().filter(c => (Number(c.progress) || 0) < 100).slice(0, 6);
    const appCount = n => apps().filter(a => statusKey(a.status) === n).length;
    const about = prefs.about || {};
    const aboutRow = (key, label, val) => `<button class="ab-row" data-edit="${key}">
      <span class="ab-lbl">${esc(label)}</span>
      <span class="ab-val" dir="auto">${esc(val || 'Add')}</span>
      ${icon('chev')}
    </button>`;
    const breakdown = courseMinutes(7);

    return `
    <header class="page-head">
      <div><h1>Profile</h1></div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>

    <section class="pr-head">
      <span class="avatar avatar-duck" aria-hidden="true"><img src="assets/duck/duck-tired.webp" alt=""></span>
      <div class="pr-id">
        <h2 class="hand" data-edit="name" role="button" tabindex="0" dir="auto">${esc(name)}</h2>
        <p data-edit="tagline" role="button" tabindex="0" dir="auto">${esc(tagline)}</p>
        <small>${st ? st + ' day streak' : 'no streak yet'}</small>
      </div>
    </section>

    <div class="g4">
      <div class="g4-cell"><b>${st} ${st === 1 ? 'day' : 'days'}</b><span>Current streak</span></div>
      <div class="g4-cell"><b>${fmtDur(totalSecs)}</b><span>Total focus time</span></div>
      <div class="g4-cell"><b>${doneTasks}</b><span>Tasks completed</span></div>
      <div class="g4-cell"><b>${bestSecs ? fmtDur(bestSecs) : '0m'}</b><span>Best focus day</span></div>
    </div>

    <div class="sec"><span class="sec-n">01</span>Activity</div>
    <div class="act-card">
      <div class="act-top">
        <h3>Daily activity</h3>
        <div class="seg" role="tablist" aria-label="Activity metric">
          ${['tasks', 'focus', 'study'].map(m => `<button class="seg-btn${metric === m ? ' on' : ''}" data-pm="${m}" role="tab" aria-selected="${metric === m}">${m === 'tasks' ? 'Tasks' : m === 'focus' ? 'Focus' : 'Study'}</button>`).join('')}
        </div>
      </div>
      ${hg.grid}
      <div class="act-foot">
        <span>Last 22 weeks</span>
        <span class="hm-legend">Less <i class="hm-c l0"></i><i class="hm-c l1"></i><i class="hm-c l2"></i><i class="hm-c l3"></i><i class="hm-c l4"></i> More</span>
      </div>
      <div class="act-row">
        <div><b>${metricLabel}</b><span>${metricName}</span></div>
        <div><b>${days.length}</b><span>Active days</span></div>
        <div><b>${st}</b><span>Streak now</span></div>
      </div>
    </div>

    <div class="sec"><span class="sec-n">02</span>Focus this week</div>
    <div class="week-card">
      <b>${fmtDur(w.secs)}</b>
      <span>this week</span>
      <p>${w.best ? 'Best ' + DOW[parseISO(w.bestAt).getDay()] + ' · ' + fmtDur(w.best) : 'No focus logged this week yet. One session and the week starts filling in.'}</p>
      ${bars.markup}
    </div>

    <div class="block">
      <div class="block-head"><h2>Last 7 days by course and task</h2></div>
      <div class="card pad">
        ${breakdown.length ? `<div class="brk">${breakdown.map(([label, secs]) => `
          <div class="brk-row">
            <span class="brk-lbl" dir="auto">${esc(label)}</span>
            <span class="brk-bar"><i style="width:${Math.round(secs / breakdown[0][1] * 100)}%"></i></span>
            <span class="brk-val">${fmtDur(secs)}</span>
          </div>`).join('')}</div>`
          : '<p class="muted-note">Nothing logged in the last 7 days.</p>'}
      </div>
    </div>

    <div class="ghost-row">
      <button class="btn-ghost" data-act="log-session">Log a session by hand</button>
      <button class="btn-ghost" data-nav="history">Session history</button>
    </div>

    <div class="sec"><span class="sec-n">03</span>Achievements <span class="sec-count">${ach.got.length}/${ach.list.length}</span></div>
    <div class="ach-card">
      <div class="ach-badge">${icon('flame')}</div>
      <div class="ach-main">
        <b>${ach.next ? 'Next: ' + esc(ach.next.name) : 'Every badge earned'}</b>
        <small>${ach.next ? Math.min(ach.next.have, ach.next.need) + ' / ' + ach.next.need + ' ' + esc(ach.next.unit) : ach.list.length + ' of ' + ach.list.length}</small>
        <span class="ach-bar"><i style="width:${ach.next ? Math.min(100, Math.round(ach.next.have / ach.next.need * 100)) : 100}%"></i></span>
      </div>
      <button class="mini-save" data-nav="achievements">See all</button>
    </div>
    <button class="week-link" data-nav="review">
      <span class="srl-ico">${icon('cal')}</span>
      <span class="srl-txt"><b>Weekly review</b><small>Your week in hours, with a card to share</small></span>
      <span class="srl-chev">${icon('chev')}</span>
    </button>

    <div class="sec"><span class="sec-n">04</span>Courses in progress</div>
    ${courseRows.length ? `<div class="list-card"><div class="list-stack">${courseRows.map(c => {
      const pc = Math.max(0, Math.min(100, Number(c.progress) || 0));
      return `<button class="course-prog" data-course="${esc(c.id)}">
        <span class="cp-ring" style="--p:${pc}%"><b>${pc}</b></span>
        <span class="cp-name" dir="auto">${esc(en(c.title))}</span>
        ${icon('chev')}
      </button>`;
    }).join('')}</div></div>` : '<p class="muted-note">No courses in progress.</p>'}

    <div class="sec"><span class="sec-n">05</span>Applications</div>
    <div class="app3">
      <div><b>${appCount('submitted') + appCount('applied') + appCount('planned')}</b><span>Applied</span></div>
      <div><b>${appCount('interview')}</b><span>Interview</span></div>
      <div><b>${appCount('offer')}</b><span>Offer</span></div>
    </div>

    <div class="sec"><span class="sec-n">06</span>About me</div>
    <div class="list-card"><div class="list-stack">
      ${aboutRow('email', 'Email', about.email)}
      ${aboutRow('location', 'Location', about.location)}
      ${aboutRow('role', 'Target role', about.role)}
      ${aboutRow('linkedin', 'LinkedIn', about.linkedin)}
      ${aboutRow('github', 'GitHub', about.github)}
    </div></div>

    <button class="set-row-link" data-nav="settings">
      <span class="srl-ico">${icon('gear')}</span>
      <span class="srl-txt"><b>Settings</b><small>Appearance, focus, reminders, data</small></span>
      <span class="srl-chev">${icon('chev')}</span>
    </button>

    <p class="profile-note">Your data stays on this device.</p>`;
  }

  function achievementsData() {
    const byDay = focusByDay();
    const dayKeys = Object.keys(byDay);
    const total = dayKeys.reduce((a, d) => a + byDay[d], 0);
    const sessions = (store.sessions || []).length;
    const done = store.tasks.filter(t => t.done).length;
    const st = streak();
    const list = [
      { id: 'first', name: 'First session', have: sessions, need: 1, unit: 'sessions' },
      { id: 'ten', name: 'Ten sessions', have: sessions, need: 10, unit: 'sessions' },
      { id: 'hour', name: 'One hour focused', have: Math.round(total / 60), need: 60, unit: 'min' },
      { id: 'fiveh', name: 'Five hours focused', have: Math.round(total / 60), need: 300, unit: 'min' },
      { id: 'streak3', name: 'Three-day streak', have: st, need: 3, unit: 'days' },
      { id: 'streak7', name: 'A full week streak', have: st, need: 7, unit: 'days' },
      { id: 'tenTasks', name: 'Ten tasks done', have: done, need: 10, unit: 'tasks' },
      { id: 'apps25', name: '25 applications', have: apps().length, need: 25, unit: 'apps' }
    ].map(a => Object.assign(a, { got: a.have >= a.need }));
    return { list, got: list.filter(a => a.got), next: list.find(a => !a.got) || null };
  }

  function weekBars(byDay) {
    const start = addDays(parseISO(TODAY), -((parseISO(TODAY).getDay() + 6) % 7));
    const vals = [];
    let max = 0;
    for (let i = 0; i < 7; i++) {
      const ds = iso(addDays(start, i));
      const v = byDay[ds] || 0;
      if (v > max) max = v;
      vals.push({ ds, v, letter: DOW1[i] });
    }
    const any = max > 0;
    return {
      any,
      markup: `<div class="wbars">${vals.map(x => {
        const h = any ? Math.max(4, Math.round((x.v / max) * 54)) : 4;
        const today = x.ds === TODAY ? ' today' : '';
        return `<span class="wbar${today}${x.v ? ' has' : ''}"><i style="height:${h}px"></i><b>${x.letter}</b></span>`;
      }).join('')}</div>`
    };
  }

  function weekTotals() {
    const byDay = focusByDay();
    const start = addDays(parseISO(TODAY), -((parseISO(TODAY).getDay() + 6) % 7));
    let secs = 0, best = 0, bestAt = '';
    for (let i = 0; i < 7; i++) {
      const ds = iso(addDays(start, i));
      const v = byDay[ds] || 0;
      secs += v;
      if (v > best) { best = v; bestAt = ds; }
    }
    return { secs, best, bestAt, byDay };
  }

  function courseMinutes(days) {
    const out = {};
    const from = iso(addDays(parseISO(TODAY), -(days - 1)));
    (store.sessions || []).forEach(x => {
      const d = dayOf(x.date);
      if (!d || d < from) return;
      const secs = sessionSecs(x);
      if (secs <= 0) return;
      let label = 'Free focus';
      const t = x.taskId ? store.tasks.find(k => k.id === x.taskId) : null;
      if (t) label = t.tag && t.tag !== 'General' ? t.tag + ' · ' + en(t.title) : en(t.title);
      else if (x.courseId) {
        const c = courses().find(k => k.id === x.courseId);
        if (c) label = c.title;
      }
      out[label] = (out[label] || 0) + secs;
    });
    return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }

  function achievementsView() {
    const a = achievementsData();
    return `
    <header class="page-head">
      <div>
        <h1>Achievements</h1>
        <p class="head-sub">${a.got.length} of ${a.list.length} earned</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    <div class="badge-grid">
      ${a.list.map(x => `<div class="badge${x.got ? ' got' : ''}">
        <span class="badge-dot">${x.got ? icon('check') : icon('flame')}</span>
        <b>${esc(x.name)}</b>
        <small>${Math.min(x.have, x.need)} / ${x.need} ${esc(x.unit)}</small>
      </div>`).join('')}
    </div>`;
  }

  function historyView() {
    const list = (store.sessions || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return `
    <header class="page-head">
      <div>
        <h1>Session history</h1>
        <p class="head-sub">${list.length} session${list.length === 1 ? '' : 's'}</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    ${list.length ? `<div class="list-card"><div class="list-stack">${list.map(x => {
      const t = x.taskId ? store.tasks.find(k => k.id === x.taskId) : null;
      return `<div class="hist-row">
        <span class="h-date">${esc(shortDate(dayOf(x.date) || TODAY))}</span>
        <span class="h-main"><b dir="auto">${esc(t ? en(t.title) : 'Free focus')}</b><small>${x.manual ? 'Logged by hand' : 'Timer'}</small></span>
        <span class="h-dur">${fmtDur(sessionSecs(x))}</span>
      </div>`;
    }).join('')}</div></div>`
      : emptyBlock('No sessions yet', 'Run the timer once and it lands here.', '', '')}`;
  }

  function reviewView() {
    const w = weekTotals();
    const done = store.tasks.filter(t => t.done && t.doneDate && t.doneDate >= iso(addDays(parseISO(TODAY), -6))).length;
    const sessions = (store.sessions || []).filter(x => dayOf(x.date) >= iso(addDays(parseISO(TODAY), -6))).length;
    const text = 'This week: ' + fmtDur(w.secs) + ' focused across ' + sessions + ' session' + (sessions === 1 ? '' : 's') +
      ', ' + done + ' task' + (done === 1 ? '' : 's') + ' done — where i’m at.';
    return `
    <header class="page-head">
      <div>
        <h1>Weekly review</h1>
        <p class="head-sub">your week in hours</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    <div class="week-card">
      <b>${fmtDur(w.secs)}</b>
      <span>focused this week</span>
      <p>${sessions} session${sessions === 1 ? '' : 's'} · ${done} task${done === 1 ? '' : 's'} done</p>
      ${weekBars(w.byDay).markup}
    </div>
    <button class="btn-main" data-act="share-week">Share the week</button>
    <p class="profile-note">${esc(text)}</p>`;
  }

  function notifState() {
    if (!('Notification' in window)) return 'Not available in this browser';
    if (Notification.permission === 'granted') return 'On for this device';
    if (Notification.permission === 'denied') return 'Blocked in Chrome settings';
    return 'Off · tap to allow';
  }

  function settingsView() {
    const name = (prefs.name || '').trim() || profileName();
    const st = store.settings || (store.settings = {});
    const num = (k, d) => Number(st[k]) || d;
    const goal = num('dayGoalMin', 120);
    const block = num('goalMin', 45);
    const shortB = num('shortBreakMin', 5);
    const longB = num('longBreakMin', 15);
    const dayStart = num('dayStartHour', 0);
    const look = st.focusTheme === 'rings' || st.focusTheme === 'plain' ? 'rings' : 'duck';
    const dark = prefs.theme === 'dark';
    const chip = (attr, key, val, cur, label) => `<button class="s-chip${String(cur) === String(val) ? ' on' : ''}" ${attr}="${key}" data-val="${val}">${label}</button>`;
    const freezesLeft = freezes();
    const lastBackup = prefs.lastBackup ? shortDate(prefs.lastBackup) : 'never';

    return `
    <header class="page-head">
      <div><h1>Settings</h1></div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>

    <div class="sec"><span class="sec-n">01</span>Appearance</div>
    <div class="set-card">
      <div class="set-line">
        <span class="set-lbl">Focus length</span>
        <span class="set-num"><input type="number" inputmode="numeric" min="5" max="180" step="5" value="${block}" data-num="goalMin"><i>min</i></span>
      </div>
      <div class="set-line">
        <span class="set-lbl">Streak freezes</span>
        <span class="set-val">${freezesLeft} left</span>
      </div>
      <p class="set-hint">A missed day spends one instead of breaking your streak. One is earned every 5 days, up to 3.</p>
      <button class="set-toggle" data-pref="theme" role="switch" aria-checked="${dark}">
        <span class="set-txt"><b>Light mode</b><small>${dark ? 'Off · deep pine' : 'On · cream mint'}</small></span>
        <span class="switch${dark ? '' : ' on'}" aria-hidden="true"><i></i></span>
      </button>
      <div class="set-sub">Font</div>
      <div class="set-chips">${chip('data-pref', 'font', 'hand', prefs.font, 'Hand')}${chip('data-pref', 'font', 'clean', prefs.font, 'Clean')}${chip('data-pref', 'font', 'plain', prefs.font, 'Plain')}</div>
      <div class="set-sub">Text size</div>
      <div class="set-chips">${chip('data-pref', 'textSize', 's', prefs.textSize, 'S')}${chip('data-pref', 'textSize', 'm', prefs.textSize, 'M')}${chip('data-pref', 'textSize', 'l', prefs.textSize, 'L')}</div>
      <div class="set-sub">Default focus look</div>
      <div class="set-chips">${chip('data-cfg', 'focusTheme', 'duck', look, 'Duck')}${chip('data-cfg', 'focusTheme', 'rings', look, 'Rings')}</div>
      <button class="set-toggle" data-pref="motion" role="switch" aria-checked="${prefs.motion}">
        <span class="set-txt"><b>Reduce motion</b><small>${prefs.motion ? 'On · calm' : 'Off · duck moves'}</small></span>
        <span class="switch${prefs.motion ? ' on' : ''}" aria-hidden="true"><i></i></span>
      </button>
    </div>

    <div class="sec"><span class="sec-n">02</span>Focus</div>
    <div class="set-card">
      <div class="set-sub">Day starts</div>
      <div class="set-chips">${chip('data-cfg', 'dayStartHour', 0, dayStart, 'Midnight')}${chip('data-cfg', 'dayStartHour', 6, dayStart, '6 AM')}</div>
      <p class="set-hint">When the new day begins for minutes, sessions and streak.</p>
      <div class="set-line">
        <span class="set-lbl">Daily goal</span>
        <span class="set-num"><input type="number" inputmode="numeric" min="10" max="720" step="10" value="${goal}" data-num="dayGoalMin"><i>min</i></span>
      </div>
      <div class="set-line">
        <span class="set-lbl">Short break</span>
        <span class="set-num"><input type="number" inputmode="numeric" min="1" max="30" step="1" value="${shortB}" data-num="shortBreakMin"><i>min</i></span>
      </div>
      <div class="set-line">
        <span class="set-lbl">Long break</span>
        <span class="set-num"><input type="number" inputmode="numeric" min="5" max="60" step="5" value="${longB}" data-num="longBreakMin"><i>min</i></span>
      </div>
      <button class="set-toggle" data-cfg="alarmOn" data-val="${st.alarmOn ? 0 : 1}" role="switch" aria-checked="${!!st.alarmOn}">
        <span class="set-txt"><b>Session alarm</b><small>${st.alarmOn ? 'On · a ping when the block ends' : 'Off'}</small></span>
        <span class="switch${st.alarmOn ? ' on' : ''}" aria-hidden="true"><i></i></span>
      </button>
    </div>

    <div class="sec"><span class="sec-n">03</span>Reminders</div>
    <div class="set-card">
      <div class="set-line">
        <span class="set-lbl">Push notifications</span>
        <span class="set-val">${esc(notifState())}</span>
      </div>
      <div class="ghost-row tight">
        <button class="btn-ghost" data-act="push">${('Notification' in window) && Notification.permission === 'granted' ? 'Notifications on' : 'Allow notifications'}</button>
        <button class="btn-ghost" data-act="test-notif">Send a test notification</button>
      </div>
      <div class="set-line">
        <span class="set-lbl">Evening reminder</span>
        <span class="set-num"><input type="time" value="${esc(st.eveningAt || '20:00')}" data-time="eveningAt"></span>
      </div>
      <p class="set-hint">A nudge at that time on days with nothing logged yet.</p>
    </div>

    <div class="sec"><span class="sec-n">04</span>Data</div>
    <div class="set-card">
      <button class="set-act" data-act="export">Export a backup</button>
      <button class="set-act" data-act="restore">Restore from backup</button>
      <input type="file" id="restoreFile" accept="application/json,.json" hidden>
      <div class="set-line"><span class="set-lbl">Last backup</span><span class="set-val">${esc(lastBackup)}</span></div>
      <button class="set-act danger" data-act="reset">Replace everything</button>
      <p class="set-hint">Replace clears Flow's own copy and re-copies from your live app. Nothing is deleted from your other app.</p>
      <div class="set-counts">
        <span><b>${store.tasks.length}</b>Tasks</span>
        <span><b>${(store.sessions || []).length}</b>Sessions</span>
        <span><b>${courses().length}</b>Courses</span>
        <span><b>${apps().length}</b>Applications</span>
        <span><b>${drafts().length}</b>Saved items</span>
      </div>
    </div>

    <div class="sec"><span class="sec-n">05</span>About</div>
    <div class="set-card">
      <div class="set-line"><span class="set-lbl">Version</span><span class="set-val">Flow 0.4</span></div>
      <div class="set-line"><span class="set-lbl">Store</span><span class="set-val">${real ? (storeSource === 'derived' ? 'copied from your live app' : 'on this device') : 'preview data'}</span></div>
    </div>

    <p class="set-about">Flow · Where I'm At</p>`;
  }

  function saveName() {
    const input = $('#setName');
    if (!input) return;
    const name = input.value.trim().replace(/\s+/g, ' ').slice(0, 24);
    prefs.name = name;
    savePrefs();
    render();
    toast(name ? 'Name saved' : 'Name cleared');
  }

  function setGoal(n) {
    if (!n) return;
    store.settings = store.settings || {};
    store.settings.dayGoalMin = n;
    save();
    render();
  }

  function toggleTheme() {
    prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
    savePrefs();
    applyTheme();
    render();
    toast(prefs.theme === 'dark' ? 'Dark mode on' : 'Light mode on');
  }

  /* ── viewer ────────────────────────────────────────────── */
  function viewerMarkup() {
    if (!S.viewer) return '';
    if (S.viewer.kind === 'daily') {
      const it = dailyItems().find(x => x.id === S.viewer.id);
      if (!it) return '';
      const paras = dailyParagraphs(it);
      return `
      <div class="viewer-top">
        <button class="vbtn" data-vact="close" aria-label="Back">${icon('back')}</button>
        <span class="vlabel">Daily note</span>
        <button class="vpill" data-vact="edit-daily">Edit</button>
      </div>
      <div class="viewer-body">
        <span class="viewer-date">${esc(it.time || stamp(createdOf(it)))}</span>
        <h1 class="viewer-title" id="viewerTitle" dir="auto">${esc(en(it.title))}</h1>
        ${it.sub ? `<p class="viewer-lede" dir="auto">${esc(it.sub)}</p>` : ''}
        ${paras.length ? `<div class="viewer-text">${paras.map(p => `<p dir="auto">${esc(p)}</p>`).join('')}</div>` : ''}
        <div class="viewer-foot"><button class="btn-danger" data-vact="del-daily">Delete note</button></div>
      </div>`;
    }
    if (S.viewer.kind === 'draft') {
      const d = drafts().find(x => x.id === S.viewer.id);
      if (!d) return '';
      return `
      <div class="viewer-top">
        <button class="vbtn" data-vact="close" aria-label="Back">${icon('back')}</button>
        <span class="vlabel">Draft</span>
        <button class="vpill" data-vact="edit-draft">Edit</button>
      </div>
      <div class="viewer-body">
        ${d.src ? `<figure class="viewer-photo"><img src="${esc(d.src)}" alt=""></figure>`
          : `<div class="viewer-blank ${catClass(d.cat)}" aria-hidden="true"><span>${esc((d.name || '·').trim().charAt(0).toUpperCase() || '·')}</span></div>`}
        <span class="viewer-date">${esc(d.cat || 'Draft')} · ${stamp(d.at)}</span>
        <h1 class="viewer-title" id="viewerTitle" dir="auto">${esc(en(d.name) || 'Untitled')}</h1>
        ${safeLink(d.link) ? `<a class="vlink" href="${esc(safeLink(d.link))}" target="_blank" rel="noopener">${icon('link')}${esc(hostOf(d.link))}</a>` : ''}
        <div class="viewer-foot"><button class="btn-danger" data-vact="del-draft">Delete draft</button></div>
      </div>`;
    }
    return '';
  }

  function renderViewer() {
    const v = $('#viewer');
    if (!S.viewer) {
      v.hidden = true;
      v.innerHTML = '';
    } else {
      v.hidden = false;
      v.innerHTML = viewerMarkup();
      v.scrollTop = 0;
    }
    lockScroll();
  }

  function openViewer(kind, id) {
    S.viewer = { kind, id };
    renderViewer();
  }

  function closeViewer() {
    S.viewer = null;
    renderViewer();
  }

  /* ── focus mode ────────────────────────────────────────── */
  function remainingMs() {
    if (!running) return 0;
    return running.paused ? Math.max(0, running.pauseLeft) : Math.max(0, running.endsAt - Date.now());
  }

  function focusTaskRecord() {
    const id = running ? running.taskId : S.focusInfo && S.focusInfo.taskId;
    return id ? (store.tasks || []).find(t => t.id === id) : null;
  }

  function focusMarkup() {
    const task = focusTaskRecord();
    const done = S.focusDone;
    const total = done ? ((S.focusInfo && S.focusInfo.total) || SESSION_MIN * 60000)
      : running ? running.total : SESSION_MIN * 60000;
    const left = done ? 0 : running ? remainingMs() : total;
    const pct = total ? Math.max(0, Math.min(100, (total - left) / total * 100)) : 0;
    const mins = done ? Math.round((S.focusInfo && S.focusInfo.mins) || 0) : Math.ceil(left / 60000);
    const paused = !!(running && running.paused);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sparks = [[9, 42, 5, '0s'], [17, 62, 4, '1.6s'], [27, 30, 6, '3.1s'], [72, 36, 5, '.8s'], [81, 58, 4, '2.4s'], [64, 24, 4, '4.2s'], [46, 18, 5, '2.9s']]
      .map(([l, t, s, d]) => `<span class="focus-spark" style="left:${l}%;top:${t}%;width:${s}px;height:${s}px;animation-delay:${d}"></span>`).join('');
    const duck = (reduce || done)
      ? `<img class="focus-poster" src="assets/duck/duck-tired.webp" alt="Duck ${done ? 'done for today' : 'studying at a desk'}">`
      : `<video class="focus-video" autoplay muted loop playsinline preload="metadata" poster="assets/duck/duck-tired.webp" aria-label="Duck studying at a desk">
          <source src="assets/duck/duck-loop-light.webm" type="video/webm">
          <source src="assets/duck/duck-loop-light.mp4" type="video/mp4">
        </video>`;
    const whisper = done ? 'done for today.'
      : paused ? 'the duck is taking a breath.'
      : 'the duck is studying too.';
    const subs = (task && task.subs) || [];
    const subsMarkup = subs.length ? `<div class="fsubs">${subs.map(s => `
      <div class="fsub${s.done ? ' done' : ''}">
        <button class="subcheck" data-fact="sub" data-sub="${esc(s.id)}" aria-pressed="${s.done}" aria-label="${s.done ? 'Mark step not done' : 'Mark step done'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg>
        </button>
        <span class="fsub-t" dir="auto">${esc(en(s.title))}</span>
      </div>`).join('')}</div>` : '';
    const title = done ? 'Finally done.'
      : task ? task.title : 'One thing at a time.';
    const kicker = done ? 'Session logged'
      : task ? 'Working on' : 'Free focus';
    const live = done ? 'done' : paused ? 'paused' : 'live';
    const controls = done
      ? `<button class="focus-primary" data-fact="again">${icon('play')}<span>Another ${SESSION_MIN} min</span></button>`
      : `<button class="focus-primary" data-fact="toggle" id="focusPause">${icon(paused ? 'play' : 'pause')}<span>${paused ? 'Resume' : 'Pause'}</span></button>
         <button class="focus-secondary" data-fact="plus5">+5 min</button>`;

    return `
    <div class="focus-shell">
      <header class="focus-top">
        <button class="fclose" data-fact="close" aria-label="Close focus">${icon('x')}</button>
        <span class="focus-mode"><i></i>FOCUS MODE</span>
        <span class="focus-live ${live}">${live}</span>
        ${done ? '' : `<button class="fshare" data-fact="share" aria-label="Share this session">${icon('share')}</button>`}
      </header>

      <section class="focus-stage">
        <button type="button" class="focus-duck" data-fact="duck" aria-label="Tap the duck for a little encouragement">
          ${sparks}
          <span class="duck-media">${duck}</span>
          <span class="duck-tap" aria-hidden="true">tap me</span>
          <span class="focus-whisper" id="focusWhisper">${whisper}</span>
        </button>
      </section>

      <div class="focus-time">
        <b class="focus-clock" id="focusClock">${done ? mins + '<small>m</small>' : clock(left)}</b>
        <span class="focus-cap" id="focusCap">${done ? 'logged today' : paused ? 'paused' : 'left in this block'}</span>
      </div>
      <div class="focus-progress"><i id="focusBar" style="width:${pct}%"></i></div>

      <div class="focus-task">
        <span class="focus-kicker">${kicker}</span>
        <h2 id="focusTitle" class="${done || !task ? 'hand' : ''}" dir="auto">${esc(en(title))}</h2>
      </div>

      ${subsMarkup}

      <div class="focus-controls">${controls}</div>
      <button class="focus-end" data-fact="${done ? 'close' : 'end'}">${done ? 'Back to tasks' : 'End session'}</button>
      <p class="focus-foot">${done ? mins + ' min in the bank.' : paused ? 'breathe. then back.' : 'stay with it.'}</p>
      ${done ? `<button class="focus-share" data-fact="share">${icon('share')}<span>Share this win</span></button>` : ''}
    </div>`;
  }

  function renderFocus() {
    const el = $('#focusv');
    if (!el) return;
    if (!S.focusOpen || (!running && !S.focusDone)) {
      el.hidden = true;
      el.innerHTML = '';
      lockScroll();
      return;
    }
    el.hidden = false;
    el.innerHTML = focusMarkup();
    el.scrollTop = 0;
    lockScroll();
  }

  function openFocus() {
    if (!running && !S.focusDone) return;
    S.focusOpen = true;
    renderFocus();
  }

  function closeFocus() {
    S.focusOpen = false;
    S.focusDone = false;
    S.focusInfo = null;
    renderFocus();
  }

  function boopDuck(btn) {
    const line = $('#focusWhisper');
    const lines = S.focusDone ? DUCK_DONE : DUCK_WORK;
    if (line) line.textContent = lines[duckTapIdx++ % lines.length];
    if (!btn) return;
    btn.classList.remove('boop');
    void btn.offsetWidth;
    btn.classList.add('boop');
    clearTimeout(duckBoopTimer);
    duckBoopTimer = setTimeout(() => btn.classList.remove('boop'), 620);
  }

  function syncFocusPause() {
    const paused = !!(running && running.paused);
    const b = $('#focusPause');
    if (b) b.innerHTML = icon(paused ? 'play' : 'pause') + `<span>${paused ? 'Resume' : 'Pause'}</span>`;
    const cap = $('#focusCap');
    if (cap) cap.textContent = paused ? 'paused' : 'left in this block';
    const live = $('.focus-live');
    if (live) { live.textContent = paused ? 'paused' : 'live'; live.className = 'focus-live ' + (paused ? 'paused' : 'live'); }
    const clockEl = $('#focusClock');
    if (clockEl) clockEl.textContent = clock(remainingMs());
  }

  function togglePause() {
    if (!running) return;
    if (running.paused) {
      running.paused = false;
      running.endsAt = Date.now() + running.pauseLeft;
      syncFocusPause();
      updateTimer();
    } else {
      running.pauseLeft = Math.max(0, running.endsAt - Date.now());
      running.paused = true;
      syncFocusPause();
    }
  }

  function addFive() {
    if (!running) return;
    running.total += 5 * 60000;
    if (running.paused) running.pauseLeft += 5 * 60000;
    else running.endsAt += 5 * 60000;
    updateTimer();
    toast('5 more minutes');
  }

  /* ── sheets ────────────────────────────────────────────── */
  function lockScroll() {
    document.body.classList.toggle('locked', !!(S.sheet || S.viewer || S.focusOpen));
  }

  function openSheet(kind, opts) {
    S.sheet = Object.assign({ kind, mode: 'add' }, opts || {});
    if (kind === 'log') {
      Object.assign(S.sheet, { day: TODAY });
    }
    if (kind === 'task') {
      Object.assign(S.sheet, {
        day: S.date, subs: [], prio: 'medium', repeat: 'never',
        track: 'General', title: '', notes: '', subDraft: ''
      });
    }
    renderSheet();
    $('#scrim').hidden = false;
    $('#sheet').hidden = false;
    lockScroll();
    setTimeout(() => {
      const f = $('#sheetBody .f-input');
      if (f) f.focus({ preventScroll: true });
    }, 140);
  }

  function closeSheet() {
    S.sheet = null;
    $('#scrim').hidden = true;
    $('#sheet').hidden = true;
    $('#sheetBody').innerHTML = '';
    lockScroll();
  }

  function sheetTitle(text) {
    return `<div class="sheet-head">
      <h2 class="sheet-title" id="sheetTitle">${esc(text)}</h2>
      <button type="button" class="sheet-x" data-act="sheet-close" aria-label="Close">${icon('x')}</button>
    </div>`;
  }

  const TASK_TRACKS = ['General', 'CCNA', 'SOC', 'Book', 'Reading', 'English'];

  function trackList() {
    const base = TASK_TRACKS.slice();
    courses().forEach(c => {
      const n = String(c.title || '').trim();
      if (n && !base.includes(n) && base.length < 14) base.push(n);
    });
    return base;
  }

  function sheetMarkupTask() {
    const ests = [15, 25, 45, 60, 90];
    const estLabel = n => n < 60 ? n + 'm' : n === 60 ? '1h' : '1.5h';
    const sh = S.sheet;
    const subs = sh.subs || [];
    const day = sh.day || S.date;
    const prio = sh.prio || 'medium';
    const rep = sh.repeat || 'never';
    const track = sh.track || 'General';
    const tomorrow = iso(addDays(parseISO(TODAY), 1));
    const dayOpts = [
      { k: TODAY, l: 'Today' },
      { k: tomorrow, l: 'Tomorrow' },
      { k: S.date, l: shortDate(S.date) }
    ].filter((x, i, arr) => arr.findIndex(y => y.k === x.k) === i);
    const prios = [{ k: 'low', l: 'Low' }, { k: 'medium', l: 'Normal' }, { k: 'high', l: 'High' }];
    const reps = [{ k: 'never', l: 'Never' }, { k: 'daily', l: 'Daily' }, { k: 'weekdays', l: 'Weekdays' }, { k: 'weekly', l: 'Weekly' }];

    return sheetTitle('New task') + `
      <form id="taskForm" novalidate>
        <label class="f-field">
          <span class="f-label">What is it</span>
          <input class="f-input" id="taskTitle" name="title" type="text" dir="auto" autocomplete="off" placeholder="e.g. CCNA — OSPF neighbours" maxlength="90" value="${esc(sh.title || '')}" required>
        </label>

        <div class="f-field">
          <span class="f-label">Track</span>
          <div class="f-chips" id="trackChips">
            ${trackList().map(n => `<button type="button" class="f-chip f-track${n === track ? ' on' : ''}" data-ttrack="${esc(n)}">${esc(n)}</button>`).join('')}
          </div>
        </div>

        <div class="f-field">
          <span class="f-label">Day</span>
          <div class="f-chips f-dayrow" id="dayChips">
            ${dayOpts.map(o => `<button type="button" class="f-chip${o.k === day ? ' on' : ''}" data-tday="${o.k}">${esc(o.l)}</button>`).join('')}
            <input class="f-date" id="taskDate" type="date" value="${esc(day)}" aria-label="Pick a day">
          </div>
        </div>

        <div class="f-field">
          <span class="f-label">Priority</span>
          <div class="f-chips" id="prioChips">
            ${prios.map(o => `<button type="button" class="f-chip${o.k === prio ? ' on' : ''}" data-tprio="${o.k}">${esc(o.l)}</button>`).join('')}
          </div>
        </div>

        <div class="f-field">
          <span class="f-label">How long</span>
          <div class="f-chips" id="estChips">
            ${ests.map(n => `<button type="button" class="f-chip${S.est === n ? ' on' : ''}" data-est="${n}">${estLabel(n)}</button>`).join('')}
          </div>
        </div>

        <div class="f-field">
          <span class="f-label">Steps${subs.length ? ` <b>${subs.length}</b>` : ''}</span>
          ${subs.length ? `<div class="f-sub-list">${subs.map((x, i) => `
            <div class="f-sub">
              <span dir="auto">${esc(x.title)}</span>
              <button type="button" data-tsub-del="${i}" aria-label="Remove step">${icon('x')}</button>
            </div>`).join('')}</div>` : ''}
          <div class="f-add-row">
            <input class="f-input" id="taskSub" type="text" dir="auto" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="${subs.length ? 'Add another step' : 'Break it into steps'}" value="${esc(sh.subDraft || '')}">
            <button type="button" data-act="tsub-add" aria-label="Add step">${icon('plus')}</button>
          </div>
        </div>

        <label class="f-field">
          <span class="f-label">Notes</span>
          <textarea class="f-input f-area f-area-sm" id="taskNotes" dir="auto" maxlength="600" placeholder="Anything worth remembering">${esc(sh.notes || '')}</textarea>
        </label>

        <div class="f-field">
          <span class="f-label">Repeats</span>
          <div class="f-chips" id="repChips">
            ${reps.map(o => `<button type="button" class="f-chip${o.k === rep ? ' on' : ''}" data-trep="${o.k}">${esc(o.l)}</button>`).join('')}
          </div>
        </div>

        <button type="submit" class="btn-main" id="saveTask">Add task</button>
      </form>`;
  }

  function sheetMarkupAppView() {
    const a = apps().find(x => x.id === S.sheet.id);
    if (!a) return '';
    const k = statusKey(a.status);
    return sheetTitle('Application') + `
      <div class="view-card">
        <h3 class="view-title" dir="auto">${esc(a.title)}</h3>
        <p class="view-sub" dir="auto">${esc(a.sub || 'No source')}</p>
        <dl class="view-rows">
          <div><dt>Status</dt><dd><span class="st st-${k || 'planned'}"><i></i>${esc(a.status || 'Planned')}</span></dd></div>
          <div><dt>Track</dt><dd>${esc(trackOf(a.title))}</dd></div>
          <div><dt>Logged</dt><dd>${stamp(createdOf(a))}</dd></div>
        </dl>
        <button class="btn-ghost view-edit" data-act="app-edit">Edit</button>
      </div>`;
  }

  function sheetMarkupApp() {
    const edit = S.sheet.mode === 'edit';
    const a = edit ? apps().find(x => x.id === S.sheet.id) : null;
    if (edit && !a) return '';
    const status = (a ? a.status : null) || S.sheet.status || 'Submitted';
    return sheetTitle(edit ? 'Edit application' : 'New application') + `
      <label class="f-field">
        <span class="f-label">Company or role</span>
        <input class="f-input" id="appTitle" type="text" dir="auto" maxlength="90" autocomplete="off" value="${esc(a ? a.title : '')}" placeholder="e.g. SOC Analyst — Acme">
      </label>
      <label class="f-field">
        <span class="f-label">Platform or note</span>
        <input class="f-input" id="appSub" type="text" dir="auto" maxlength="60" autocomplete="off" value="${esc(a ? a.sub : '')}" placeholder="LinkedIn, referral, email…">
      </label>
      <div class="f-field">
        <span class="f-label">Status</span>
        <div class="f-chips" id="statusChips">
          ${APP_STATUSES.map(s => `<button type="button" class="f-chip${status === s ? ' on' : ''}" data-status="${s}">${s}</button>`).join('')}
        </div>
      </div>
      <div class="sheet-actions">
        <button class="btn-main" data-act="sheet-save">${edit ? 'Save changes' : 'Add application'}</button>
        ${edit ? '<button class="btn-ghost danger" data-act="sheet-delete">Delete application</button>' : ''}
      </div>`;
  }

  function sheetMarkupCourse() {
    const edit = S.sheet.mode === 'edit';
    const c = edit ? courses().find(x => x.id === S.sheet.id) : null;
    if (edit && !c) return '';
    const p = c ? Math.max(0, Math.min(100, Number(c.progress) || 0)) : 0;
    const type = (c && c.type) || S.sheet.type || 'video';
    return sheetTitle(edit ? 'Edit course' : 'New course') + `
      <label class="f-field">
        <span class="f-label">Course name</span>
        <input class="f-input" id="courseTitle" type="text" dir="auto" maxlength="90" autocomplete="off" value="${esc(c ? c.title : '')}" placeholder="e.g. CompTIA Security+">
      </label>
      <label class="f-field">
        <span class="f-label">Source or author</span>
        <input class="f-input" id="courseSub" type="text" dir="auto" maxlength="60" autocomplete="off" value="${esc(c ? c.sub : '')}" placeholder="Professor Messer, book, path…">
      </label>
      <div class="f-field">
        <span class="f-label">Type</span>
        <div class="f-chips" id="typeChips">
          ${Object.entries(COURSE_TYPES).map(([k, label]) => `<button type="button" class="f-chip${type === k ? ' on' : ''}" data-type="${k}">${label.replace(/s$/, '')}</button>`).join('')}
        </div>
      </div>
      <label class="f-field">
        <span class="f-label">Link (optional)</span>
        <input class="f-input" id="courseLink" type="url" autocomplete="off" value="${esc(c && c.link ? c.link : '')}" placeholder="https://…">
      </label>
      <div class="f-field">
        <span class="f-label">Progress <b id="progVal">${p}%</b></span>
        <input class="range" id="courseProgress" type="range" min="0" max="100" step="5" value="${p}" style="--p:${p}%">
      </div>
      <div class="sheet-actions">
        <button class="btn-main" data-act="sheet-save">${edit ? 'Save changes' : 'Add course'}</button>
        ${edit ? '<button class="btn-ghost danger" data-act="sheet-delete">Delete course</button>' : ''}
      </div>`;
  }

  function sheetMarkupDraft() {
    const edit = S.sheet.mode === 'edit';
    const d = edit ? drafts().find(x => x.id === S.sheet.id) : null;
    if (edit && !d) return '';
    const cat = S.sheet.cat || (d && d.cat) || 'Buy later';
    const photo = S.sheet.photo || (d && d.src) || '';
    return sheetTitle(edit ? 'Edit draft' : 'New draft') + `
      <button type="button" class="photo-btn" id="photoPick" data-act="pick-photo" aria-label="Add a photo">
        ${photo ? `<img src="${esc(photo)}" alt="">` : `<span class="ph">${icon('camera')}Add a photo</span>`}
      </button>
      <input type="file" id="photoInput" accept="image/*" hidden>
      <label class="f-field">
        <span class="f-label">Name it</span>
        <input class="f-input" id="draftName" type="text" dir="auto" maxlength="80" autocomplete="off" value="${esc(d ? d.name : '')}" placeholder="e.g. Standing desk lamp">
      </label>
      <label class="f-field">
        <span class="f-label">Link (optional)</span>
        <input class="f-input" id="draftLink" type="url" autocomplete="off" value="${esc(d && d.link ? d.link : '')}" placeholder="https://…">
      </label>
      <div class="f-field">
        <span class="f-label">Category</span>
        <div class="f-chips" id="catChips">
          ${DRAFT_CATS.map(c => `<button type="button" class="f-chip${cat === c ? ' on' : ''}" data-cat="${c}">${c}</button>`).join('')}
        </div>
      </div>
      <div class="sheet-actions">
        <button class="btn-main" data-act="sheet-save">${edit ? 'Save changes' : 'Save draft'}</button>
        ${edit ? '<button class="btn-ghost danger" data-act="sheet-delete">Delete draft</button>' : ''}
      </div>`;
  }

  function sheetMarkupDaily() {
    const edit = S.sheet.mode === 'edit';
    const it = edit ? dailyItems().find(x => x.id === S.sheet.id) : null;
    if (edit && !it) return '';
    return sheetTitle(edit ? 'Edit note' : 'New note') + `
      <label class="f-field">
        <span class="f-label">Title</span>
        <input class="f-input" id="dailyTitle" type="text" dir="auto" maxlength="80" autocomplete="off" value="${esc(it ? it.title : '')}" placeholder="e.g. Event ID 4625">
      </label>
      <label class="f-field">
        <span class="f-label">One-line summary</span>
        <input class="f-input" id="dailySub" type="text" dir="auto" maxlength="120" autocomplete="off" value="${esc(it ? it.sub : '')}" placeholder="What is it, in one line?">
      </label>
      <label class="f-field">
        <span class="f-label">Time or date label</span>
        <input class="f-input" id="dailyTime" type="text" dir="auto" maxlength="20" autocomplete="off" value="${esc(it ? it.time : '')}" placeholder="e.g. 7 Dec">
      </label>
      <label class="f-field">
        <span class="f-label">Note</span>
        <textarea class="f-input f-area" id="dailyBody" dir="auto" placeholder="The rest of the note — one idea per line.">${esc(it ? dailyParagraphs(it).join('\n') : '')}</textarea>
      </label>
      <div class="sheet-actions">
        <button class="btn-main" data-act="sheet-save">${edit ? 'Save changes' : 'Add note'}</button>
        ${edit ? '<button class="btn-ghost danger" data-act="sheet-delete">Delete note</button>' : ''}
      </div>`;
  }

  function sheetMarkupLog() {
    return sheetTitle('Log a session') + `
      <form id="logForm" novalidate>
        <label class="f-field">
          <span class="f-label">How long</span>
          <input class="f-input" id="logMins" type="number" inputmode="numeric" min="1" max="720" step="5" value="45">
        </label>
        <div class="f-field">
          <span class="f-label">Day</span>
          <div class="f-chips" id="dayChips">
            <button type="button" class="f-chip${S.sheet.day === TODAY ? ' on' : ''}" data-tday="${TODAY}">Today</button>
            <button type="button" class="f-chip${S.sheet.day === iso(addDays(parseISO(TODAY), -1)) ? ' on' : ''}" data-tday="${iso(addDays(parseISO(TODAY), -1))}">Yesterday</button>
            <input class="f-date" id="taskDate" type="date" value="${esc(S.sheet.day || TODAY)}" aria-label="Pick a day">
          </div>
        </div>
        <label class="f-field">
          <span class="f-label">What was it</span>
          <input class="f-input" id="logWhat" type="text" dir="auto" maxlength="80" autocomplete="off" placeholder="Optional · what you worked on">
        </label>
        <button type="submit" class="btn-main">Log it</button>
      </form>`;
  }

  function saveLogSession() {
    const minsEl = $('#logMins');
    const mins = Math.max(1, Math.min(720, Number(minsEl && minsEl.value) || 0));
    if (!mins) { shakeEl(minsEl); return; }
    const what = (($('#logWhat') || {}).value || '').trim();
    let taskId = null;
    if (what) {
      const hit = store.tasks.find(t => String(t.title).toLowerCase() === what.toLowerCase());
      if (hit) taskId = hit.id;
    }
    store.sessions = store.sessions || [];
    store.sessions.push({
      id: 'v3s' + Date.now().toString(36),
      taskId,
      date: (S.sheet && S.sheet.day) || TODAY,
      start: Date.now(),
      secs: mins * 60,
      manual: true,
      note: what || '',
      u: Date.now()
    });
    save(); closeSheet(); render(); toast('Session logged');
  }

  /* ── share today's focus ───────────────────────────────── */
  function shareStats() {
    const list = sessionsOn(TODAY);
    const secs = list.reduce((a, x) => a + (Number(x.secs) || 0), 0);
    const tasks = tasksOn(TODAY);
    return {
      secs, sessions: list.length,
      done: tasks.filter(t => t.done).length, total: tasks.length,
      streak: streak()
    };
  }

  function shareTotalText(secs) {
    const m = Math.round(secs / 60);
    if (m < 60) return m + 'm';
    const h = Math.floor(m / 60), r = m % 60;
    return h + 'h' + (r ? ' ' + r + 'm' : '');
  }

  function shareDateLabel() {
    const d = parseISO(TODAY);
    return DOW[d.getDay()].slice(0, 3).toUpperCase() + ' · ' + MONTH[d.getMonth()].toUpperCase() + ' ' + d.getDate();
  }

  function shareCardMarkup(mode) {
    const st = shareStats();
    const total = shareTotalText(st.secs);
    const art = mode === 'rings'
      ? `<div class="sh-ring"><svg viewBox="0 0 120 120" aria-hidden="true">
           <circle cx="60" cy="60" r="50" fill="none" stroke="#dfe8f4" stroke-width="11"/>
           <circle cx="60" cy="60" r="50" fill="none" stroke="#2f5fa8" stroke-width="11" stroke-linecap="round"
             stroke-dasharray="${Math.round(2 * Math.PI * 50)}" stroke-dashoffset="${Math.round(2 * Math.PI * 50 * (1 - Math.min(1, st.secs / Math.max(1, (store.settings.dayGoalMin || 120) * 60))))}"
             transform="rotate(-90 60 60)"/>
         </svg><b>${total}</b></div>`
      : `<div class="sh-duck"><span class="sh-bubble">I'm tired</span><img src="assets/duck/duck-tired.webp" alt=""></div>`;
    return `
    <div class="sh-card" id="shCard" data-mode="${mode}">
      <div class="sh-top"><span>• TODAY</span><span>${shareDateLabel()}</span></div>
      <div class="sh-total">${total}</div>
      <div class="sh-cap">FOCUSED TODAY</div>
      ${art}
      <div class="sh-hand">Finally done for today</div>
      <div class="sh-foot">
        <div><b>${st.sessions}</b><span>SESSIONS</span></div>
        <div><b>${st.done} of ${st.total}</b><span>TASKS</span></div>
        <div><b>${st.streak}</b><span>DAY STREAK</span></div>
      </div>
    </div>`;
  }

  function sheetMarkupShare() {
    const mode = (S.sheet && S.sheet.mode2) || 'duck';
    const st = shareStats();
    return `
      <div class="sh-head">
        <button type="button" class="sh-x" data-act="sheet-close" aria-label="Close">${icon('x')}</button>
        <span class="sh-mode"><i></i>FOCUS MODE</span>
        <span class="sh-icons"><button type="button" data-act="sheet-close" aria-label="Close share">${icon('x')}</button><button type="button" data-act="share-image" aria-label="Share image">${icon('share')}</button></span>
      </div>
      <h2 class="sh-title hand">Share today's focus</h2>
      <p class="sh-sub">Day total: ${shareTotalText(st.secs)} (all sessions)</p>
      <div class="sh-togs">
        <button type="button" class="sh-tog${mode === 'duck' ? ' on' : ''}" data-act="share-mode" data-mode="duck">Duck card</button>
        <button type="button" class="sh-tog${mode === 'rings' ? ' on' : ''}" data-act="share-mode" data-mode="rings">Rings card</button>
      </div>
      ${shareCardMarkup(mode)}
      <button type="button" class="sh-btn" data-act="share-image">${icon('share')}<span>Share image</span></button>`;
  }

  function shareImage() {
    const mode = (S.sheet && S.sheet.mode2) || 'duck';
    const st = shareStats();
    const total = shareTotalText(st.secs);
    const W = 900, H = 1350;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#fff7ea'); grad.addColorStop(1, '#dbe8f7');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.fillStyle = '#2f3b4a';
    g.font = '600 22px Sora, system-ui, sans-serif';
    g.textAlign = 'left'; g.fillText('• TODAY', 60, 82);
    g.textAlign = 'right'; g.fillText(shareDateLabel(), W - 60, 82);
    g.textAlign = 'center';
    g.fillStyle = '#1f2d40';
    g.font = '700 130px Sora, system-ui, sans-serif';
    g.fillText(total, W / 2, 300);
    g.fillStyle = '#7b8798';
    g.font = '600 22px Sora, system-ui, sans-serif';
    g.fillText('FOCUSED TODAY', W / 2, 345);
    const finish = () => {
      g.fillStyle = '#d9701f';
      g.font = '700 54px Caveat, "Segoe Script", cursive';
      g.fillText('Finally done for today', W / 2, 1010);
      g.fillStyle = '#1f2d40';
      g.font = '700 40px Sora, system-ui, sans-serif';
      g.fillText(String(st.sessions), 200, 1170);
      g.fillText(st.done + ' of ' + st.total, W / 2, 1170);
      g.fillText(String(st.streak), W - 200, 1170);
      g.fillStyle = '#7b8798';
      g.font = '600 18px Sora, system-ui, sans-serif';
      g.fillText('SESSIONS', 200, 1205);
      g.fillText('TASKS', W / 2, 1205);
      g.fillText('DAY STREAK', W - 200, 1205);
      cv.toBlob(blob => {
        if (!blob) { toast('Could not make the image'); return; }
        const file = new File([blob], 'focus-today.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          navigator.share({ files: [file], title: "Where I'm At" }).catch(err => {
            if (!err || err.name !== 'AbortError') downloadBlob(blob);
          });
        } else downloadBlob(blob);
      }, 'image/png');
    };
    if (mode === 'rings') {
      const r = 150, cx = W / 2, cy = 700;
      g.lineWidth = 26; g.strokeStyle = '#dfe8f4';
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      const goal = Math.max(1, (store.settings.dayGoalMin || 120) * 60);
      g.strokeStyle = '#2f5fa8'; g.lineCap = 'round';
      g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, st.secs / goal)); g.stroke();
      finish();
    } else {
      const img = new Image();
      img.onload = () => {
        const w = 460, h = Math.round(img.height * (w / img.width));
        g.drawImage(img, (W - w) / 2, 430, w, h);
        g.fillStyle = '#fff';
        g.strokeStyle = '#2f3b4a'; g.lineWidth = 3;
        const bx = W / 2 - 150, by = 385, bw = 300, bh = 92;
        g.beginPath();
        if (g.roundRect) g.roundRect(bx, by, bw, bh, 24); else g.rect(bx, by, bw, bh);
        g.fill(); g.stroke();
        g.fillStyle = '#d9701f';
        g.font = '700 46px Caveat, "Segoe Script", cursive';
        g.fillText("I'm tired", W / 2, by + 62);
        finish();
      };
      img.onerror = finish;
      img.src = 'assets/duck/duck-tired.webp';
    }
  }

  function downloadBlob(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'focus-today.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Image saved');
  }

  function sheetMarkup() {
    if (!S.sheet) return '';
    switch (S.sheet.kind) {
      case 'task': return sheetMarkupTask();
      case 'app': return sheetMarkupApp();
      case 'appView': return sheetMarkupAppView();
      case 'course': return sheetMarkupCourse();
      case 'draft': return sheetMarkupDraft();
      case 'daily': return sheetMarkupDaily();
      case 'log': return sheetMarkupLog();
      case 'share': return sheetMarkupShare();
      default: return '';
    }
  }

  function renderSheet() {
    $('#sheetBody').innerHTML = sheetMarkup();
  }

  /* ── saves / deletes ───────────────────────────────────── */
  function saveApp() {
    const title = ($('#appTitle') || {}).value ? $('#appTitle').value.trim() : '';
    const sub = ($('#appSub') || {}).value ? $('#appSub').value.trim() : '';
    if (!title) { shakeEl($('#appTitle')); return; }
    if (S.sheet.mode === 'edit') {
      const a = apps().find(x => x.id === S.sheet.id);
      if (a) Object.assign(a, { title, sub, status: S.sheet.status || a.status || 'Submitted', u: Date.now() });
      save(); closeSheet(); render(); toast('Changes saved');
    } else {
      apps().push({ title, sub, status: S.sheet.status || 'Submitted', progress: 0, time: '', type: 'video', id: uid(), created: Date.now(), src: 'mine', u: Date.now() });
      S.appFilter = 'all';
      save(); closeSheet(); render(); toast('Application added');
    }
  }

  function deleteApp(id) {
    store.items.apps = apps().filter(x => x.id !== id);
    store.adel = store.adel || {};
    store.adel[id] = 1;
    closeSheet();
    save(); render(); toast('Application deleted');
  }

  function saveCourse() {
    const title = ($('#courseTitle') || {}).value ? $('#courseTitle').value.trim() : '';
    const sub = ($('#courseSub') || {}).value ? $('#courseSub').value.trim() : '';
    const link = safeLink(($('#courseLink') || {}).value || '');
    const progress = Math.max(0, Math.min(100, Number(($('#courseProgress') || {}).value) || 0));
    if (!title) { shakeEl($('#courseTitle')); return; }
    if (S.sheet.mode === 'edit') {
      const c = courses().find(x => x.id === S.sheet.id);
      if (c) Object.assign(c, { title, sub, type: S.sheet.type || c.type || 'video', link, progress, u: Date.now() });
      save(); closeSheet(); render(); toast('Changes saved');
    } else {
      courses().push({ title, sub, status: '', progress, time: '', type: S.sheet.type || 'video', link, id: uid(), created: Date.now(), u: Date.now() });
      S.courseFilter = 'all';
      save(); closeSheet(); render(); toast('Course added');
    }
  }

  function deleteCourse(id) {
    store.items.courses = courses().filter(x => x.id !== id);
    store.cdel = store.cdel || {};
    store.cdel[id] = 1;
    closeSheet(); save(); render(); toast('Course deleted');
  }

  function saveDraft() {
    const name = ($('#draftName') || {}).value ? $('#draftName').value.trim() : '';
    const link = safeLink(($('#draftLink') || {}).value || '');
    const current = S.sheet.mode === 'edit' ? drafts().find(x => x.id === S.sheet.id) : null;
    const cat = S.sheet.cat || (current && current.cat) || 'Buy later';
    const photo = S.sheet.photo || '';
    if (!name) { shakeEl($('#draftName')); return; }
    if (S.sheet.mode === 'edit') {
      const d = drafts().find(x => x.id === S.sheet.id);
      if (d) {
        d.name = name; d.cat = cat; d.link = link || null;
        if (photo && photo !== d.src) d.src = photo;
        d.u = Date.now();
      }
      closeSheet(); save(); render(); renderViewer(); toast('Changes saved');
    } else {
      drafts().push({ id: uid(), name, cat, at: Date.now(), src: photo || null, link: link || null });
      S.draftCat = 'all';
      save(); closeSheet(); render(); toast('Draft saved');
    }
  }

  function deleteDraft(id) {
    store.drafts = drafts().filter(x => x.id !== id);
    store.ddel = store.ddel || {};
    store.ddel[id] = 1;
    S.viewer = null;
    closeSheet(); save(); render(); renderViewer(); toast('Draft deleted');
  }

  function saveDaily() {
    const title = ($('#dailyTitle') || {}).value ? $('#dailyTitle').value.trim() : '';
    const sub = ($('#dailySub') || {}).value ? $('#dailySub').value.trim() : '';
    const time = ($('#dailyTime') || {}).value ? $('#dailyTime').value.trim() : '';
    const body = ($('#dailyBody') || {}).value ? $('#dailyBody').value.trim() : '';
    if (!title) { shakeEl($('#dailyTitle')); return; }
    if (S.sheet.mode === 'edit') {
      const it = dailyItems().find(x => x.id === S.sheet.id);
      if (it) Object.assign(it, { title, sub, time: time || it.time || '', body, u: Date.now() });
      closeSheet(); save(); render(); renderViewer(); toast('Changes saved');
    } else {
      items().daily.unshift({ title, sub, status: '', progress: 0, time: time || stamp(Date.now()), type: 'video', body, id: uid(), created: Date.now(), src: 'mine' });
      save(); closeSheet(); render(); toast('Note added');
    }
  }

  function deleteDaily(id) {
    store.items.daily = dailyItems().filter(x => x.id !== id);
    store.dseen = Array.isArray(store.dseen) ? store.dseen : [];
    S.viewer = null;
    closeSheet(); save(); render(); renderViewer(); toast('Note deleted');
  }

  function shakeEl(el) {
    if (!el) return;
    el.focus();
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 420);
  }

  /* draft photos */
  function shrinkPhoto(file, done) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 900;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        done(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => done(null);
      img.src = reader.result;
    };
    reader.onerror = () => done(null);
    reader.readAsDataURL(file);
  }

  function paintPhotoPreview() {
    const btn = $('#photoPick');
    if (!btn) return;
    const photo = S.sheet && S.sheet.photo;
    btn.innerHTML = photo ? `<img src="${esc(photo)}" alt="">` : `<span class="ph">${icon('camera')}Add a photo</span>`;
  }

  /* ── notifications ─────────────────────────────────────── */
  function notifMarkup() {
    const open = tasksOn(TODAY).filter(t => !t.done);
    const rows = [];
    if (running) {
      rows.push({ ic: 'pause', tone: '', title: running.paused ? 'Focus paused' : 'Focus is running', sub: clock(remainingMs()) + ' left' });
    }
    if (open.length) {
      rows.push({ ic: 'tasks', tone: '', title: open.length + ' task' + (open.length === 1 ? '' : 's') + ' still open today', sub: open[0].title });
    } else if (tasksOn(TODAY).length) {
      rows.push({ ic: 'check', tone: '', title: 'All tasks done today', sub: 'the rest can wait.' });
    }
    if (streak() > 0) {
      rows.push({ ic: 'flame', tone: 'warm', title: streak() + '-day streak', sub: 'keep the thread warm.' });
    }
    if (freezes() > 0) {
      rows.push({ ic: 'snow', tone: 'cool', title: freezes() + ' freeze' + (freezes() === 1 ? '' : 's') + ' left', sub: 'for a rough day.' });
    }
    if (!rows.length) {
      rows.push({ ic: 'check', tone: '', title: 'All clear', sub: 'nothing needs you right now.' });
    }
    return `<div class="notif-head"><b>Notifications</b><span>today</span></div>` +
      rows.map(r => `<div class="notif-row"><span class="notif-ico ${r.tone}">${icon(r.ic)}</span><p>${esc(r.title)}<small>${esc(r.sub)}</small></p></div>`).join('');
  }

  function renderNotif() {
    const pop = $('#notifPop');
    if (pop) pop.innerHTML = notifMarkup();
  }

  function setNotif(open) {
    notifOpen = open;
    const pop = $('#notifPop');
    const btn = $('#notifBtn');
    if (!pop || !btn) return;
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) renderNotif();
  }

  function closeNotif() { if (notifOpen) setNotif(false); }

  function updateNotifDot() {
    const dot = $('#notifDot');
    if (dot) dot.hidden = !(running || tasksOn(TODAY).some(t => !t.done));
  }

  /* ── task actions ──────────────────────────────────────── */
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  }

  function copyText(text) {
    const done = ok => toast(ok ? 'Copied — share it anywhere' : 'Couldn’t copy this one');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true), () => done(legacyCopy(text)));
    } else {
      done(legacyCopy(text));
    }
  }

  function shareWin() {
    const info = S.focusInfo || {};
    const task = focusTaskRecord();
    const name = task ? '“' + task.title + '”' : '';
    let text;
    if (S.focusDone) {
      const mins = Math.round(info.mins || 0);
      text = (mins ? mins + ' focused minutes' : 'Focus session') + (name ? ' on ' + name : '') + ' — where i’m at.';
    } else if (running) {
      const block = Math.round((running.total || SESSION_MIN * 60000) / 60000);
      const left = Math.max(0, Math.ceil(remainingMs() / 60000));
      text = 'Focusing' + (name ? ' on ' + name : '') + ' · ' + block + ' min block, ' + left + ' to go — where i’m at.';
    } else {
      text = 'Focus session' + (name ? ' on ' + name : '') + ' — where i’m at.';
    }
    if (navigator.share) {
      navigator.share({ title: "Where I'm At", text }).catch(err => {
        if (!err || err.name !== 'AbortError') copyText(text);
      });
    } else {
      copyText(text);
    }
  }

  function toggleTask(id) {
    const t = store.tasks.find(x => x.id === id);
    if (!t) return;
    t.done = !t.done;
    t.doneDate = t.done ? TODAY : null;
    t.u = Date.now();
    save(); render();
  }

  function toggleSub(taskId, subId) {
    const t = store.tasks.find(x => x.id === taskId);
    if (!t) return;
    const s = (t.subs || []).find(x => x.id === subId);
    if (!s) return;
    s.done = !s.done;
    t.u = Date.now();
    save(); render();
    if (S.focusOpen) renderFocus();
  }

  function courseItems(c) {
    const raw = Array.isArray(c && c.items) ? c.items : [];
    return raw.filter(i => i && typeof i.title === 'string' && i.title.trim());
  }

  function courseView() {
    const c = courses().find(x => x.id === S.courseId);
    if (!c) { S.tab = 'courses'; return coursesView(); }
    const p = Math.max(0, Math.min(100, Number(c.progress) || 0));
    const items = courseItems(c);
    const doneN = items.filter(i => i.done).length;
    const pid = playlistId(c);
    const loading = S.courseLoad === c.id;
    const err = S.courseErr === c.id;
    const rows = items.length ? items.map(i => `
      <li class="ctask${i.done ? ' done' : ''}">
        <button class="ctask-check${i.done ? ' on' : ''}" data-course="${esc(c.id)}" data-course-item="${esc(i.id)}" aria-pressed="${i.done}" aria-label="${i.done ? 'Mark not done' : 'Mark done'}">${i.done ? icon('check') : ''}</button>
        <span class="ctask-t" dir="auto">${esc(en(i.title))}</span>
      </li>`).join('') : '';

    return `<header class="page-head course-head">
      <div>
        <h1 dir="auto">${esc(en(c.title))}</h1>
        <p class="head-sub">${items.length ? doneN + ' of ' + items.length + ' done' : (pid ? 'Playlist' : 'No items yet')}</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    <section class="block">
      <div class="course-meta">
        <span class="type-ico ${c.type || 'video'}">${icon((c.type === 'book') ? 'book' : (c.type === 'path') ? 'path' : 'video')}</span>
        <span class="cbody">
          ${c.sub ? `<small dir="auto">${esc(c.sub)}</small>` : '<small>No source</small>'}
          <span class="bar"><i style="width:${p}%"></i></span>
        </span>
        <span class="cpct">${p}%</span>
      </div>
    </section>
    <section class="block">
      <div class="block-head"><h2>Videos</h2><span class="count">${doneN} / ${items.length}</span></div>
      ${loading ? '<p class="citem-note">Loading videos…</p>' : ''}
      ${err ? '<p class="citem-note err">Could not read that playlist. Add them by hand below.</p>' : ''}
      ${(!loading && pid && !items.length && !err) ? `<button class="citem-fetch" data-course-fetch="${esc(c.id)}">Pull videos from the playlist</button>` : ''}
      ${rows ? `<ul class="ctasks">${rows}</ul>` : (loading ? '' : '<p class="citem-note">No items yet.</p>')}
      <div class="citem-add">
        <input class="citem-input" data-course-input="${esc(c.id)}" type="text" dir="auto" maxlength="90" autocomplete="off" enterkeyhint="done" placeholder="Add a video or task…">
        <button data-course-add="${esc(c.id)}" aria-label="Add item">${icon('plus')}</button>
      </div>
      <button class="btn-ghost view-edit" data-course-edit="${esc(c.id)}">Edit course</button>
    </section>`;
  }

  function playlistId(c) {
    const hay = ((c && c.link) || '') + ' ' + ((c && c.sub) || '');
    const m = hay.match(/[?&]list=([A-Za-z0-9_-]{10,60})/);
    return m ? m[1] : '';
  }

  function loadPlaylist(courseId) {
    const c = courses().find(x => x.id === courseId);
    if (!c) return;
    const pid = playlistId(c);
    if (!pid) return;
    S.courseLoad = c.id;
    S.courseErr = null;
    render();
    fetch(YT_API + '/?list=' + encodeURIComponent(pid))
      .then(r => r.json())
      .then(d => {
        const course = courses().find(x => x.id === courseId);
        if (!course) return;
        const titles = ((d && d.titles) || []).map(t => String(t || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
        if (!titles.length) throw new Error('empty');
        course.items = titles.map(t => ({ id: uid(), title: t, done: false }));
        course.u = Date.now();
        S.courseLoad = null;
        save(); render(); toast(course.items.length + ' videos added');
      })
      .catch(() => {
        S.courseLoad = null;
        S.courseErr = courseId;
        render();
      });
  }

  function toggleCourseItem(courseId, itemId) {
    const c = courses().find(x => x.id === courseId);
    if (!c) return;
    c.items = Array.isArray(c.items) ? c.items : [];
    const it = c.items.find(x => x.id === itemId);
    if (!it) return;
    it.done = !it.done;
    c.u = Date.now();
    S.openCourse = c.id;
    save(); render();
  }

  function addCourseItem(courseId) {
    const c = courses().find(x => x.id === courseId);
    if (!c) return;
    const input = document.querySelector('[data-course-input="' + courseId + '"]');
    const title = input ? input.value.trim() : '';
    if (!title) { if (input) shakeEl(input); return; }
    c.items = Array.isArray(c.items) ? c.items : [];
    c.items.push({ id: uid(), title, done: false });
    c.u = Date.now();
    S.courseId = c.id;
    save(); render(); toast('Item added');
    requestAnimationFrame(() => {
      const next = document.querySelector('[data-course-input="' + courseId + '"]');
      if (next) next.focus({ preventScroll: true });
    });
  }

  function addSubtask(taskId) {
    const t = store.tasks.find(x => x.id === taskId);
    if (!t) return;
    const input = $('#view .sub-input') || $('.sub-input');
    const title = input ? input.value.trim() : '';
    if (!title) { shakeEl(input); return; }
    t.subs = Array.isArray(t.subs) ? t.subs : [];
    t.subs.push({ id: uid(), title, done: false });
    t.u = Date.now();
    S.openSubs = t.id;
    save(); render(); toast('Subtask added');
    requestAnimationFrame(() => {
      const next = $('#view .sub-input');
      if (next) next.focus({ preventScroll: true });
    });
  }

  function deleteSub(taskId, subId) {
    const t = store.tasks.find(x => x.id === taskId);
    if (!t) return;
    t.subs = (t.subs || []).filter(x => x.id !== subId);
    t.u = Date.now();
    save(); render(); toast('Subtask removed');
  }

  function deleteTask(id) {
    store.tasks = store.tasks.filter(x => x.id !== id);
    S.openMenu = null;
    if (S.openSubs === id) S.openSubs = null;
    save(); render(); toast('Task deleted');
  }

  function logSession(taskId, secs) {
    if (!secs || secs < 60) return;
    const t = new Date(Date.now() - secs * 1000);
    store.sessions = store.sessions || [];
    store.sessions.push({
      id: 'v3-' + Date.now().toString(36),
      date: iso(t),
      start: t.getTime(),
      secs: Math.round(secs),
      taskId: taskId || '',
      manual: true
    });
    save();
  }

  function startTimer(taskId) {
    if (running) { openFocus(); return; }
    running = {
      taskId: taskId || null,
      startedAt: Date.now(),
      endsAt: Date.now() + SESSION_MIN * 60000,
      total: SESSION_MIN * 60000,
      paused: false,
      pauseLeft: 0
    };
    S.focusOpen = true;
    S.focusDone = false;
    S.focusInfo = null;
    duckTapIdx = 0;
    render();
    renderFocus();
    clearInterval(ticker);
    ticker = setInterval(updateTimer, 250);
    updateTimer();
  }

  function collectSession() {
    if (!running) return { mins: 0, taskId: null, elapsed: 0, total: 0 };
    const total = running.total;
    const elapsed = Math.min(total, total - remainingMs());
    const mins = Math.max(0, Math.round(elapsed / 60000));
    const taskId = running.taskId;
    clearInterval(ticker);
    ticker = 0;
    running = null;
    logSession(taskId, elapsed / 1000);
    return { mins, taskId, elapsed, total };
  }

  function endFocus() {
    const info = collectSession();
    S.focusOpen = false;
    S.focusDone = false;
    S.focusInfo = null;
    renderFocus();
    render();
    toast(info.elapsed >= 60000 ? 'Logged · ' + info.mins + ' min' : 'Session ended');
  }

  function completeTimer() {
    const info = collectSession();
    if (S.focusOpen) {
      S.focusDone = true;
      S.focusInfo = info;
      duckTapIdx = 0;
      renderFocus();
    } else {
      S.focusDone = false;
      S.focusInfo = null;
    }
    render();
    if (!S.focusOpen) toast(info.elapsed >= 60000 ? 'Session logged · ' + info.mins + ' min' : 'Session ended');
  }

  function addTask(title, est, extra) {
    const x = extra || {};
    const date = x.date || S.date;
    store.tasks.push({
      id: 'v3-' + Date.now().toString(36),
      title, tag: x.tag || 'General', date, notes: x.notes || '', done: false,
      subs: x.subs || [], prio: x.prio || 'medium', est, kind: '', link: '', time: '',
      remind: 'off', repeat: x.repeat || 'never', repeatDays: [], repeatStart: '', repeatEnd: '',
      u: Date.now()
    });
    if (date !== S.date) S.date = date;
    save(); render(); toast('Task added');
  }

  function addDraftSub() {
    if (!S.sheet) return;
    const el = $('#taskSub');
    const v = el ? el.value.trim() : String(S.sheet.subDraft || '').trim();
    if (!v) return;
    S.sheet.subs = (S.sheet.subs || []).concat([{ id: uid(), title: v, done: false }]);
    S.sheet.subDraft = '';
    renderSheet();
    const next = $('#taskSub');
    if (next) next.focus({ preventScroll: true });
  }

  function saveTaskFromSheet() {
    const input = $('#taskTitle');
    const title = (input ? input.value : (S.sheet.title || '')).trim();
    if (!title) { shakeEl(input); return; }
    const notesEl = $('#taskNotes');
    const dayEl = $('#taskDate');
    const day = (dayEl && dayEl.value) || S.sheet.day || S.date;
    addTask(title, S.est, {
      tag: S.sheet.track || 'General',
      date: day,
      prio: S.sheet.prio || 'medium',
      repeat: S.sheet.repeat || 'never',
      notes: notesEl ? notesEl.value : (S.sheet.notes || ''),
      subs: (S.sheet.subs || []).slice()
    });
    closeSheet();
  }

  function rollRepeats() {
    const list = store.tasks || [];
    if (!list.length) return;
    const have = new Set(list.map(t => t.date + '|' + String(t.title || '').trim().toLowerCase()));
    const dow = parseISO(TODAY).getDay();
    const add = [];
    list.slice().forEach(t => {
      const rep = t.repeat || 'never';
      if (rep === 'never' || !t.date || t.date >= TODAY) return;
      let due = null;
      if (rep === 'daily') due = TODAY;
      else if (rep === 'weekdays') due = (dow === 0 || dow === 6) ? null : TODAY;
      else if (rep === 'weekly') due = parseISO(t.date).getDay() === dow ? TODAY : null;
      if (!due) return;
      const key = due + '|' + String(t.title || '').trim().toLowerCase();
      if (have.has(key)) return;
      have.add(key);
      add.push(Object.assign({}, t, {
        id: 'v3-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4),
        date: due,
        done: false,
        subs: (t.subs || []).map(x => ({ id: uid(), title: x.title, done: false })),
        u: Date.now()
      }));
    });
    if (add.length) { store.tasks.push(...add); save(); }
  }

  /* ── render ────────────────────────────────────────────── */
  function updateTimer() {
    if (!running) return;
    const left = remainingMs();
    const label = $('#ctaLabel');
    if (label) label.textContent = (left > 0 ? 'Back to focus · ' : 'Logging · ') + clock(left);
    if (S.date === TODAY && S.tab === 'tasks') {
      const num = $('#ringNum');
      const cap = $('#ringCap');
      if (num) { num.textContent = clock(left); num.classList.add('time'); }
      if (cap) cap.textContent = 'remaining';
      const elapsed = (running.total - left) / 60000;
      const liveLeft = Math.max(0, goal() - Math.round(minutesOn(TODAY) + elapsed));
      const le = $('#lgLeft');
      if (le) le.innerHTML = liveLeft + '<small>m</small>';
      paintRing(Math.max(0, left / running.total));
    }
    if (S.focusOpen) {
      const fc = $('#focusClock');
      if (fc) fc.textContent = clock(left);
      const bar = $('#focusBar');
      if (bar) bar.style.width = (100 * (running.total - left) / running.total).toFixed(1) + '%';
    }
    if (left <= 0) completeTimer();
  }

  function currentView() {
    switch (S.tab) {
      case 'calendar': return calendarView();
      case 'course': return courseView();
      case 'apps': return appsView();
      case 'courses': return coursesView();
      case 'drafts': return draftsView();
      case 'daily': return dailyView();
      case 'profile': return profileView();
      case 'settings': return settingsView();
      case 'achievements': return achievementsView();
      case 'history': return historyView();
      case 'review': return reviewView();
      default: return tasksView();
    }
  }

  function render() {
    if (REAL_TABS.includes(S.tab)) S.lastTab = S.tab;
    $('#streakN').textContent = streak();
    $('#freezeN').textContent = freezes();
    // top bar: Home keeps freezes + bell; every other screen is streak + profile
    const isHome = S.tab === 'tasks';
    const pb = $('#profileBtn');
    if (pb) pb.style.display = (isHome || S.tab === 'profile') ? 'none' : '';
    const nb = $('#notifBtn');
    if (nb) nb.style.display = isHome ? '' : 'none';
    const fz = document.querySelector('.topbar-r .chip.counter:not(.warm)');
    if (fz) fz.style.display = isHome ? '' : 'none';
    updateNotifDot();
    if (notifOpen) renderNotif();
    $('#view').innerHTML = currentView();
    if (S.tab === 'tasks') {
      const g = goal();
      paintRing(running && S.date === TODAY
        ? Math.max(0, remainingMs() / running.total)
        : g > 0 ? Math.min(1, minutesOn(S.date) / g) : 0);
      requestAnimationFrame(centerWeek);
      wireWeekSwipe();
    }
    const tabFor = S.tab === 'calendar' ? 'tasks' : (S.tab === 'course' ? 'courses' : S.tab);
    $$('.tab').forEach(b => {
      const on = b.dataset.tab === tabFor;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    try { history.replaceState(null, '', '#/' + S.tab); } catch (e) {}
  }

  /* ── view events ───────────────────────────────────────── */
  $('#view').addEventListener('click', e => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      const nav = navEl.dataset.nav;
      S.tab = nav === 'back' ? (S.lastTab || 'tasks') : nav;
      S.openMenu = null;
      S.openSubs = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const setEl = e.target.closest('[data-set]');
    if (setEl) {
      if (setEl.dataset.set === 'name') saveName();
      else if (setEl.dataset.set === 'theme') toggleTheme();
      return;
    }

    const editEl = e.target.closest('[data-edit]');
    if (editEl) { editField(editEl.dataset.edit); return; }

    const prefEl = e.target.closest('[data-pref]');
    if (prefEl) { setPref(prefEl.dataset.pref, prefEl.dataset.val); return; }

    const actBtn = e.target.closest('[data-act]');
    if (actBtn && actBtn.dataset.act) {
      const a = actBtn.dataset.act;
      if (a === 'log-session') { openSheet('log'); return; }
      if (a === 'share-week') { shareWeek(); return; }
      if (a === 'push') { askPush(); return; }
      if (a === 'test-notif') { testNotif(); return; }
      if (a === 'export') { exportStore(); return; }
      if (a === 'restore') { restoreBackup(); return; }
      if (a === 'reset') { resetFlow(actBtn); return; }
    }

    const pmEl = e.target.closest('[data-pm]');
    if (pmEl) { S.pm = pmEl.dataset.pm; render(); return; }

    const cfgEl = e.target.closest('[data-cfg]');
    if (cfgEl) {
      const key = cfgEl.dataset.cfg;
      const val = cfgEl.dataset.val;
      store.settings = store.settings || {};
      store.settings[key] = /^\d+$/.test(val) ? Number(val) : val;
      save(); render(); toast('Saved');
      return;
    }

    const dataEl = e.target.closest('[data-act="export"], [data-act="reset"]');
    if (dataEl) {
      if (dataEl.dataset.act === 'export') { exportStore(); return; }
      resetFlow(dataEl);
      return;
    }

    const goalEl = e.target.closest('[data-goal]');
    if (goalEl) {
      setGoal(Number(goalEl.dataset.goal));
      return;
    }

    const calBtn = e.target.closest('[data-cal]');
    if (calBtn) {
      const act = calBtn.dataset.cal;
      if (act === 'open') {
        S.calMonth = S.date.slice(0, 7);
        S.tab = 'calendar';
        S.openMenu = null;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const base = calMonthDate();
      if (act === 'prev') base.setMonth(base.getMonth() - 1);
      else if (act === 'next') base.setMonth(base.getMonth() + 1);
      else if (act === 'today') { const n = new Date(); base.setFullYear(n.getFullYear(), n.getMonth(), 1); }
      S.calMonth = base.getFullYear() + '-' + String(base.getMonth() + 1).padStart(2, '0');
      render();
      return;
    }

    const calDay = e.target.closest('[data-cal-day]');
    if (calDay) {
      S.date = calDay.dataset.calDay;
      S.calMonth = S.date.slice(0, 7);
      render();
      return;
    }

    const day = e.target.closest('.day');
    if (day) {
      S.date = day.dataset.date;
      S.openMenu = null;
      S.openSubs = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const subAct = e.target.closest('.task [data-act]');
    if (subAct) {
      const act = subAct.dataset.act;
      if (act === 'subs') {
        const id = subAct.closest('.task').dataset.id;
        S.openSubs = S.openSubs === id ? null : id;
        S.openMenu = null;
        render();
        if (S.openSubs) requestAnimationFrame(() => {
          const t = store.tasks.find(x => x.id === S.openSubs);
          const input = $('#view .sub-input');
          if (input && (!t || !(t.subs || []).length)) input.focus({ preventScroll: true });
        });
        return;
      }
      if (act === 'share-mode') {
        S.sheet.mode2 = subAct.dataset.mode === 'rings' ? 'rings' : 'duck';
        renderSheet();
        return;
      }
      if (act === 'share-image') { shareImage(); return; }
      if (act === 'sub-toggle' || act === 'sub-del' || act === 'sub-add') {
        const task = subAct.closest('.task');
        const id = task.dataset.id;
        const row = subAct.closest('.sub-row');
        if (act === 'sub-toggle' && row) toggleSub(id, row.dataset.sub);
        else if (act === 'sub-del' && row) deleteSub(id, row.dataset.sub);
        else if (act === 'sub-add') addSubtask(id);
        return;
      }
    }

    const menuItem = e.target.closest('.tmenu button');
    if (menuItem) {
      const li = menuItem.closest('.task');
      const id = li && li.dataset.id;
      if (menuItem.dataset.act === 'delete') deleteTask(id);
      if (menuItem.dataset.act === 'rowstart') {
        S.openMenu = null;
        S.openSubs = null;
        if (running) { openFocus(); render(); }
        else startTimer(id);
      }
      return;
    }

    const filter = e.target.closest('[data-filter]');
    if (filter) { S.appFilter = filter.dataset.filter; render(); return; }

    const ctype = e.target.closest('[data-ctype]');
    if (ctype) { S.courseFilter = ctype.dataset.ctype; render(); return; }

    const cat = e.target.closest('[data-cat]');
    if (cat) { S.draftCat = cat.dataset.cat; render(); return; }

    const appRow = e.target.closest('[data-app]');
    if (appRow) { openSheet('appView', { id: appRow.dataset.app }); return; }


    const cFetch = e.target.closest('[data-course-fetch]');
    if (cFetch) { loadPlaylist(cFetch.dataset.courseFetch); return; }

    const cItem = e.target.closest('[data-course-item]');
    if (cItem) { toggleCourseItem(cItem.dataset.course, cItem.dataset.courseItem); return; }

    const cAdd = e.target.closest('[data-course-add]');
    if (cAdd) { addCourseItem(cAdd.dataset.courseAdd); return; }

    const cEdit = e.target.closest('[data-course-edit]');
    if (cEdit) { openSheet('course', { mode: 'edit', id: cEdit.dataset.courseEdit }); return; }

    const courseRow = e.target.closest('[data-course]');
    if (courseRow && !e.target.closest('[data-course-item]')) {
      const id = courseRow.dataset.course;
      S.courseId = id;
      S.tab = 'course';
      S.openMenu = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const c = courses().find(x => x.id === id);
      if (c && playlistId(c) && !courseItems(c).length) loadPlaylist(id);
      return;
    }
    if (courseRow) { openSheet('course', { mode: 'edit', id: courseRow.dataset.course }); return; }

    const draftCard = e.target.closest('[data-draft]');
    if (draftCard) { openViewer('draft', draftCard.dataset.draft); return; }

    const dailyRow = e.target.closest('[data-daily]');
    if (dailyRow) { openViewer('daily', dailyRow.dataset.daily); return; }

    const add = e.target.closest('[data-add]');
    if (add) {
      const kind = add.dataset.add;
      if (kind === 'task') { openSheet('task'); return; }
      if (kind === 'app') { openSheet('app', { mode: 'add', status: 'Submitted' }); return; }
      if (kind === 'course') { openSheet('course', { mode: 'add', type: 'video' }); return; }
      if (kind === 'draft') { openSheet('draft', { mode: 'add', cat: 'Buy later' }); return; }
      if (kind === 'daily') { openSheet('daily', { mode: 'add' }); return; }
    }

    const actEl = e.target.closest('[data-act]');
    if (actEl) {
      const act = actEl.dataset.act;
      if (act === 'toggle') { toggleTask(actEl.closest('.task').dataset.id); return; }
      if (act === 'menu') {
        const id = actEl.closest('.task').dataset.id;
        S.openMenu = S.openMenu === id ? null : id;
        S.openSubs = null;
        render();
        return;
      }
      if (act === 'start') {
        if (S.date !== TODAY) { S.date = TODAY; S.tab = 'tasks'; render(); return; }
        if (running) openFocus(); else startTimer(null);
        return;
      }
    }

    const taskRow = e.target.closest('.task-row');
    if (taskRow && !e.target.closest('.tmore, .tsubs, .tmenu')) {
      if (S.openMenu) { S.openMenu = null; render(); return; }
      toggleTask(taskRow.closest('.task').dataset.id);
    }
  });

  $('#view').addEventListener('change', e => {
    const num = e.target.closest('[data-num]');
    if (num) {
      const v = Math.max(Number(num.min) || 1, Math.min(Number(num.max) || 999, Number(num.value) || 0));
      store.settings = store.settings || {};
      store.settings[num.dataset.num] = v;
      save(); render(); toast('Saved');
      return;
    }
    const tm = e.target.closest('[data-time]');
    if (tm) {
      store.settings = store.settings || {};
      store.settings[tm.dataset.time] = tm.value;
      save(); toast('Saved');
      return;
    }
    if (e.target.id === 'restoreFile' && e.target.files && e.target.files[0]) {
      applyRestore(e.target.files[0]);
    }
  });

  $('#view').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'setName') {
      e.preventDefault();
      saveName();
      return;
    }
    if (e.key === 'Escape' && e.target.classList.contains('sub-input')) {
      e.preventDefault();
      S.openSubs = null;
      render();
      return;
    }
    if (e.key !== 'Enter' || !e.target.classList.contains('sub-input')) return;
    e.preventDefault();
    addSubtask(e.target.closest('.task').dataset.id);
  });

  document.addEventListener('click', e => {
    if (S.openMenu && !e.target.closest('.tmenu') && !e.target.closest('.tmore') && !e.target.closest('#notifBtn')) {
      S.openMenu = null;
      render();
      e.stopPropagation();
    }
  }, true);

  $('#notifBtn').addEventListener('click', () => {
    if (S.openMenu) { S.openMenu = null; render(); }
    setNotif(!notifOpen);
  });

  $('#profileBtn').addEventListener('click', () => {
    closeNotif();
    S.tab = 'profile';
    S.openMenu = null;
    S.openSubs = null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.addEventListener('click', e => {
    if (notifOpen && !e.target.closest('#notifBtn') && !e.target.closest('#notifPop')) closeNotif();
  });

  /* ── focus events ──────────────────────────────────────── */
  $('#focusv').addEventListener('click', e => {
    const act = e.target.closest('[data-fact]');
    if (!act) return;
    const fact = act.dataset.fact;
    if (fact === 'close') closeFocus();
    else if (fact === 'toggle') togglePause();
    else if (fact === 'plus5') addFive();
    else if (fact === 'end') endFocus();
    else if (fact === 'duck') boopDuck(act);
    else if (fact === 'share') { openSheet('share', { mode2: 'duck' }); }
    else if (fact === 'again') {
      const id = S.focusInfo && S.focusInfo.taskId;
      S.focusDone = false;
      S.focusInfo = null;
      startTimer(id || null);
    } else if (fact === 'sub') {
      const task = focusTaskRecord();
      if (task) toggleSub(task.id, act.dataset.sub);
    }
  });

  /* ── sheet events ──────────────────────────────────────── */
  $('#sheet').addEventListener('click', e => {
    if (!S.sheet) return;

    const est = e.target.closest('[data-est]');
    if (est) {
      S.est = Number(est.dataset.est) || 25;
      $$('#estChips .f-chip').forEach(c => c.classList.toggle('on', c === est));
      return;
    }

    const trk = e.target.closest('[data-ttrack]');
    if (trk) {
      S.sheet.track = trk.dataset.ttrack;
      $$('#trackChips .f-chip').forEach(c => c.classList.toggle('on', c === trk));
      return;
    }

    const tday = e.target.closest('[data-tday]');
    if (tday) {
      S.sheet.day = tday.dataset.tday;
      const dEl = $('#taskDate');
      if (dEl) dEl.value = S.sheet.day;
      $$('#dayChips .f-chip').forEach(c => c.classList.toggle('on', c === tday));
      return;
    }

    const tpr = e.target.closest('[data-tprio]');
    if (tpr) {
      S.sheet.prio = tpr.dataset.tprio;
      $$('#prioChips .f-chip').forEach(c => c.classList.toggle('on', c === tpr));
      return;
    }

    const trp = e.target.closest('[data-trep]');
    if (trp) {
      S.sheet.repeat = trp.dataset.trep;
      $$('#repChips .f-chip').forEach(c => c.classList.toggle('on', c === trp));
      return;
    }

    const tsd = e.target.closest('[data-tsub-del]');
    if (tsd) {
      S.sheet.subs = (S.sheet.subs || []).filter((x, i) => String(i) !== tsd.dataset.tsubDel);
      renderSheet();
      return;
    }

    const status = e.target.closest('[data-status]');
    if (status) {
      S.sheet.status = status.dataset.status;
      $$('#statusChips .f-chip').forEach(c => c.classList.toggle('on', c === status));
      return;
    }

    const type = e.target.closest('[data-type]');
    if (type) {
      S.sheet.type = type.dataset.type;
      $$('#typeChips .f-chip').forEach(c => c.classList.toggle('on', c === type));
      return;
    }

    const cat = e.target.closest('[data-cat]');
    if (cat) {
      S.sheet.cat = cat.dataset.cat;
      $$('#catChips .f-chip').forEach(c => c.classList.toggle('on', c === cat));
      return;
    }

    const act = e.target.closest('[data-act]');
    if (!act) return;
    if (act.dataset.act === 'tsub-add') { addDraftSub(); return; }
    if (act.dataset.act === 'pick-photo') { const f = $('#photoInput'); if (f) f.click(); return; }
    if (act.dataset.act === 'sheet-close') { closeSheet(); return; }
    if (act.dataset.act === 'app-edit') { openSheet('app', { mode: 'edit', id: S.sheet.id }); return; }
    if (act.dataset.act === 'sheet-save') {
      if (S.sheet.kind === 'app') saveApp();
      else if (S.sheet.kind === 'course') saveCourse();
      else if (S.sheet.kind === 'draft') saveDraft();
      else if (S.sheet.kind === 'daily') saveDaily();
      return;
    }
    if (act.dataset.act === 'sheet-delete') {
      if (S.sheet.kind === 'app') deleteApp(S.sheet.id);
      else if (S.sheet.kind === 'course') deleteCourse(S.sheet.id);
      else if (S.sheet.kind === 'draft') deleteDraft(S.sheet.id);
      else if (S.sheet.kind === 'daily') deleteDaily(S.sheet.id);
    }
  });

  $('#sheet').addEventListener('submit', e => {
    if (e.target.id === 'logForm') { e.preventDefault(); saveLogSession(); return; }
    if (e.target.id !== 'taskForm') return;
    e.preventDefault();
    saveTaskFromSheet();
  });

  $('#view').addEventListener('keydown', e => {
    const ci = e.target.closest('[data-course-input]');
    if (ci && e.key === 'Enter') { e.preventDefault(); addCourseItem(ci.dataset.courseInput); }
  });

  $('#sheet').addEventListener('input', e => {
    if (S.sheet && S.sheet.kind === 'task') {
      if (e.target.id === 'taskTitle') { S.sheet.title = e.target.value; return; }
      if (e.target.id === 'taskNotes') { S.sheet.notes = e.target.value; return; }
      if (e.target.id === 'taskSub') { S.sheet.subDraft = e.target.value; return; }
    }
    if (e.target.id === 'courseProgress') {
      e.target.style.setProperty('--p', e.target.value + '%');
      const v = $('#progVal');
      if (v) v.textContent = e.target.value + '%';
    }
  });

  $('#sheet').addEventListener('keydown', e => {
    if (e.target.id === 'taskSub' && e.key === 'Enter') { e.preventDefault(); addDraftSub(); }
  });

  $('#sheet').addEventListener('change', e => {
    if (e.target.id === 'taskDate' && S.sheet) {
      S.sheet.day = e.target.value || S.date;
      $$('#dayChips .f-chip').forEach(c => c.classList.toggle('on', c.dataset.tday === S.sheet.day));
      return;
    }
    if (e.target.id !== 'photoInput') return;
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    shrinkPhoto(file, data => {
      if (!data || !S.sheet) return;
      S.sheet.photo = data;
   WHERE I'M AT — Flow
   A soft, rounded take on the same data. Reads wia.v1 when the
   app runs on its real origin; otherwise runs on local demo data.
   ============================================================ */
(function () {
  'use strict';

  const KEY = 'wia.v1';          // the live app's store - READ ONLY, never written here
  const FLOW_KEY = 'wia.v3.flow'; // Flow's own store - everything Flow writes goes here
  const DEMO_KEY = 'wia.v3.demo1';
  const PREFS_KEY = 'wia.v3.prefs';
  const SESSION_MIN = 25;
  const DUCK_WORK = ['uff… one more task.', 'okay. five more pages.', 'not tired. just done.', 'almost there. promise.', 'one more. then a snack.'];
  const DUCK_DONE = ['told you. worth it.', 'the duck is proud.', 'same time tomorrow?'];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ── dates ─────────────────────────────────────────────── */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DOW1 = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const TODAY = iso(new Date());

  function mondayOf(dateStr) {
    const d = parseISO(dateStr);
    const wd = (d.getDay() + 6) % 7; // Mon = 0
    return addDays(d, -wd);
  }
  const shortDate = s => { const d = parseISO(s); return d.getDate() + ' ' + MONTH[d.getMonth()]; };
  const longDate = s => { const d = parseISO(s); return DOW[d.getDay()] + ', ' + d.getDate() + ' ' + MONTH_FULL[d.getMonth()] + ' ' + d.getFullYear(); };
  function stamp(ms) {
    if (!ms) return '—';
    const d = new Date(ms);
    return d.getDate() + ' ' + MONTH[d.getMonth()];
  }

  /* ── store ─────────────────────────────────────────────── */
  let real = false;
  let storeSource = 'demo'; // 'flow' | 'derived' | 'demo'
  let store = null;

  function seed() {
    const t = new Date();
    const day = 86400000;
    const mk = (i, d, title, est, done, subs) => ({
      id: 'demo' + i, title, tag: 'Study', date: iso(d), notes: '', done,
      subs: subs || [], prio: 'medium', est, kind: '', link: '', time: '',
      remind: 'off', repeat: 'never', repeatDays: [], repeatStart: '', repeatEnd: '',
      u: Date.now()
    });
    const sessions = [];
    for (let i = 0; i < 4; i++) {
      sessions.push({
        id: 'demo-s' + i,
        date: iso(addDays(t, -i)),
        start: Date.now() - (i * day) - 3600000,
        secs: i === 0 ? 40 * 60 : 50 * 60,
        manual: true
      });
    }
    const note = (i, title, sub, time, body) => ({
      id: 'demo-d' + i, title, sub, time, status: '', progress: 0, type: 'video', body, src: 'demo'
    });
    return {
      tasks: [
        mk(1, t, 'CCNA — routing fundamentals', 45, true, [
          { id: 'demo-s1', title: 'Watch the OSPF lesson', done: true },
          { id: 'demo-s2', title: 'Build it in Packet Tracer', done: true }
        ]),
        mk(2, t, 'Read 20 pages of Deep Work', 30, false, [
          { id: 'demo-s3', title: 'Pages 1–10', done: true },
          { id: 'demo-s4', title: 'Pages 11–20', done: false }
        ]),
        mk(3, t, 'SOC notes — IOC triage', 15, false),
        mk(4, addDays(t, -1), 'Packet Tracer lab', 45, true)
      ],
      sessions,
      settings: { theme: 'light', font: 'plain', goalMin: 25, dayGoalMin: 120 },
      freezes: 2,
      frozen: [iso(addDays(t, -3))],
      items: {
        apps: [
          { id: 'demo-a1', title: 'SOC Analyst — Acme', sub: 'LinkedIn', status: 'Submitted', progress: 0, time: '', type: 'video', created: Date.now() - 0.4 * day, src: 'mine', u: Date.now() },
          { id: 'demo-a2', title: 'IT Support — Nimbus', sub: 'Wuzzuf', status: 'Planned', progress: 0, time: '', type: 'video', created: Date.now() - 1.2 * day, src: 'mine', u: Date.now() },
          { id: 'demo-a3', title: 'Cybersecurity Intern — Orca', sub: 'Company site', status: 'Interview', progress: 0, time: '', type: 'video', created: Date.now() - 2.5 * day, src: 'mine', u: Date.now() },
          { id: 'demo-a4', title: 'Helpdesk — Delta', sub: 'Indeed', status: 'Rejected', progress: 0, time: '', type: 'video', created: Date.now() - 4.5 * day, src: 'mine', u: Date.now() }
        ],
        courses: [
          { id: 'demo-c1', title: 'CompTIA Security+', sub: 'Professor Messer', status: '', progress: 42, time: '', type: 'video', link: '', created: Date.now() - 6 * day, u: Date.now() },
          { id: 'demo-c2', title: 'CCNA 200-301', sub: "Jeremy's IT Lab", status: '', progress: 18, time: '', type: 'video', link: '', created: Date.now() - 10 * day, u: Date.now() },
          { id: 'demo-c3', title: 'Deep Work', sub: 'Cal Newport', status: '', progress: 65, time: '', type: 'book', link: '', created: Date.now() - 15 * day, u: Date.now() }
        ],
        daily: [
          note(1, 'OSI model', 'Seven layers, one map for every packet.', '7 Dec', 'OSI model\nSeven layers, one map for every packet.\nPhysical, data link, network, transport, session, presentation, application.\nسؤال: طبقة الـIP بتاعة الـrouting رقم كام؟'),
          note(2, 'TCP three-way handshake', 'SYN, SYN-ACK, ACK — before any data moves.', '6 Dec', 'TCP three-way handshake\nSYN, SYN-ACK, ACK — before any data moves.\nلو شفت SYN متكرر من نفس المصدر، فكّر في scan أو محاولة فتح بورتات.'),
          note(3, 'Windows Event ID 4625', 'A failed logon. Count them before you panic.', '5 Dec', 'Windows Event ID 4625\nA failed logon. Count them before you panic.\nخمس محاولات ورا بعض من IP غريب = تستاهل نظرة.')
        ]
      },
      drafts: [
        { id: 'demo-p1', name: 'Desk lamp for the setup', cat: 'Buy later', at: Date.now() - 0.3 * day, src: null, link: null },
        { id: 'demo-p2', name: 'Post idea: SOC notes', cat: 'Ideas', at: Date.now() - 1.4 * day, src: null, link: null },
        { id: 'demo-p3', name: 'Security+ course link', cat: 'Courses', at: Date.now() - 3 * day, src: null, link: 'https://example.com/secplus' }
      ],
      demo: true
    };
  }

  function normalize(o) {
    if (!o || !Array.isArray(o.tasks)) return null;
    o.tasks.forEach(t => { if (t && typeof t === 'object' && !Array.isArray(t.subs)) t.subs = []; });
    if (!o.items || typeof o.items !== 'object') o.items = {};
    for (const k of ['apps', 'courses', 'daily', 'drafts']) {
      if (!Array.isArray(o.items[k])) o.items[k] = [];
    }
    if (!Array.isArray(o.drafts)) o.drafts = [];
    if (!Array.isArray(o.sessions)) o.sessions = [];
    o.sessions = dropGone(o.sessions, o.sdel);
    o.items.apps = dropGone(o.items.apps, o.adel);
    o.items.courses = dropGone(o.items.courses, o.cdel);
    o.items.daily = dropGone(o.items.daily, o.ddel);
    o.drafts = dropGone(o.drafts, o.ddel);
    if (!o.settings || typeof o.settings !== 'object') o.settings = {};
    return o;
  }

  const gone = (map, id) => Array.isArray(map) ? map.indexOf(id) >= 0 : !!(map && map[id]);
  const dropGone = (arr, map) => (Array.isArray(arr) ? arr : []).filter(x => x && !gone(map, x.id));

  function deriveFromLive(src) {
    const s = JSON.parse(JSON.stringify(src || {}));
    const items = (src && src.items && typeof src.items === 'object') ? src.items : {};
    s.tasks = Array.isArray(src && src.tasks) ? src.tasks : [];
    s.items = Object.assign({}, items, {
      apps: dropGone(items.apps, src && src.adel),
      courses: dropGone(items.courses, src && src.cdel),
      daily: dropGone(items.daily, src && src.ddel),
      drafts: dropGone(items.drafts, src && src.ddel)
    });
    s.drafts = dropGone(Array.isArray(src && src.drafts) ? src.drafts
      : (Array.isArray(items.drafts) ? items.drafts : []), src && src.ddel);
    s.sessions = dropGone(src && src.sessions, src && src.sdel);
    s.settings = Object.assign({}, (src && src.settings) || {});
    s.derivedFrom = KEY;
    s.derivedAt = Date.now();
    return s;
  }

  function loadStore() {
    // 1. Flow's own store always wins
    let raw = null;
    try { raw = localStorage.getItem(FLOW_KEY); } catch (e) {}
    if (raw) {
      try {
        const o = normalize(JSON.parse(raw));
        if (o) { real = true; storeSource = 'flow'; return o; }
      } catch (e) {}
    }
    // 2. first run: derive once from the live app's store, read-only
    try {
      const live = localStorage.getItem(KEY);
      if (live) {
        const o = normalize(deriveFromLive(JSON.parse(live)));
        if (o) {
          real = true;
          storeSource = 'derived';
          try { localStorage.setItem(FLOW_KEY, JSON.stringify(o)); } catch (e) {}
          if (o.settings && (o.settings.theme === 'dark' || o.settings.theme === 'light')) {
            try {
              const pr = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null') || {};
              if (!pr.theme) { pr.theme = o.settings.theme; localStorage.setItem(PREFS_KEY, JSON.stringify(pr)); }
            } catch (e) {}
          }
          return o;
        }
      }
    } catch (e) {}
    // 3. nothing to derive from: demo
    real = false;
    storeSource = 'demo';
    try {
      const d = localStorage.getItem(DEMO_KEY);
      if (d) {
        const o = normalize(JSON.parse(d));
        if (o) return o;
      }
    } catch (e) {}
    const s = seed();
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }

  const TRACK_NAME = t => {
    const k = String(t || '').toLowerCase();
    if (k === 'soc') return 'SOC / Cyber';
    if (k === 'it support') return 'IT support';
    if (k === 'training') return 'Training';
    return 'Other';
  };

  async function seedApplications() {
    if (!store || store.appsSeed === 'tracker-v1') return;
    try {
      const res = await fetch('data/applications.json', { cache: 'no-cache' });
      if (!res.ok) return;
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return;
      const mapped = rows.map((x, i) => ({
        id: 'trk' + String(i).padStart(3, '0'),
        title: String(x.company || 'Unknown').trim(),
        sub: [x.role, x.source].filter(Boolean).join(' · ') || 'Not recorded',
        status: x.status === 'Applied' ? 'Submitted' : (x.status || 'Submitted'),
        track: x.track || '',
        url: x.url || null,
        progress: 0,
        time: '',
        type: 'video',
        created: x.date ? Date.parse(x.date + 'T09:00:00') : Date.now(),
        src: 'tracker',
        u: Date.now()
      }));
      store.items.apps = mapped;
      store.appsSeed = 'tracker-v1';
      store.appsSeedAt = Date.now();
      save();
      render();
    } catch (e) {}
  }

  function save() {
    // Flow never writes to wia.v1 or anything else the live app owns.
    try { localStorage.setItem(real ? FLOW_KEY : DEMO_KEY, JSON.stringify(store)); } catch (e) {}
  }

  function loadPrefs() {
    const base = {
      theme: 'light', name: '', tagline: '',
      font: 'hand', textSize: 'm', motion: false,
      about: { email: '', location: '', role: '', linkedin: '', github: '' }
    };
    try {
      const o = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
      if (o && typeof o === 'object') {
        if (o.theme === 'dark' || o.theme === 'light') base.theme = o.theme;
        if (typeof o.name === 'string') base.name = o.name.slice(0, 24);
        if (typeof o.tagline === 'string') base.tagline = o.tagline.slice(0, 48);
        if (['hand', 'clean', 'plain'].includes(o.font)) base.font = o.font;
        if (['s', 'm', 'l'].includes(o.textSize)) base.textSize = o.textSize;
        base.motion = !!o.motion;
        if (o.about && typeof o.about === 'object') base.about = Object.assign(base.about, o.about);
      }
    } catch (e) {}
    return base;
  }

  function applyPrefs() {
    const r = document.documentElement;
    r.dataset.font = prefs.font || 'hand';
    r.dataset.size = prefs.textSize || 'm';
    r.dataset.motion = prefs.motion ? 'reduce' : 'full';
  }

  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function applyTheme() {
    const dark = prefs.theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0D1714' : '#EEF3F0');
  }

  /* ── derives ───────────────────────────────────────────── */
  const tasksOn = d => store.tasks.filter(t => t.date === d);
  const dayOf = v => String(v == null ? '' : v).slice(0, 10);
  const sessionSecs = s => {
    if (!s) return 0;
    const n = Number(s.secs);
    if (Number.isFinite(n) && n > 0) return n;
    const a = Number(s.start), b = Number(s.end);
    if (Number.isFinite(a) && Number.isFinite(b) && b > a) return Math.round((b - a) / 1000);
    return 0;
  };
  const sessionsOn = d => (store.sessions || []).filter(s => s && dayOf(s.date) === d);
  const minutesOn = d => Math.round(sessionsOn(d).reduce((a, s) => a + sessionSecs(s), 0) / 60);
  const totalSecs = () => (store.sessions || []).reduce((a, s) => a + sessionSecs(s), 0);
  const goal = () => Number(store.settings && store.settings.dayGoalMin) || 120;
  const freezes = () => Number(store.freezes) || 0;

  function streak() {
    let n = 0;
    let d = new Date();
    if (!sessionsOn(iso(d)).length) d = addDays(d, -1);
    for (let i = 0; i < 400; i++) {
      if (sessionsOn(iso(d)).length) { n++; d = addDays(d, -1); }
      else break;
    }
    return n;
  }

  function dayStatus(dateStr) {
    const tasks = tasksOn(dateStr);
    const min = minutesOn(dateStr);
    if ((store.frozen || []).includes(dateStr)) return 'frozen';
    if (min > 0 || (tasks.length && tasks.every(t => t.done))) return 'done';
    if (dateStr === TODAY && running) return 'planned';
    if (dateStr < TODAY && tasks.length) return 'miss';
    if (tasks.length) return 'planned';
    return '';
  }

  /* ── items ─────────────────────────────────────────────── */
  const items = () => store.items;
  const apps = () => items().apps || [];
  const courses = () => items().courses || [];
  const dailyItems = () => items().daily || [];
  const drafts = () => store.drafts || [];

  const uid = () => 'v3' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const createdOf = it => Number(it.created || it.u || it.at || 0);

  function trackOf(title) {
    const s = String(title || '').toLowerCase();
    if (/(soc|cyber|security|siem|threat|pentest|penetration)/.test(s)) return 'SOC / Cyber';
    if (/(train|instructor|teacher|coach|mentor)/.test(s)) return 'Training';
    if (/(support|help ?desk|service desk|desktop|it specialist|network|sysadmin|system admin)/.test(s)) return 'IT support';
    return 'Other';
  }

  const statusKey = s => String(s || '').toLowerCase();

  function catClass(cat) {
    const k = String(cat || '').toLowerCase();
    if (k.startsWith('buy')) return 'cat-buy';
    if (k.startsWith('idea')) return 'cat-ideas';
    if (k.startsWith('course')) return 'cat-courses';
    return '';
  }

  const COURSE_TYPES = { video: 'Videos', book: 'Books', path: 'Paths' };
  const APP_STATUSES = ['Planned', 'Submitted', 'Interview', 'Rejected', 'Offer'];
  const DRAFT_CATS = ['Buy later', 'Ideas', 'Courses'];

  function sortedApps() { return [...apps()].sort((a, b) => createdOf(b) - createdOf(a)); }
  function sortedCourses() { return [...courses()].sort((a, b) => createdOf(b) - createdOf(a)); }
  function sortedDrafts() { return [...drafts()].sort((a, b) => (b.at || 0) - (a.at || 0)); }

  function dailyParagraphs(it) {
    const raw = String(it.body || '').split('\n').map(s => s.trim()).filter(Boolean);
    if (raw[0] && raw[0] === it.title) raw.shift();
    if (raw[0] && raw[0] === it.sub) raw.shift();
    return raw;
  }

  function hostOf(link) {
    try { return new URL(link).hostname.replace(/^www\./, ''); } catch (e) { return 'open link'; }
  }
  function safeLink(raw) {
    const s = String(raw || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  /* ── ui state ──────────────────────────────────────────── */
  const ROUTES = ['tasks', 'apps', 'courses', 'drafts', 'daily', 'profile', 'settings', 'calendar', 'course', 'achievements', 'history', 'review'];
  const HELLO = ['Small steps', "Let's begin", 'One thing', 'Steady on', 'Begin here', 'Here we go'];
  const YT_API = 'https://wia-yt.yousefmuhammad217.workers.dev';
  const REAL_TABS = ['tasks', 'apps', 'courses', 'drafts', 'daily'];
  const S = {
    date: TODAY,
    tab: 'tasks',
    lastTab: 'tasks',
    openMenu: null,
    openSubs: null,
    sheet: null,
    viewer: null,
    est: 25,
    appFilter: 'all',
    draftCat: 'all',
    courseFilter: 'all',
    focusOpen: false,
    focusDone: false,
    focusInfo: null,
    calMonth: '',
    openCourse: null,
    courseLoad: null,
    courseErr: null,
    courseId: null
  };
  let prefs = loadPrefs();
  let running = null;
  let ticker = 0;
  let notifOpen = false;
  let duckTapIdx = 0;
  let duckBoopTimer = 0;

  /* ── copy ──────────────────────────────────────────────── */
  function statusFor(dateStr) {
    const tasks = tasksOn(dateStr);
    const min = minutesOn(dateStr);
    const g = goal();
    if (dateStr > TODAY) return ['Still blank.', 'Plan a small step.'];
    if (dateStr < TODAY) {
      if (!min && !tasks.length) return ['A quiet day.', 'Leave it there.'];
      if (min >= g) return ['Goal met.', 'Take the win.'];
      if (min > 0) return ['A day in review.', 'Whatever it held.'];
      return ['A quiet day.', 'Leave it there.'];
    }
    if (min >= g) return ['Goal met.', 'Take the win.'];
    if (tasks.length && tasks.every(t => t.done)) return ['Day closed.', 'Rest is earned.'];
    if (min > 0) return ['Behind, not out.', 'Keep the thread.'];
    if (new Date().getHours() < 12) return ['Fresh start.', 'Small steps count.'];
    return ['The day is open.', 'Begin where you are.'];
  }

  /* EN-START — display-only English for records that hold Arabic text.
     The stored string is never changed; only what the screen shows. */
  const ARX = /[\u0600-\u06FF]/;
  const ARD = v => String(v).replace(/[\u0660-\u0669]/g, c => String.fromCharCode(0x30 + c.charCodeAt(0) - 0x0660));
  const DAY_AR = { 'السبت': 'Sat', 'الأحد': 'Sun', 'الاثنين': 'Mon', 'الثلاثاء': 'Tue', 'الأربعاء': 'Wed', 'الخميس': 'Thu', 'الجمعة': 'Fri' };
  const EN_RULES = [
    [/الترقيم هو رقم الصفحة المطبوع داخل الكتاب، وليس عدّاد PDF\./g, 'Page numbers are the printed numbers inside the book, not the PDF counter.'],
    [/البداية المصححة بناءً على كلامك هي/g, 'The corrected start, per what you said, is'],
    [/والصفحات 124–173 غير مطلوبة في هذه الخطة\./g, 'and pages 124-173 are not part of this plan.'],
    [/حصة القراءة الحالية جزء/g, 'This reading slot is part'],
    [/اقرأ الصفحات ([\d]+) إلى ([\d]+) شاملًا\./g, 'Read pages $1 to $2 inclusive.'],
    [/في النسخة المرسلة تقابل صفحات PDF ([\d]+) إلى ([\d]+)\./g, 'In the copy you sent that is PDF pages $1 to $2.'],
    [/٣٠ دقيقة ملاحظات وتطبيق على موضوع اليوم/g, '30 min of notes and practice on today\'s topic'],
    [/دقيقة ملاحظات وتطبيق على موضوع اليوم/g, 'min of notes and practice on today\'s topic'],
    [/مراجعة الأسبوع/g, 'Weekly review'],
    [/المهام اللي فاتت/g, 'the tasks I missed'],
    [/كتاب مصطفى يحيى/g, 'Mostafa Yahya book'],
    [/نهاية محتوى الكتاب/g, 'end of the book'],
    [/الأجهزة والتحكم عن بعد والصلاحيات/g, 'devices, remote control and permissions'],
    [/استرجاع الباسورد والكلاود/g, 'password and cloud recovery'],
    [/سرقة الباسوردات والهاش/g, 'password and hash theft'],
    [/السيكيوريتي والهجمات/g, 'security and attacks'],
    [/أهم فيديوهات للـ SOC/g, 'key videos for the SOC'],
    [/حماية السويتش/g, 'switch security'],
    [/أول قضية LetsDefend/g, 'first LetsDefend case'],
    [/طبق اللاب/g, 'do the lab'],
    [/لاب شامل/g, 'full lab'],
    [/لابين/g, 'two labs'],
    [/وأول/g, 'and first '],
    [/ويندوز سيرفر/g, 'Windows Server'],
    [/إعداد Active Directory الأولي/g, 'initial Active Directory setup'],
    [/على VM/g, 'on a VM'],
    [/كورس شبكات الجديد من الصفر للاحتراف ٢٠٢٥/g, 'new networking course from zero to pro 2025'],
    [/الكورس الجديد/g, ''],
    [/مينوكسيديل حلو/g, 'Nice minoxidil'],
    [/فيديوهين/g, 'two videos'],
    [/فيديو/g, 'video'],
    [/كتاب/g, 'Book'],
    [/درس/g, 'lesson'],
    [/اختياري/g, 'optional'],
    [/لاب/g, 'lab'],
    [/صفحة/g, 'pages'],
    [/\bص\s/g, 'pp. '],
    [/اليوم/g, 'Day'],
    [/يوم/g, 'Day'],
    [/ إلى /g, ' to '],
    [/ لـ /g, ' to '],
    [/ و /g, ' and '],
    [/،/g, ','],
    [/1 pages/g, '1 page'],
    [/[“”]/g, '"']
  ];
  function enLine(x) {
    let v = ARD(String(x == null ? '' : x));
    if (!ARX.test(v)) return v;
    for (const [re, to] of EN_RULES) v = v.replace(re, to);
    for (const k in DAY_AR) v = v.split(k).join(DAY_AR[k]);
    v = v.replace(/[\u0600-\u06FF\u064B-\u0652]+/g, ' ');
    v = v.replace(/\(\s*\)/g, '').replace(/\s+([,.;:])/g, '$1').replace(/,\s*,/g, ',').replace(/\s{2,}/g, ' ').replace(/^[\s,;:]+|[\s,;:]+$/g, '').trim();
    return v;
  }
  function en(x) {
    const raw = String(x == null ? '' : x);
    if (!ARX.test(raw)) return raw;
    if (raw.indexOf('\n') < 0) return enLine(raw) || 'Task';
    const kept = raw.split('\n').map(l => (ARX.test(l) ? enLine(l) : l.trim())).filter(l => l && l.length);
    return kept.join('\n') || 'Arabic note kept on your device.';
  }
  /* EN-END */

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const icon = id => `<svg class="ic" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const iconFor = kind => ({ task: 'tasks', app: 'apps', course: 'courses', draft: 'drafts', daily: 'daily' }[kind] || 'tasks');

  /* ── ring ──────────────────────────────────────────────── */
  const RING_R = 52;
  const RING_C = 2 * Math.PI * RING_R;

  function ringMarkup() {
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <circle class="ring-track" cx="60" cy="60" r="${RING_R}"/>
      <circle class="ring-fill" id="ringFill" cx="60" cy="60" r="${RING_R}"
        stroke-dasharray="${RING_C.toFixed(1)}" stroke-dashoffset="${RING_C.toFixed(1)}"/>
    </svg>`;
  }

  function paintRing(p) {
    const f = $('#ringFill');
    if (!f) return;
    const v = Math.max(0, Math.min(1, p));
    f.style.strokeDashoffset = (RING_C * (1 - v)).toFixed(1);
  }

  const clock = ms => {
    const t = Math.max(0, Math.ceil(ms / 1000));
    return pad(Math.floor(t / 60)) + ':' + pad(t % 60);
  };

  /* ── shared view bits ──────────────────────────────────── */
  function pageHead(title, sub, addKind, addLabel) {
    return `
    <header class="page-head">
      <div>
        <h1>${esc(title)}</h1>
        ${sub ? `<p class="head-sub">${esc(sub)}${real ? '' : ' · <span class="pv">preview data</span>'}</p>` : (real ? '' : '<p class="head-sub"><span class="pv">preview data</span></p>')}
      </div>
      ${addKind ? `<button class="add" data-add="${addKind}" aria-label="${esc(addLabel || 'Add')}">${icon('plus')}</button>` : ''}
    </header>`;
  }

  function emptyBlock(title, sub, actionLabel, addKind) {
    return `<div class="empty">
      <span class="empty-ico">${icon(addKind ? iconFor(addKind) : iconFor(S.tab === 'tasks' ? 'task' : S.tab))}</span>
      <p class="empty-title">${esc(title)}</p>
      <p class="empty-sub">${esc(sub)}</p>
      ${addKind ? `<button class="btn-soft" data-add="${addKind}">${esc(actionLabel)}</button>` : ''}
    </div>`;
  }

  function railChips(options, current, kind) {
    return `<div class="pills" role="tablist" aria-label="Filter">` + options.map(op => {
      const val = typeof op === 'string' ? op : op.value;
      const label = typeof op === 'string' ? op : op.label;
      const on = current === val;
      return `<button class="pill${on ? ' on' : ''}" data-${kind}="${esc(val)}" role="tab" aria-selected="${on}">${esc(label)}</button>`;
    }).join('') + `</div>`;
  }

  /* ── tasks ─────────────────────────────────────────────── */
  function tasksHead(dateStr) {
    const d = parseISO(dateStr);
    const isToday = dateStr === TODAY;
    const tasks = tasksOn(dateStr);
    const done = tasks.filter(t => t.done).length;
    const bits = [DOW[d.getDay()]];
    if (tasks.length) bits.push(done + ' of ' + tasks.length + ' done');
    const sub = isToday ? HELLO[d.getDate() % HELLO.length] : bits.join(' · ');
    return `<header class="page-head">
      <div>
        <h1>${d.getDate()} ${MONTH_FULL[d.getMonth()]}</h1>
        <p class="head-sub">${sub}</p>
      </div>
      <button class="add" data-add="task" aria-label="Add task">${icon('plus')}</button>
    </header>`;
  }

  function heroMarkup(dateStr) {
    const min = minutesOn(dateStr);
    const g = goal();
    const tasks = tasksOn(dateStr);
    const done = tasks.filter(t => t.done).length;
    const sessions = sessionsOn(dateStr).length;
    const open = tasks.length - done;
    const left = Math.max(0, g - min);
    const [l1, l2] = statusFor(dateStr);
    const p = g > 0 ? Math.min(1, min / g) : 0;
    const isToday = dateStr === TODAY;
    const showTimer = running && isToday;
    const note = !isToday ? 'Viewing ' + shortDate(dateStr)
      : !tasks.length ? 'Nothing planned yet'
      : open === 0 ? 'All tasks done'
      : open + ' open task' + (open === 1 ? '' : 's');
    const num = showTimer ? clock(remainingMs()) : min;
    const cap = showTimer ? (running.paused ? 'paused' : 'remaining') : 'of ' + g + ' min';
    const kicker = isToday ? "Today's focus" : dateStr > TODAY ? 'Looking ahead' : 'A day in review';

    return `
    <section class="hero">
      <div class="hero-top">
        <div>
          <span class="hero-kicker">${kicker}</span>
          <p class="hero-say">${esc(l1)}<br><span>${esc(l2.replace(/\.$/, ''))}<i>.</i></span></p>
          <span class="hero-note">${esc(note)}</span>
        </div>
        <div class="ring" role="img" aria-label="${min} of ${g} minutes">
          ${ringMarkup()}
          <div class="ring-core">
            <b id="ringNum"${showTimer ? ' class="time"' : ''}>${num}</b>
            <span id="ringCap">${cap}</span>
          </div>
        </div>
      </div>
      <dl class="hero-stats">
        <div><dt>Left</dt><dd id="lgLeft">${left}<small>m</small></dd></div>
        <div><dt>Sessions</dt><dd id="lgSessions">${sessions}</dd></div>
        <div><dt>Tasks</dt><dd>${done}<small>/${tasks.length}</small></dd></div>
      </dl>
      <button class="hero-cta${showTimer ? ' is-run' : ''}" data-act="start" id="cta">
        ${icon('play').replace('class="ic"', 'class="ic cta-play"')}
        ${icon('stop').replace('class="ic"', 'class="ic cta-stop"')}
        <span id="ctaLabel">${showTimer ? 'Back to focus · ' + clock(remainingMs()) : isToday ? 'Start ' + SESSION_MIN + ' min' : 'Back to today'}</span>
      </button>
    </section>`;
  }

  function tasksMarkup(dateStr) {
    const tasks = tasksOn(dateStr);
    const done = tasks.filter(t => t.done).length;
    const isToday = dateStr === TODAY;

    const body = tasks.length ? `<ul class="tasklist">` + tasks.map(t => {
      const subs = t.subs || [];
      const sdone = subs.filter(s => s.done).length;
      const open = S.openSubs === t.id;
      return `
      <li class="task${t.done ? ' done' : ''}" data-id="${esc(t.id)}">
        <div class="task-row">
          <button class="tcheck" data-act="toggle" aria-pressed="${t.done}" aria-label="${t.done ? 'Mark not done' : 'Mark done'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg>
          </button>
          <div class="tmain">
            <span class="ttitle" dir="auto">${esc(en(t.title))}</span>
            <div class="tmeta">
              ${t.tag && t.tag !== 'General' ? `<span class="ttag${t.prio === 'high' ? ' hi' : ''}" dir="auto">${esc(t.tag)}</span><i class="tdot" aria-hidden="true"></i>` : (t.prio === 'high' ? '<span class="ttag hi">High</span><i class="tdot" aria-hidden="true"></i>' : '')}
              ${t.est ? `<span class="test">${t.est}m</span><i class="tdot" aria-hidden="true"></i>` : ''}
              <button class="tsubs${subs.length ? ' has' : ''}${open ? ' open' : ''}" data-act="subs" aria-expanded="${open}" aria-label="${subs.length ? sdone + ' of ' + subs.length + ' subtasks' : 'Add a subtask'}">
                ${subs.length ? `<span>${sdone}/${subs.length} subtask${subs.length === 1 ? '' : 's'}</span>${icon('chev')}` : `${icon('plus')}<span>Add subtask</span>`}
              </button>
            </div>
          </div>
          <button class="tmore" data-act="menu" aria-label="Task options" aria-expanded="${S.openMenu === t.id}">${icon('more')}</button>
          ${S.openMenu === t.id ? `<div class="tmenu" role="menu">
            ${!t.done && isToday ? `<button data-act="rowstart" role="menuitem">Focus ${SESSION_MIN} min</button>` : ''}
            <button class="danger" data-act="delete" role="menuitem">Delete task</button>
          </div>` : ''}
        </div>
        ${open ? `<div class="subs">
          ${subs.map(s => `<div class="sub-row${s.done ? ' done' : ''}" data-sub="${esc(s.id)}">
            <button class="subcheck" data-act="sub-toggle" aria-pressed="${s.done}" aria-label="${s.done ? 'Mark step not done' : 'Mark step done'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg>
            </button>
            <span class="sub-t" dir="auto">${esc(en(s.title))}</span>
            <button class="sub-x" data-act="sub-del" aria-label="Remove step">${icon('x')}</button>
          </div>`).join('')}
          <div class="sub-add">
            <input class="sub-input" data-sub-input="${esc(t.id)}" type="text" dir="auto" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="${subs.length ? 'Add another step…' : 'Add a step…'}">
            <button data-act="sub-add" aria-label="Add subtask">${icon('plus')}</button>
          </div>
        </div>` : ''}
      </li>`;
    }).join('') + `</ul>`
      : emptyBlock('Nothing here yet', 'Add the first task for this day.', 'Add task', 'task');

    return `
    <section class="block">
      <div class="block-head">
        <h2>Tasks</h2>
        <span class="count">${done} / ${tasks.length}</span>
      </div>
      ${body}
    </section>`;
  }

  function weekMarkup() {
    const base = parseISO(S.date);
    const start = addDays(base, -((base.getDay() + 6) % 7) - 7);
    const cells = [];
    for (let i = 0; i < 21; i++) {
      const d = addDays(start, i);
      const ds = iso(d);
      const st = dayStatus(ds);
      const cls = ['day'];
      if (st) cls.push('s-' + st);
      if (ds === S.date) cls.push('on');
      if (ds > TODAY) cls.push('future');
      cells.push(`<button class="${cls.join(' ')}" data-date="${ds}" aria-label="${longDate(ds)}"${ds === S.date ? ' aria-current="date"' : ''}>
        <span class="dow">${DOW1[(d.getDay() + 6) % 7]}</span>
        <span class="num">${d.getDate()}</span>
        <span class="dot ${st}"></span>
      </button>`);
    }
    return `
    <section class="block">
      <div class="block-head days-head">
        <h2>Days</h2>
        <button class="meta cal-btn" data-cal="open" aria-label="Open calendar">
          <span>${MONTH_FULL[base.getMonth()]} · swipe</span>${icon('cal')}
        </button>
      </div>
      <div class="week" id="weekStrip">${cells.join('')}</div>
      <div class="week-legend" aria-hidden="true">
        <span><i class="done"></i>Done</span>
        <span><i class="miss"></i>Missed</span>
        <span><i class="frozen"></i>Frozen</span>
        <span><i class="planned"></i>Planned</span>
      </div>
    </section>`;
  }

  function centerWeek() {
    const strip = $('#weekStrip');
    if (!strip) return;
    const on = strip.querySelector('.day.on');
    if (!on) return;
    const sr = strip.getBoundingClientRect();
    const br = on.getBoundingClientRect();
    strip.scrollLeft += br.left - sr.left - (strip.clientWidth - br.width) / 2;
  }

  function calMonthDate() {
    if (!S.calMonth) S.calMonth = S.date.slice(0, 7);
    const p = S.calMonth.split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, 1);
  }

  function calendarView() {
    const first = calMonthDate();
    const y = first.getFullYear();
    const m = first.getMonth();
    const pad = (first.getDay() + 6) % 7;
    const total = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < pad; i++) cells.push('<span class="cal-pad" aria-hidden="true"></span>');
    for (let d = 1; d <= total; d++) {
      const ds = iso(new Date(y, m, d));
      const st = dayStatus(ds);
      const n = tasksOn(ds).length;
      const cls = ['cal-day'];
      if (st) cls.push('s-' + st);
      if (ds === S.date) cls.push('on');
      if (ds === TODAY) cls.push('today');
      if (ds > TODAY) cls.push('future');
      const dots = n ? new Array(Math.min(n, 3)).fill('<i class="cd ' + (st || 'planned') + '"></i>').join('') : '';
      cells.push(`<button class="${cls.join(' ')}" data-cal-day="${ds}" aria-label="${longDate(ds)}"${ds === S.date ? ' aria-current="date"' : ''}>
        <span class="cnum">${d}</span><span class="cdots">${dots}</span>
      </button>`);
    }
    const sel = tasksOn(S.date);
    const rows = sel.length ? sel.map(t => `
      <li class="cal-task${t.done ? ' done' : ''}">
        <span class="cal-check${t.done ? ' on' : ''}">${t.done ? icon('check') : ''}</span>
        <span class="cal-tt" dir="auto">${esc(en(t.title))}</span>
      </li>`).join('') : '<li class="cal-empty">Nothing planned for this day.</li>';
    return `<header class="page-head cal-page-head">
      <div>
        <h1>Calendar</h1>
        <p class="head-sub">${longDate(S.date)}</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    <section class="block">
      <div class="cal-head">
        <button class="cal-arrow" data-cal="prev" aria-label="Previous month">${icon('back')}</button>
        <b class="cal-title">${MONTH_FULL[m]} ${y}</b>
        <button class="cal-arrow" data-cal="next" aria-label="Next month">${icon('chev')}</button>
      </div>
      <div class="cal-dow">${DOW1.map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cal-grid">${cells.join('')}</div>
    </section>
    <section class="block">
      <div class="block-head">
        <h2>Tasks</h2>
        <span class="count">${sel.filter(t => t.done).length} / ${sel.length}</span>
      </div>
      <ul class="cal-tasks">${rows}</ul>
    </section>`;
  }

  function shiftMonth(dir) {
    const d = parseISO(S.date);
    const t = new Date(d.getFullYear(), d.getMonth() + dir, 1);
    const dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    S.date = iso(new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), dim)));
    S.openMenu = null;
    S.openSubs = null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function wireWeekSwipe() {
    const strip = $('#weekStrip');
    if (!strip) return;
    let x0 = null, y0 = null;
    strip.addEventListener('touchstart', e => {
      const t = e.touches[0];
      if (!t) return;
      x0 = t.clientX; y0 = t.clientY;
    }, { passive: true });
    strip.addEventListener('touchend', e => {
      if (x0 == null) return;
      const t = e.changedTouches[0];
      if (!t) { x0 = null; return; }
      const dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) shiftMonth(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  function tasksView() {
    return tasksHead(S.date) + heroMarkup(S.date) + weekMarkup() + tasksMarkup(S.date);
  }

  /* ── apps ──────────────────────────────────────────────── */
  function appsView() {
    const all = sortedApps();
    const total = all.length;
    const interviews = all.filter(a => a.status === 'Interview').length;
    const last7 = all.filter(a => createdOf(a) >= Date.now() - 7 * 86400000).length;
    const filtered = S.appFilter === 'all' ? all : all.filter(a => a.status === S.appFilter);

    const trackNames = ['IT support', 'SOC / Cyber', 'Training'];
    const counts = { Other: 0 };
    trackNames.forEach(n => counts[n] = 0);
    all.forEach(a => {
      const tr = a.track ? TRACK_NAME(a.track) : trackOf(a.title);
      counts[tr] = (counts[tr] || 0) + 1;
    });
    const rows = [];
    trackNames.forEach((name, i) => {
      const n = counts[name] || 0;
      const pct = total ? Math.round(n / total * 100) : 0;
      const color = i === 0 ? 'var(--brand)' : i === 1 ? 'var(--indigo)' : 'var(--amber)';
      rows.push(`<div class="track"><span class="tname">${name}</span><span class="tbar"><i style="width:${pct}%;background:${color}"></i></span><span class="tpct">${pct}%</span></div>`);
    });
    if (counts.Other) {
      const pct = Math.round(counts.Other / total * 100);
      rows.push(`<div class="track"><span class="tname">Other</span><span class="tbar"><i style="width:${pct}%;background:var(--muted)"></i></span><span class="tpct">${pct}%</span></div>`);
    }

    const list = filtered.length ? `<div class="list-card"><div class="list-stack">` + filtered.map(a => {
      const k = statusKey(a.status);
      const tint = k === 'interview' ? ' amber' : k === 'rejected' ? ' coral' : k === 'submitted' ? ' indigo' : '';
      const initial = (a.title || '?').trim().charAt(0).toUpperCase() || '?';
      return `<button class="app-row" data-app="${esc(a.id)}">
        <span class="ini${tint}">${esc(initial)}</span>
        <span class="app-main">
          <b dir="auto">${esc(a.title)}</b>
          <small dir="auto">${esc(a.sub || 'No source')} · ${stamp(createdOf(a))}</small>
        </span>
        <span class="st st-${k || 'planned'}"><i></i>${esc(a.status || 'Planned')}</span>
      </button>`;
    }).join('') + `</div></div>`
      : emptyBlock('No applications here', 'Nothing matches this filter yet.', '', '');

    return pageHead('Applications', total ? `${total} logged · ${last7} this week` : 'The pipeline is open', 'app', 'Add application')
      + `<div class="tiles">
          <div class="tile tile-brand"><span class="tile-ico">${icon('apps')}</span><b>${total}</b><span class="tile-lbl">Total</span></div>
          <div class="tile tile-indigo"><span class="tile-ico">${icon('chat')}</span><b>${interviews}</b><span class="tile-lbl">Interviews</span></div>
          <div class="tile tile-amber"><span class="tile-ico">${icon('daily')}</span><b>${last7}</b><span class="tile-lbl">This week</span></div>
        </div>
        <section class="block">
          <div class="block-head"><h2>Tracks</h2><span class="meta">by role</span></div>
          <div class="card pad"><div class="tracks">${rows.join('')}</div></div>
        </section>
        <section class="block">
          <div class="block-head"><h2>Pipeline</h2><span class="meta">${filtered.length} of ${total}</span></div>
          ${railChips([{ value: 'all', label: 'All' }, { value: 'Planned', label: 'Planned' }, { value: 'Submitted', label: 'Submitted' }, { value: 'Interview', label: 'Interview' }, { value: 'Offer', label: 'Offer' }, { value: 'Rejected', label: 'Rejected' }], S.appFilter, 'filter')}
          ${list}
        </section>`;
  }

  /* ── courses ───────────────────────────────────────────── */
  function coursesView() {
    const all = sortedCourses();
    const total = all.length;
    const avg = total ? Math.round(all.reduce((a, c) => a + (Number(c.progress) || 0), 0) / total) : 0;
    const active = all.filter(c => (Number(c.progress) || 0) > 0 && (Number(c.progress) || 0) < 100).length;
    const list = S.courseFilter === 'all' ? all : all.filter(c => (c.type || 'video') === S.courseFilter);
    const featured = S.courseFilter === 'all' ? all.find(c => { const p = Number(c.progress) || 0; return p > 0 && p < 100; }) : null;

    const featureMarkup = featured ? `<button class="continue" data-course="${esc(featured.id)}">
      <span class="continue-top">
        <span class="continue-ico">${icon('book')}</span>
        <span class="continue-kn">Pick up where you left off</span>
        <span class="continue-pct">${Math.max(0, Math.min(100, Number(featured.progress) || 0))}%</span>
      </span>
      <b dir="auto">${esc(featured.title)}</b>
      ${featured.sub ? `<span class="continue-sub" dir="auto">${esc(featured.sub)}</span>` : ''}
      <span class="continue-bar"><i style="width:${Math.max(0, Math.min(100, Number(featured.progress) || 0))}%"></i></span>
    </button>` : '';

    const listMarkup = list.length ? `<div class="list-card"><div class="list-stack">` + list.map(c => {
      const type = c.type || 'video';
      const p = Math.max(0, Math.min(100, Number(c.progress) || 0));
      return `<button class="course-row" data-course="${esc(c.id)}">
        <span class="type-ico ${type}">${icon(type === 'book' ? 'book' : type === 'path' ? 'path' : 'video')}</span>
        <span class="cbody">
          <b dir="auto">${esc(c.title)}</b>
          ${c.sub ? `<small dir="auto">${esc(c.sub)}</small>` : ''}
          <span class="bar"><i style="width:${p}%"></i></span>
        </span>
        <span class="cpct">${p}%</span>
        <span class="cchev">${icon('chev')}</span>
      </button>`;
    }).join('') + `</div></div>`
      : emptyBlock(total ? 'Nothing in this shelf' : 'The shelf is empty',
          total ? 'No courses of this type yet.' : 'Add the first course you are working through.',
          total ? '' : 'Add course', total ? '' : 'course');

    return pageHead('Courses', total ? `${active} in progress · ${avg}% average` : 'Books, videos, and paths', 'course', 'Add course')
      + featureMarkup
      + (total ? `<div class="pills-wrap">${railChips([{ value: 'all', label: 'All' }, { value: 'video', label: 'Videos' }, { value: 'book', label: 'Books' }, { value: 'path', label: 'Paths' }], S.courseFilter, 'ctype')}</div>` : '')
      + listMarkup;
  }

  /* ── drafts ────────────────────────────────────────────── */
  function draftsView() {
    const all = sortedDrafts();
    const total = all.length;
    const filtered = S.draftCat === 'all' ? all : all.filter(d => d.cat === S.draftCat);

    const grid = filtered.length ? `<div class="drafts-grid">` + filtered.map(d => {
      const initial = (d.name || '·').trim().charAt(0).toUpperCase() || '·';
      return `<button class="draft" data-draft="${esc(d.id)}">
        <span class="draft-thumb ${catClass(d.cat)}">
          ${d.src ? `<img src="${esc(d.src)}" alt="">` : `<span class="init">${esc(initial)}</span>`}
          <span class="draft-cat">${esc(d.cat || 'Ideas')}</span>
        </span>
        <span class="draft-body">
          <span class="draft-name" dir="auto">${esc(en(d.name) || 'Untitled')}</span>
          <span class="draft-meta">${stamp(d.at)}</span>
        </span>
      </button>`;
    }).join('') + `</div>`
      : emptyBlock(total ? 'Nothing in this folder' : 'No drafts yet',
          total ? 'Try another category.' : 'Save links, photos, and things to buy later.',
          total ? '' : 'Save draft', total ? '' : 'draft');

    return pageHead('Drafts', total ? `${total} saved` : 'For later, ideas, and course links', 'draft', 'Save draft')
      + railChips([{ value: 'all', label: 'All' }, ...DRAFT_CATS.map(c => ({ value: c, label: c }))], S.draftCat, 'cat')
      + `<div class="drafts-wrap">${grid}</div>`;
  }

  /* ── daily ─────────────────────────────────────────────── */
  function dailyView() {
    const all = dailyItems();
    const total = all.length;
    const feature = all[0];
    const earlier = all.slice(1);

    if (!total) {
      return pageHead('Daily', 'One note a day', 'daily', 'Add note')
        + emptyBlock('No notes yet', 'Write the first thing worth keeping.', 'Add note', 'daily');
    }

    const featureMarkup = `<button class="daily-feature" data-daily="${esc(feature.id)}">
      <span class="df-date">${esc(feature.time || stamp(createdOf(feature)))}</span>
      <h3 dir="auto">${esc(en(feature.title))}</h3>
      ${feature.sub ? `<p dir="auto">${esc(feature.sub)}</p>` : ''}
      <span class="df-cta">Read note ${icon('chev')}</span>
    </button>`;

    const earlierMarkup = earlier.length ? `<section class="block">
      <div class="block-head"><h2>Earlier</h2><span class="meta">${earlier.length} note${earlier.length === 1 ? '' : 's'}</span></div>
      <div class="list-card"><div class="list-stack">
        ${earlier.map(it => `<button class="daily-row" data-daily="${esc(it.id)}">
          <span class="d-date">${esc(it.time || stamp(createdOf(it)))}</span>
          <span class="dmain"><b dir="auto">${esc(en(it.title))}</b>${it.sub ? `<small dir="auto">${esc(it.sub)}</small>` : ''}</span>
          <span class="dchev">${icon('chev')}</span>
        </button>`).join('')}
      </div></div>
    </section>` : '';

    return pageHead('Daily', `${total} note${total === 1 ? '' : 's'} · newest first`, 'daily', 'Add note')
      + featureMarkup
      + earlierMarkup;
  }

  /* ── profile / settings ────────────────────────────────── */
  function profileName() {
    const fromPrefs = (prefs.name || '').trim();
    if (fromPrefs) return fromPrefs;
    const fromStore = store && store.settings && typeof store.settings.name === 'string'
      ? store.settings.name.trim() : '';
    if (fromStore) return fromStore;
    return 'Yousef';
  }

  function focusByDay() {
    const map = {};
    (store.sessions || []).forEach(s => {
      const d = dayOf(s.date);
      if (!d) return;
      const secs = sessionSecs(s);
      if (secs <= 0) return;
      map[d] = (map[d] || 0) + secs;
    });
    return map;
  }

  const fmtDur = secs => {
    const m = Math.round(secs / 60);
    if (m < 60) return m + 'm';
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? h + 'h ' + r + 'm' : h + 'h';
  };

  function heatGrid(weeks, metric) {
    const today = parseISO(TODAY);
    const dow = (today.getDay() + 6) % 7;
    const end = addDays(today, 6 - dow);
    const start = addDays(end, -(weeks * 7 - 1));
    const byDay = focusByDay();
    const cells = [];
    let max = 0;
    for (let i = 0; i < weeks * 7; i++) {
      const d = addDays(start, i);
      const ds = iso(d);
      let v = -1;
      if (ds <= TODAY) {
        if (metric === 'focus') v = Math.round((byDay[ds] || 0) / 60);
        else if (metric === 'study') v = tasksOn(ds).filter(t => t.done && t.tag && t.tag !== 'General').length;
        else v = tasksOn(ds).filter(t => t.done).length;
        if (v > max) max = v;
      }
      cells.push({ ds, v });
    }
    const lvlOf = v => {
      if (v < 0) return 'x';
      if (!v) return 0;
      if (max <= 0) return 1;
      if (v <= max * 0.25) return 1;
      if (v <= max * 0.5) return 2;
      if (v <= max * 0.8) return 3;
      return 4;
    };
    const cols = [];
    const months = [];
    let lastMonth = -1;
    for (let w = 0; w < weeks; w++) {
      const first = parseISO(cells[w * 7].ds);
      if (first.getMonth() !== lastMonth) {
        lastMonth = first.getMonth();
        months.push({ w, label: MONTH[lastMonth] });
      }
      const col = [];
      for (let k = 0; k < 7; k++) {
        const c = cells[w * 7 + k];
        col.push(`<span class="hm-c l${lvlOf(c.v)}" title="${c.ds}${c.v > 0 ? ' · ' + c.v : ''}"></span>`);
      }
      cols.push(`<span class="hm-w">${col.join('')}</span>`);
    }
    const monthRow = `<div class="hm-months">${months.map(m => `<span style="left:${(m.w / weeks) * 100}%">${m.label}</span>`).join('')}</div>`;
    return { grid: `<div class="hm-scroll"><div class="hm">${cols.join('')}</div>${monthRow}</div>`, months };
  }

  function profileView() {
    const name = profileName();
    const tagline = (prefs.tagline || '').trim() || 'One line about you';
    const byDay = focusByDay();
    const days = Object.keys(byDay);
    const totalSecs = days.reduce((a, d) => a + byDay[d], 0);
    const bestSecs = days.reduce((a, d) => Math.max(a, byDay[d]), 0);
    const doneTasks = store.tasks.filter(t => t.done).length;
    const st = streak();
    const metric = S.pm || 'focus';
    const hg = heatGrid(22, metric);
    const w = weekTotals();
    const bars = weekBars(byDay);
    const metricLabel = metric === 'focus' ? fmtDur(totalSecs) : metric === 'study'
      ? store.tasks.filter(t => t.done && t.tag && t.tag !== 'General').length
      : doneTasks;
    const metricName = metric === 'focus' ? 'Focused' : metric === 'study' ? 'Study tasks' : 'Tasks done';
    const ach = achievementsData();
    const courseRows = courses().filter(c => (Number(c.progress) || 0) < 100).slice(0, 6);
    const appCount = n => apps().filter(a => statusKey(a.status) === n).length;
    const about = prefs.about || {};
    const aboutRow = (key, label, val) => `<button class="ab-row" data-edit="${key}">
      <span class="ab-lbl">${esc(label)}</span>
      <span class="ab-val" dir="auto">${esc(val || 'Add')}</span>
      ${icon('chev')}
    </button>`;
    const breakdown = courseMinutes(7);

    return `
    <header class="page-head">
      <div><h1>Profile</h1></div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>

    <section class="pr-head">
      <span class="avatar avatar-duck" aria-hidden="true"><img src="assets/duck/duck-tired.webp" alt=""></span>
      <div class="pr-id">
        <h2 class="hand" data-edit="name" role="button" tabindex="0" dir="auto">${esc(name)}</h2>
        <p data-edit="tagline" role="button" tabindex="0" dir="auto">${esc(tagline)}</p>
        <small>${st ? st + ' day streak' : 'no streak yet'}</small>
      </div>
    </section>

    <div class="g4">
      <div class="g4-cell"><b>${st} ${st === 1 ? 'day' : 'days'}</b><span>Current streak</span></div>
      <div class="g4-cell"><b>${fmtDur(totalSecs)}</b><span>Total focus time</span></div>
      <div class="g4-cell"><b>${doneTasks}</b><span>Tasks completed</span></div>
      <div class="g4-cell"><b>${bestSecs ? fmtDur(bestSecs) : '0m'}</b><span>Best focus day</span></div>
    </div>

    <div class="sec"><span class="sec-n">01</span>Activity</div>
    <div class="act-card">
      <div class="act-top">
        <h3>Daily activity</h3>
        <div class="seg" role="tablist" aria-label="Activity metric">
          ${['tasks', 'focus', 'study'].map(m => `<button class="seg-btn${metric === m ? ' on' : ''}" data-pm="${m}" role="tab" aria-selected="${metric === m}">${m === 'tasks' ? 'Tasks' : m === 'focus' ? 'Focus' : 'Study'}</button>`).join('')}
        </div>
      </div>
      ${hg.grid}
      <div class="act-foot">
        <span>Last 22 weeks</span>
        <span class="hm-legend">Less <i class="hm-c l0"></i><i class="hm-c l1"></i><i class="hm-c l2"></i><i class="hm-c l3"></i><i class="hm-c l4"></i> More</span>
      </div>
      <div class="act-row">
        <div><b>${metricLabel}</b><span>${metricName}</span></div>
        <div><b>${days.length}</b><span>Active days</span></div>
        <div><b>${st}</b><span>Streak now</span></div>
      </div>
    </div>

    <div class="sec"><span class="sec-n">02</span>Focus this week</div>
    <div class="week-card">
      <b>${fmtDur(w.secs)}</b>
      <span>this week</span>
      <p>${w.best ? 'Best ' + DOW[parseISO(w.bestAt).getDay()] + ' · ' + fmtDur(w.best) : 'No focus logged this week yet. One session and the week starts filling in.'}</p>
      ${bars.markup}
    </div>

    <div class="block">
      <div class="block-head"><h2>Last 7 days by course and task</h2></div>
      <div class="card pad">
        ${breakdown.length ? `<div class="brk">${breakdown.map(([label, secs]) => `
          <div class="brk-row">
            <span class="brk-lbl" dir="auto">${esc(label)}</span>
            <span class="brk-bar"><i style="width:${Math.round(secs / breakdown[0][1] * 100)}%"></i></span>
            <span class="brk-val">${fmtDur(secs)}</span>
          </div>`).join('')}</div>`
          : '<p class="muted-note">Nothing logged in the last 7 days.</p>'}
      </div>
    </div>

    <div class="ghost-row">
      <button class="btn-ghost" data-act="log-session">Log a session by hand</button>
      <button class="btn-ghost" data-nav="history">Session history</button>
    </div>

    <div class="sec"><span class="sec-n">03</span>Achievements <span class="sec-count">${ach.got.length}/${ach.list.length}</span></div>
    <div class="ach-card">
      <div class="ach-badge">${icon('flame')}</div>
      <div class="ach-main">
        <b>${ach.next ? 'Next: ' + esc(ach.next.name) : 'Every badge earned'}</b>
        <small>${ach.next ? Math.min(ach.next.have, ach.next.need) + ' / ' + ach.next.need + ' ' + esc(ach.next.unit) : ach.list.length + ' of ' + ach.list.length}</small>
        <span class="ach-bar"><i style="width:${ach.next ? Math.min(100, Math.round(ach.next.have / ach.next.need * 100)) : 100}%"></i></span>
      </div>
      <button class="mini-save" data-nav="achievements">See all</button>
    </div>
    <button class="week-link" data-nav="review">
      <span class="srl-ico">${icon('cal')}</span>
      <span class="srl-txt"><b>Weekly review</b><small>Your week in hours, with a card to share</small></span>
      <span class="srl-chev">${icon('chev')}</span>
    </button>

    <div class="sec"><span class="sec-n">04</span>Courses in progress</div>
    ${courseRows.length ? `<div class="list-card"><div class="list-stack">${courseRows.map(c => {
      const pc = Math.max(0, Math.min(100, Number(c.progress) || 0));
      return `<button class="course-prog" data-course="${esc(c.id)}">
        <span class="cp-ring" style="--p:${pc}%"><b>${pc}</b></span>
        <span class="cp-name" dir="auto">${esc(en(c.title))}</span>
        ${icon('chev')}
      </button>`;
    }).join('')}</div></div>` : '<p class="muted-note">No courses in progress.</p>'}

    <div class="sec"><span class="sec-n">05</span>Applications</div>
    <div class="app3">
      <div><b>${appCount('submitted') + appCount('applied') + appCount('planned')}</b><span>Applied</span></div>
      <div><b>${appCount('interview')}</b><span>Interview</span></div>
      <div><b>${appCount('offer')}</b><span>Offer</span></div>
    </div>

    <div class="sec"><span class="sec-n">06</span>About me</div>
    <div class="list-card"><div class="list-stack">
      ${aboutRow('email', 'Email', about.email)}
      ${aboutRow('location', 'Location', about.location)}
      ${aboutRow('role', 'Target role', about.role)}
      ${aboutRow('linkedin', 'LinkedIn', about.linkedin)}
      ${aboutRow('github', 'GitHub', about.github)}
    </div></div>

    <button class="set-row-link" data-nav="settings">
      <span class="srl-ico">${icon('gear')}</span>
      <span class="srl-txt"><b>Settings</b><small>Appearance, focus, reminders, data</small></span>
      <span class="srl-chev">${icon('chev')}</span>
    </button>

    <p class="profile-note">Your data stays on this device.</p>`;
  }

  function achievementsData() {
    const byDay = focusByDay();
    const dayKeys = Object.keys(byDay);
    const total = dayKeys.reduce((a, d) => a + byDay[d], 0);
    const sessions = (store.sessions || []).length;
    const done = store.tasks.filter(t => t.done).length;
    const st = streak();
    const list = [
      { id: 'first', name: 'First session', have: sessions, need: 1, unit: 'sessions' },
      { id: 'ten', name: 'Ten sessions', have: sessions, need: 10, unit: 'sessions' },
      { id: 'hour', name: 'One hour focused', have: Math.round(total / 60), need: 60, unit: 'min' },
      { id: 'fiveh', name: 'Five hours focused', have: Math.round(total / 60), need: 300, unit: 'min' },
      { id: 'streak3', name: 'Three-day streak', have: st, need: 3, unit: 'days' },
      { id: 'streak7', name: 'A full week streak', have: st, need: 7, unit: 'days' },
      { id: 'tenTasks', name: 'Ten tasks done', have: done, need: 10, unit: 'tasks' },
      { id: 'apps25', name: '25 applications', have: apps().length, need: 25, unit: 'apps' }
    ].map(a => Object.assign(a, { got: a.have >= a.need }));
    return { list, got: list.filter(a => a.got), next: list.find(a => !a.got) || null };
  }

  function weekBars(byDay) {
    const start = addDays(parseISO(TODAY), -((parseISO(TODAY).getDay() + 6) % 7));
    const vals = [];
    let max = 0;
    for (let i = 0; i < 7; i++) {
      const ds = iso(addDays(start, i));
      const v = byDay[ds] || 0;
      if (v > max) max = v;
      vals.push({ ds, v, letter: DOW1[i] });
    }
    const any = max > 0;
    return {
      any,
      markup: `<div class="wbars">${vals.map(x => {
        const h = any ? Math.max(4, Math.round((x.v / max) * 54)) : 4;
        const today = x.ds === TODAY ? ' today' : '';
        return `<span class="wbar${today}${x.v ? ' has' : ''}"><i style="height:${h}px"></i><b>${x.letter}</b></span>`;
      }).join('')}</div>`
    };
  }

  function weekTotals() {
    const byDay = focusByDay();
    const start = addDays(parseISO(TODAY), -((parseISO(TODAY).getDay() + 6) % 7));
    let secs = 0, best = 0, bestAt = '';
    for (let i = 0; i < 7; i++) {
      const ds = iso(addDays(start, i));
      const v = byDay[ds] || 0;
      secs += v;
      if (v > best) { best = v; bestAt = ds; }
    }
    return { secs, best, bestAt, byDay };
  }

  function courseMinutes(days) {
    const out = {};
    const from = iso(addDays(parseISO(TODAY), -(days - 1)));
    (store.sessions || []).forEach(x => {
      const d = dayOf(x.date);
      if (!d || d < from) return;
      const secs = sessionSecs(x);
      if (secs <= 0) return;
      let label = 'Free focus';
      const t = x.taskId ? store.tasks.find(k => k.id === x.taskId) : null;
      if (t) label = t.tag && t.tag !== 'General' ? t.tag + ' · ' + en(t.title) : en(t.title);
      else if (x.courseId) {
        const c = courses().find(k => k.id === x.courseId);
        if (c) label = c.title;
      }
      out[label] = (out[label] || 0) + secs;
    });
    return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }

  function achievementsView() {
    const a = achievementsData();
    return `
    <header class="page-head">
      <div>
        <h1>Achievements</h1>
        <p class="head-sub">${a.got.length} of ${a.list.length} earned</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    <div class="badge-grid">
      ${a.list.map(x => `<div class="badge${x.got ? ' got' : ''}">
        <span class="badge-dot">${x.got ? icon('check') : icon('flame')}</span>
        <b>${esc(x.name)}</b>
        <small>${Math.min(x.have, x.need)} / ${x.need} ${esc(x.unit)}</small>
      </div>`).join('')}
    </div>`;
  }

  function historyView() {
    const list = (store.sessions || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return `
    <header class="page-head">
      <div>
        <h1>Session history</h1>
        <p class="head-sub">${list.length} session${list.length === 1 ? '' : 's'}</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    ${list.length ? `<div class="list-card"><div class="list-stack">${list.map(x => {
      const t = x.taskId ? store.tasks.find(k => k.id === x.taskId) : null;
      return `<div class="hist-row">
        <span class="h-date">${esc(shortDate(dayOf(x.date) || TODAY))}</span>
        <span class="h-main"><b dir="auto">${esc(t ? en(t.title) : 'Free focus')}</b><small>${x.manual ? 'Logged by hand' : 'Timer'}</small></span>
        <span class="h-dur">${fmtDur(sessionSecs(x))}</span>
      </div>`;
    }).join('')}</div></div>`
      : emptyBlock('No sessions yet', 'Run the timer once and it lands here.', '', '')}`;
  }

  function reviewView() {
    const w = weekTotals();
    const done = store.tasks.filter(t => t.done && t.doneDate && t.doneDate >= iso(addDays(parseISO(TODAY), -6))).length;
    const sessions = (store.sessions || []).filter(x => dayOf(x.date) >= iso(addDays(parseISO(TODAY), -6))).length;
    const text = 'This week: ' + fmtDur(w.secs) + ' focused across ' + sessions + ' session' + (sessions === 1 ? '' : 's') +
      ', ' + done + ' task' + (done === 1 ? '' : 's') + ' done — where i’m at.';
    return `
    <header class="page-head">
      <div>
        <h1>Weekly review</h1>
        <p class="head-sub">your week in hours</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    <div class="week-card">
      <b>${fmtDur(w.secs)}</b>
      <span>focused this week</span>
      <p>${sessions} session${sessions === 1 ? '' : 's'} · ${done} task${done === 1 ? '' : 's'} done</p>
      ${weekBars(w.byDay).markup}
    </div>
    <button class="btn-main" data-act="share-week">Share the week</button>
    <p class="profile-note">${esc(text)}</p>`;
  }

  function notifState() {
    if (!('Notification' in window)) return 'Not available in this browser';
    if (Notification.permission === 'granted') return 'On for this device';
    if (Notification.permission === 'denied') return 'Blocked in Chrome settings';
    return 'Off · tap to allow';
  }

  function settingsView() {
    const name = (prefs.name || '').trim() || profileName();
    const st = store.settings || (store.settings = {});
    const num = (k, d) => Number(st[k]) || d;
    const goal = num('dayGoalMin', 120);
    const block = num('goalMin', 45);
    const shortB = num('shortBreakMin', 5);
    const longB = num('longBreakMin', 15);
    const dayStart = num('dayStartHour', 0);
    const look = st.focusTheme === 'rings' || st.focusTheme === 'plain' ? 'rings' : 'duck';
    const dark = prefs.theme === 'dark';
    const chip = (attr, key, val, cur, label) => `<button class="s-chip${String(cur) === String(val) ? ' on' : ''}" ${attr}="${key}" data-val="${val}">${label}</button>`;
    const freezesLeft = freezes();
    const lastBackup = prefs.lastBackup ? shortDate(prefs.lastBackup) : 'never';

    return `
    <header class="page-head">
      <div><h1>Settings</h1></div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>

    <div class="sec"><span class="sec-n">01</span>Appearance</div>
    <div class="set-card">
      <div class="set-line">
        <span class="set-lbl">Focus length</span>
        <span class="set-num"><input type="number" inputmode="numeric" min="5" max="180" step="5" value="${block}" data-num="goalMin"><i>min</i></span>
      </div>
      <div class="set-line">
        <span class="set-lbl">Streak freezes</span>
        <span class="set-val">${freezesLeft} left</span>
      </div>
      <p class="set-hint">A missed day spends one instead of breaking your streak. One is earned every 5 days, up to 3.</p>
      <button class="set-toggle" data-pref="theme" role="switch" aria-checked="${dark}">
        <span class="set-txt"><b>Light mode</b><small>${dark ? 'Off · deep pine' : 'On · cream mint'}</small></span>
        <span class="switch${dark ? '' : ' on'}" aria-hidden="true"><i></i></span>
      </button>
      <div class="set-sub">Font</div>
      <div class="set-chips">${chip('data-pref', 'font', 'hand', prefs.font, 'Hand')}${chip('data-pref', 'font', 'clean', prefs.font, 'Clean')}${chip('data-pref', 'font', 'plain', prefs.font, 'Plain')}</div>
      <div class="set-sub">Text size</div>
      <div class="set-chips">${chip('data-pref', 'textSize', 's', prefs.textSize, 'S')}${chip('data-pref', 'textSize', 'm', prefs.textSize, 'M')}${chip('data-pref', 'textSize', 'l', prefs.textSize, 'L')}</div>
      <div class="set-sub">Default focus look</div>
      <div class="set-chips">${chip('data-cfg', 'focusTheme', 'duck', look, 'Duck')}${chip('data-cfg', 'focusTheme', 'rings', look, 'Rings')}</div>
      <button class="set-toggle" data-pref="motion" role="switch" aria-checked="${prefs.motion}">
        <span class="set-txt"><b>Reduce motion</b><small>${prefs.motion ? 'On · calm' : 'Off · duck moves'}</small></span>
        <span class="switch${prefs.motion ? ' on' : ''}" aria-hidden="true"><i></i></span>
      </button>
    </div>

    <div class="sec"><span class="sec-n">02</span>Focus</div>
    <div class="set-card">
      <div class="set-sub">Day starts</div>
      <div class="set-chips">${chip('data-cfg', 'dayStartHour', 0, dayStart, 'Midnight')}${chip('data-cfg', 'dayStartHour', 6, dayStart, '6 AM')}</div>
      <p class="set-hint">When the new day begins for minutes, sessions and streak.</p>
      <div class="set-line">
        <span class="set-lbl">Daily goal</span>
        <span class="set-num"><input type="number" inputmode="numeric" min="10" max="720" step="10" value="${goal}" data-num="dayGoalMin"><i>min</i></span>
      </div>
      <div class="set-line">
        <span class="set-lbl">Short break</span>
        <span class="set-num"><input type="number" inputmode="numeric" min="1" max="30" step="1" value="${shortB}" data-num="shortBreakMin"><i>min</i></span>
      </div>
      <div class="set-line">
        <span class="set-lbl">Long break</span>
        <span class="set-num"><input type="number" inputmode="numeric" min="5" max="60" step="5" value="${longB}" data-num="longBreakMin"><i>min</i></span>
      </div>
      <button class="set-toggle" data-cfg="alarmOn" data-val="${st.alarmOn ? 0 : 1}" role="switch" aria-checked="${!!st.alarmOn}">
        <span class="set-txt"><b>Session alarm</b><small>${st.alarmOn ? 'On · a ping when the block ends' : 'Off'}</small></span>
        <span class="switch${st.alarmOn ? ' on' : ''}" aria-hidden="true"><i></i></span>
      </button>
    </div>

    <div class="sec"><span class="sec-n">03</span>Reminders</div>
    <div class="set-card">
      <div class="set-line">
        <span class="set-lbl">Push notifications</span>
        <span class="set-val">${esc(notifState())}</span>
      </div>
      <div class="ghost-row tight">
        <button class="btn-ghost" data-act="push">${('Notification' in window) && Notification.permission === 'granted' ? 'Notifications on' : 'Allow notifications'}</button>
        <button class="btn-ghost" data-act="test-notif">Send a test notification</button>
      </div>
      <div class="set-line">
        <span class="set-lbl">Evening reminder</span>
        <span class="set-num"><input type="time" value="${esc(st.eveningAt || '20:00')}" data-time="eveningAt"></span>
      </div>
      <p class="set-hint">A nudge at that time on days with nothing logged yet.</p>
    </div>

    <div class="sec"><span class="sec-n">04</span>Data</div>
    <div class="set-card">
      <button class="set-act" data-act="export">Export a backup</button>
      <button class="set-act" data-act="restore">Restore from backup</button>
      <input type="file" id="restoreFile" accept="application/json,.json" hidden>
      <div class="set-line"><span class="set-lbl">Last backup</span><span class="set-val">${esc(lastBackup)}</span></div>
      <button class="set-act danger" data-act="reset">Replace everything</button>
      <p class="set-hint">Replace clears Flow's own copy and re-copies from your live app. Nothing is deleted from your other app.</p>
      <div class="set-counts">
        <span><b>${store.tasks.length}</b>Tasks</span>
        <span><b>${(store.sessions || []).length}</b>Sessions</span>
        <span><b>${courses().length}</b>Courses</span>
        <span><b>${apps().length}</b>Applications</span>
        <span><b>${drafts().length}</b>Saved items</span>
      </div>
    </div>

    <div class="sec"><span class="sec-n">05</span>About</div>
    <div class="set-card">
      <div class="set-line"><span class="set-lbl">Version</span><span class="set-val">Flow 0.4</span></div>
      <div class="set-line"><span class="set-lbl">Store</span><span class="set-val">${real ? (storeSource === 'derived' ? 'copied from your live app' : 'on this device') : 'preview data'}</span></div>
    </div>

    <p class="set-about">Flow · Where I'm At</p>`;
  }

  function saveName() {
    const input = $('#setName');
    if (!input) return;
    const name = input.value.trim().replace(/\s+/g, ' ').slice(0, 24);
    prefs.name = name;
    savePrefs();
    render();
    toast(name ? 'Name saved' : 'Name cleared');
  }

  function setGoal(n) {
    if (!n) return;
    store.settings = store.settings || {};
    store.settings.dayGoalMin = n;
    save();
    render();
  }

  function toggleTheme() {
    prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
    savePrefs();
    applyTheme();
    render();
    toast(prefs.theme === 'dark' ? 'Dark mode on' : 'Light mode on');
  }

  /* ── viewer ────────────────────────────────────────────── */
  function viewerMarkup() {
    if (!S.viewer) return '';
    if (S.viewer.kind === 'daily') {
      const it = dailyItems().find(x => x.id === S.viewer.id);
      if (!it) return '';
      const paras = dailyParagraphs(it);
      return `
      <div class="viewer-top">
        <button class="vbtn" data-vact="close" aria-label="Back">${icon('back')}</button>
        <span class="vlabel">Daily note</span>
        <button class="vpill" data-vact="edit-daily">Edit</button>
      </div>
      <div class="viewer-body">
        <span class="viewer-date">${esc(it.time || stamp(createdOf(it)))}</span>
        <h1 class="viewer-title" id="viewerTitle" dir="auto">${esc(en(it.title))}</h1>
        ${it.sub ? `<p class="viewer-lede" dir="auto">${esc(it.sub)}</p>` : ''}
        ${paras.length ? `<div class="viewer-text">${paras.map(p => `<p dir="auto">${esc(p)}</p>`).join('')}</div>` : ''}
        <div class="viewer-foot"><button class="btn-danger" data-vact="del-daily">Delete note</button></div>
      </div>`;
    }
    if (S.viewer.kind === 'draft') {
      const d = drafts().find(x => x.id === S.viewer.id);
      if (!d) return '';
      return `
      <div class="viewer-top">
        <button class="vbtn" data-vact="close" aria-label="Back">${icon('back')}</button>
        <span class="vlabel">Draft</span>
        <button class="vpill" data-vact="edit-draft">Edit</button>
      </div>
      <div class="viewer-body">
        ${d.src ? `<figure class="viewer-photo"><img src="${esc(d.src)}" alt=""></figure>`
          : `<div class="viewer-blank ${catClass(d.cat)}" aria-hidden="true"><span>${esc((d.name || '·').trim().charAt(0).toUpperCase() || '·')}</span></div>`}
        <span class="viewer-date">${esc(d.cat || 'Draft')} · ${stamp(d.at)}</span>
        <h1 class="viewer-title" id="viewerTitle" dir="auto">${esc(en(d.name) || 'Untitled')}</h1>
        ${safeLink(d.link) ? `<a class="vlink" href="${esc(safeLink(d.link))}" target="_blank" rel="noopener">${icon('link')}${esc(hostOf(d.link))}</a>` : ''}
        <div class="viewer-foot"><button class="btn-danger" data-vact="del-draft">Delete draft</button></div>
      </div>`;
    }
    return '';
  }

  function renderViewer() {
    const v = $('#viewer');
    if (!S.viewer) {
      v.hidden = true;
      v.innerHTML = '';
    } else {
      v.hidden = false;
      v.innerHTML = viewerMarkup();
      v.scrollTop = 0;
    }
    lockScroll();
  }

  function openViewer(kind, id) {
    S.viewer = { kind, id };
    renderViewer();
  }

  function closeViewer() {
    S.viewer = null;
    renderViewer();
  }

  /* ── focus mode ────────────────────────────────────────── */
  function remainingMs() {
    if (!running) return 0;
    return running.paused ? Math.max(0, running.pauseLeft) : Math.max(0, running.endsAt - Date.now());
  }

  function focusTaskRecord() {
    const id = running ? running.taskId : S.focusInfo && S.focusInfo.taskId;
    return id ? (store.tasks || []).find(t => t.id === id) : null;
  }

  function focusMarkup() {
    const task = focusTaskRecord();
    const done = S.focusDone;
    const total = done ? ((S.focusInfo && S.focusInfo.total) || SESSION_MIN * 60000)
      : running ? running.total : SESSION_MIN * 60000;
    const left = done ? 0 : running ? remainingMs() : total;
    const pct = total ? Math.max(0, Math.min(100, (total - left) / total * 100)) : 0;
    const mins = done ? Math.round((S.focusInfo && S.focusInfo.mins) || 0) : Math.ceil(left / 60000);
    const paused = !!(running && running.paused);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sparks = [[9, 42, 5, '0s'], [17, 62, 4, '1.6s'], [27, 30, 6, '3.1s'], [72, 36, 5, '.8s'], [81, 58, 4, '2.4s'], [64, 24, 4, '4.2s'], [46, 18, 5, '2.9s']]
      .map(([l, t, s, d]) => `<span class="focus-spark" style="left:${l}%;top:${t}%;width:${s}px;height:${s}px;animation-delay:${d}"></span>`).join('');
    const duck = (reduce || done)
      ? `<img class="focus-poster" src="assets/duck/duck-tired.webp" alt="Duck ${done ? 'done for today' : 'studying at a desk'}">`
      : `<video class="focus-video" autoplay muted loop playsinline preload="metadata" poster="assets/duck/duck-tired.webp" aria-label="Duck studying at a desk">
          <source src="assets/duck/duck-loop-light.webm" type="video/webm">
          <source src="assets/duck/duck-loop-light.mp4" type="video/mp4">
        </video>`;
    const whisper = done ? 'done for today.'
      : paused ? 'the duck is taking a breath.'
      : 'the duck is studying too.';
    const subs = (task && task.subs) || [];
    const subsMarkup = subs.length ? `<div class="fsubs">${subs.map(s => `
      <div class="fsub${s.done ? ' done' : ''}">
        <button class="subcheck" data-fact="sub" data-sub="${esc(s.id)}" aria-pressed="${s.done}" aria-label="${s.done ? 'Mark step not done' : 'Mark step done'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg>
        </button>
        <span class="fsub-t" dir="auto">${esc(en(s.title))}</span>
      </div>`).join('')}</div>` : '';
    const title = done ? 'Finally done.'
      : task ? task.title : 'One thing at a time.';
    const kicker = done ? 'Session logged'
      : task ? 'Working on' : 'Free focus';
    const live = done ? 'done' : paused ? 'paused' : 'live';
    const controls = done
      ? `<button class="focus-primary" data-fact="again">${icon('play')}<span>Another ${SESSION_MIN} min</span></button>`
      : `<button class="focus-primary" data-fact="toggle" id="focusPause">${icon(paused ? 'play' : 'pause')}<span>${paused ? 'Resume' : 'Pause'}</span></button>
         <button class="focus-secondary" data-fact="plus5">+5 min</button>`;

    return `
    <div class="focus-shell">
      <header class="focus-top">
        <button class="fclose" data-fact="close" aria-label="Close focus">${icon('x')}</button>
        <span class="focus-mode"><i></i>FOCUS MODE</span>
        <span class="focus-live ${live}">${live}</span>
        ${done ? '' : `<button class="fshare" data-fact="share" aria-label="Share this session">${icon('share')}</button>`}
      </header>

      <section class="focus-stage">
        <button type="button" class="focus-duck" data-fact="duck" aria-label="Tap the duck for a little encouragement">
          ${sparks}
          <span class="duck-media">${duck}</span>
          <span class="duck-tap" aria-hidden="true">tap me</span>
          <span class="focus-whisper" id="focusWhisper">${whisper}</span>
        </button>
      </section>

      <div class="focus-time">
        <b class="focus-clock" id="focusClock">${done ? mins + '<small>m</small>' : clock(left)}</b>
        <span class="focus-cap" id="focusCap">${done ? 'logged today' : paused ? 'paused' : 'left in this block'}</span>
      </div>
      <div class="focus-progress"><i id="focusBar" style="width:${pct}%"></i></div>

      <div class="focus-task">
        <span class="focus-kicker">${kicker}</span>
        <h2 id="focusTitle" class="${done || !task ? 'hand' : ''}" dir="auto">${esc(en(title))}</h2>
      </div>

      ${subsMarkup}

      <div class="focus-controls">${controls}</div>
      <button class="focus-end" data-fact="${done ? 'close' : 'end'}">${done ? 'Back to tasks' : 'End session'}</button>
      <p class="focus-foot">${done ? mins + ' min in the bank.' : paused ? 'breathe. then back.' : 'stay with it.'}</p>
      ${done ? `<button class="focus-share" data-fact="share">${icon('share')}<span>Share this win</span></button>` : ''}
    </div>`;
  }

  function renderFocus() {
    const el = $('#focusv');
    if (!el) return;
    if (!S.focusOpen || (!running && !S.focusDone)) {
      el.hidden = true;
      el.innerHTML = '';
      lockScroll();
      return;
    }
    el.hidden = false;
    el.innerHTML = focusMarkup();
    el.scrollTop = 0;
    lockScroll();
  }

  function openFocus() {
    if (!running && !S.focusDone) return;
    S.focusOpen = true;
    renderFocus();
  }

  function closeFocus() {
    S.focusOpen = false;
    S.focusDone = false;
    S.focusInfo = null;
    renderFocus();
  }

  function boopDuck(btn) {
    const line = $('#focusWhisper');
    const lines = S.focusDone ? DUCK_DONE : DUCK_WORK;
    if (line) line.textContent = lines[duckTapIdx++ % lines.length];
    if (!btn) return;
    btn.classList.remove('boop');
    void btn.offsetWidth;
    btn.classList.add('boop');
    clearTimeout(duckBoopTimer);
    duckBoopTimer = setTimeout(() => btn.classList.remove('boop'), 620);
  }

  function syncFocusPause() {
    const paused = !!(running && running.paused);
    const b = $('#focusPause');
    if (b) b.innerHTML = icon(paused ? 'play' : 'pause') + `<span>${paused ? 'Resume' : 'Pause'}</span>`;
    const cap = $('#focusCap');
    if (cap) cap.textContent = paused ? 'paused' : 'left in this block';
    const live = $('.focus-live');
    if (live) { live.textContent = paused ? 'paused' : 'live'; live.className = 'focus-live ' + (paused ? 'paused' : 'live'); }
    const clockEl = $('#focusClock');
    if (clockEl) clockEl.textContent = clock(remainingMs());
  }

  function togglePause() {
    if (!running) return;
    if (running.paused) {
      running.paused = false;
      running.endsAt = Date.now() + running.pauseLeft;
      syncFocusPause();
      updateTimer();
    } else {
      running.pauseLeft = Math.max(0, running.endsAt - Date.now());
      running.paused = true;
      syncFocusPause();
    }
  }

  function addFive() {
    if (!running) return;
    running.total += 5 * 60000;
    if (running.paused) running.pauseLeft += 5 * 60000;
    else running.endsAt += 5 * 60000;
    updateTimer();
    toast('5 more minutes');
  }

  /* ── sheets ────────────────────────────────────────────── */
  function lockScroll() {
    document.body.classList.toggle('locked', !!(S.sheet || S.viewer || S.focusOpen));
  }

  function openSheet(kind, opts) {
    S.sheet = Object.assign({ kind, mode: 'add' }, opts || {});
    if (kind === 'log') {
      Object.assign(S.sheet, { day: TODAY });
    }
    if (kind === 'task') {
      Object.assign(S.sheet, {
        day: S.date, subs: [], prio: 'medium', repeat: 'never',
        track: 'General', title: '', notes: '', subDraft: ''
      });
    }
    renderSheet();
    $('#scrim').hidden = false;
    $('#sheet').hidden = false;
    lockScroll();
    setTimeout(() => {
      const f = $('#sheetBody .f-input');
      if (f) f.focus({ preventScroll: true });
    }, 140);
  }

  function closeSheet() {
    S.sheet = null;
    $('#scrim').hidden = true;
    $('#sheet').hidden = true;
    $('#sheetBody').innerHTML = '';
    lockScroll();
  }

  function sheetTitle(text) {
    return `<div class="sheet-head">
      <h2 class="sheet-title" id="sheetTitle">${esc(text)}</h2>
      <button type="button" class="sheet-x" data-act="sheet-close" aria-label="Close">${icon('x')}</button>
    </div>`;
  }

  const TASK_TRACKS = ['General', 'CCNA', 'SOC', 'Book', 'Reading', 'English'];

  function trackList() {
    const base = TASK_TRACKS.slice();
    courses().forEach(c => {
      const n = String(c.title || '').trim();
      if (n && !base.includes(n) && base.length < 14) base.push(n);
    });
    return base;
  }

  function sheetMarkupTask() {
    const ests = [15, 25, 45, 60, 90];
    const estLabel = n => n < 60 ? n + 'm' : n === 60 ? '1h' : '1.5h';
    const sh = S.sheet;
    const subs = sh.subs || [];
    const day = sh.day || S.date;
    const prio = sh.prio || 'medium';
    const rep = sh.repeat || 'never';
    const track = sh.track || 'General';
    const tomorrow = iso(addDays(parseISO(TODAY), 1));
    const dayOpts = [
      { k: TODAY, l: 'Today' },
      { k: tomorrow, l: 'Tomorrow' },
      { k: S.date, l: shortDate(S.date) }
    ].filter((x, i, arr) => arr.findIndex(y => y.k === x.k) === i);
    const prios = [{ k: 'low', l: 'Low' }, { k: 'medium', l: 'Normal' }, { k: 'high', l: 'High' }];
    const reps = [{ k: 'never', l: 'Never' }, { k: 'daily', l: 'Daily' }, { k: 'weekdays', l: 'Weekdays' }, { k: 'weekly', l: 'Weekly' }];

    return sheetTitle('New task') + `
      <form id="taskForm" novalidate>
        <label class="f-field">
          <span class="f-label">What is it</span>
          <input class="f-input" id="taskTitle" name="title" type="text" dir="auto" autocomplete="off" placeholder="e.g. CCNA — OSPF neighbours" maxlength="90" value="${esc(sh.title || '')}" required>
        </label>

        <div class="f-field">
          <span class="f-label">Track</span>
          <div class="f-chips" id="trackChips">
            ${trackList().map(n => `<button type="button" class="f-chip f-track${n === track ? ' on' : ''}" data-ttrack="${esc(n)}">${esc(n)}</button>`).join('')}
          </div>
        </div>

        <div class="f-field">
          <span class="f-label">Day</span>
          <div class="f-chips f-dayrow" id="dayChips">
            ${dayOpts.map(o => `<button type="button" class="f-chip${o.k === day ? ' on' : ''}" data-tday="${o.k}">${esc(o.l)}</button>`).join('')}
            <input class="f-date" id="taskDate" type="date" value="${esc(day)}" aria-label="Pick a day">
          </div>
        </div>

        <div class="f-field">
          <span class="f-label">Priority</span>
          <div class="f-chips" id="prioChips">
            ${prios.map(o => `<button type="button" class="f-chip${o.k === prio ? ' on' : ''}" data-tprio="${o.k}">${esc(o.l)}</button>`).join('')}
          </div>
        </div>

        <div class="f-field">
          <span class="f-label">How long</span>
          <div class="f-chips" id="estChips">
            ${ests.map(n => `<button type="button" class="f-chip${S.est === n ? ' on' : ''}" data-est="${n}">${estLabel(n)}</button>`).join('')}
          </div>
        </div>

        <div class="f-field">
          <span class="f-label">Steps${subs.length ? ` <b>${subs.length}</b>` : ''}</span>
          ${subs.length ? `<div class="f-sub-list">${subs.map((x, i) => `
            <div class="f-sub">
              <span dir="auto">${esc(x.title)}</span>
              <button type="button" data-tsub-del="${i}" aria-label="Remove step">${icon('x')}</button>
            </div>`).join('')}</div>` : ''}
          <div class="f-add-row">
            <input class="f-input" id="taskSub" type="text" dir="auto" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="${subs.length ? 'Add another step' : 'Break it into steps'}" value="${esc(sh.subDraft || '')}">
            <button type="button" data-act="tsub-add" aria-label="Add step">${icon('plus')}</button>
          </div>
        </div>

        <label class="f-field">
          <span class="f-label">Notes</span>
          <textarea class="f-input f-area f-area-sm" id="taskNotes" dir="auto" maxlength="600" placeholder="Anything worth remembering">${esc(sh.notes || '')}</textarea>
        </label>

        <div class="f-field">
          <span class="f-label">Repeats</span>
          <div class="f-chips" id="repChips">
            ${reps.map(o => `<button type="button" class="f-chip${o.k === rep ? ' on' : ''}" data-trep="${o.k}">${esc(o.l)}</button>`).join('')}
          </div>
        </div>

        <button type="submit" class="btn-main" id="saveTask">Add task</button>
      </form>`;
  }

  function sheetMarkupAppView() {
    const a = apps().find(x => x.id === S.sheet.id);
    if (!a) return '';
    const k = statusKey(a.status);
    return sheetTitle('Application') + `
      <div class="view-card">
        <h3 class="view-title" dir="auto">${esc(a.title)}</h3>
        <p class="view-sub" dir="auto">${esc(a.sub || 'No source')}</p>
        <dl class="view-rows">
          <div><dt>Status</dt><dd><span class="st st-${k || 'planned'}"><i></i>${esc(a.status || 'Planned')}</span></dd></div>
          <div><dt>Track</dt><dd>${esc(trackOf(a.title))}</dd></div>
          <div><dt>Logged</dt><dd>${stamp(createdOf(a))}</dd></div>
        </dl>
        <button class="btn-ghost view-edit" data-act="app-edit">Edit</button>
      </div>`;
  }

  function sheetMarkupApp() {
    const edit = S.sheet.mode === 'edit';
    const a = edit ? apps().find(x => x.id === S.sheet.id) : null;
    if (edit && !a) return '';
    const status = (a ? a.status : null) || S.sheet.status || 'Submitted';
    return sheetTitle(edit ? 'Edit application' : 'New application') + `
      <label class="f-field">
        <span class="f-label">Company or role</span>
        <input class="f-input" id="appTitle" type="text" dir="auto" maxlength="90" autocomplete="off" value="${esc(a ? a.title : '')}" placeholder="e.g. SOC Analyst — Acme">
      </label>
      <label class="f-field">
        <span class="f-label">Platform or note</span>
        <input class="f-input" id="appSub" type="text" dir="auto" maxlength="60" autocomplete="off" value="${esc(a ? a.sub : '')}" placeholder="LinkedIn, referral, email…">
      </label>
      <div class="f-field">
        <span class="f-label">Status</span>
        <div class="f-chips" id="statusChips">
          ${APP_STATUSES.map(s => `<button type="button" class="f-chip${status === s ? ' on' : ''}" data-status="${s}">${s}</button>`).join('')}
        </div>
      </div>
      <div class="sheet-actions">
        <button class="btn-main" data-act="sheet-save">${edit ? 'Save changes' : 'Add application'}</button>
        ${edit ? '<button class="btn-ghost danger" data-act="sheet-delete">Delete application</button>' : ''}
      </div>`;
  }

  function sheetMarkupCourse() {
    const edit = S.sheet.mode === 'edit';
    const c = edit ? courses().find(x => x.id === S.sheet.id) : null;
    if (edit && !c) return '';
    const p = c ? Math.max(0, Math.min(100, Number(c.progress) || 0)) : 0;
    const type = (c && c.type) || S.sheet.type || 'video';
    return sheetTitle(edit ? 'Edit course' : 'New course') + `
      <label class="f-field">
        <span class="f-label">Course name</span>
        <input class="f-input" id="courseTitle" type="text" dir="auto" maxlength="90" autocomplete="off" value="${esc(c ? c.title : '')}" placeholder="e.g. CompTIA Security+">
      </label>
      <label class="f-field">
        <span class="f-label">Source or author</span>
        <input class="f-input" id="courseSub" type="text" dir="auto" maxlength="60" autocomplete="off" value="${esc(c ? c.sub : '')}" placeholder="Professor Messer, book, path…">
      </label>
      <div class="f-field">
        <span class="f-label">Type</span>
        <div class="f-chips" id="typeChips">
          ${Object.entries(COURSE_TYPES).map(([k, label]) => `<button type="button" class="f-chip${type === k ? ' on' : ''}" data-type="${k}">${label.replace(/s$/, '')}</button>`).join('')}
        </div>
      </div>
      <label class="f-field">
        <span class="f-label">Link (optional)</span>
        <input class="f-input" id="courseLink" type="url" autocomplete="off" value="${esc(c && c.link ? c.link : '')}" placeholder="https://…">
      </label>
      <div class="f-field">
        <span class="f-label">Progress <b id="progVal">${p}%</b></span>
        <input class="range" id="courseProgress" type="range" min="0" max="100" step="5" value="${p}" style="--p:${p}%">
      </div>
      <div class="sheet-actions">
        <button class="btn-main" data-act="sheet-save">${edit ? 'Save changes' : 'Add course'}</button>
        ${edit ? '<button class="btn-ghost danger" data-act="sheet-delete">Delete course</button>' : ''}
      </div>`;
  }

  function sheetMarkupDraft() {
    const edit = S.sheet.mode === 'edit';
    const d = edit ? drafts().find(x => x.id === S.sheet.id) : null;
    if (edit && !d) return '';
    const cat = S.sheet.cat || (d && d.cat) || 'Buy later';
    const photo = S.sheet.photo || (d && d.src) || '';
    return sheetTitle(edit ? 'Edit draft' : 'New draft') + `
      <button type="button" class="photo-btn" id="photoPick" data-act="pick-photo" aria-label="Add a photo">
        ${photo ? `<img src="${esc(photo)}" alt="">` : `<span class="ph">${icon('camera')}Add a photo</span>`}
      </button>
      <input type="file" id="photoInput" accept="image/*" hidden>
      <label class="f-field">
        <span class="f-label">Name it</span>
        <input class="f-input" id="draftName" type="text" dir="auto" maxlength="80" autocomplete="off" value="${esc(d ? d.name : '')}" placeholder="e.g. Standing desk lamp">
      </label>
      <label class="f-field">
        <span class="f-label">Link (optional)</span>
        <input class="f-input" id="draftLink" type="url" autocomplete="off" value="${esc(d && d.link ? d.link : '')}" placeholder="https://…">
      </label>
      <div class="f-field">
        <span class="f-label">Category</span>
        <div class="f-chips" id="catChips">
          ${DRAFT_CATS.map(c => `<button type="button" class="f-chip${cat === c ? ' on' : ''}" data-cat="${c}">${c}</button>`).join('')}
        </div>
      </div>
      <div class="sheet-actions">
        <button class="btn-main" data-act="sheet-save">${edit ? 'Save changes' : 'Save draft'}</button>
        ${edit ? '<button class="btn-ghost danger" data-act="sheet-delete">Delete draft</button>' : ''}
      </div>`;
  }

  function sheetMarkupDaily() {
    const edit = S.sheet.mode === 'edit';
    const it = edit ? dailyItems().find(x => x.id === S.sheet.id) : null;
    if (edit && !it) return '';
    return sheetTitle(edit ? 'Edit note' : 'New note') + `
      <label class="f-field">
        <span class="f-label">Title</span>
        <input class="f-input" id="dailyTitle" type="text" dir="auto" maxlength="80" autocomplete="off" value="${esc(it ? it.title : '')}" placeholder="e.g. Event ID 4625">
      </label>
      <label class="f-field">
        <span class="f-label">One-line summary</span>
        <input class="f-input" id="dailySub" type="text" dir="auto" maxlength="120" autocomplete="off" value="${esc(it ? it.sub : '')}" placeholder="What is it, in one line?">
      </label>
      <label class="f-field">
        <span class="f-label">Time or date label</span>
        <input class="f-input" id="dailyTime" type="text" dir="auto" maxlength="20" autocomplete="off" value="${esc(it ? it.time : '')}" placeholder="e.g. 7 Dec">
      </label>
      <label class="f-field">
        <span class="f-label">Note</span>
        <textarea class="f-input f-area" id="dailyBody" dir="auto" placeholder="The rest of the note — one idea per line.">${esc(it ? dailyParagraphs(it).join('\n') : '')}</textarea>
      </label>
      <div class="sheet-actions">
        <button class="btn-main" data-act="sheet-save">${edit ? 'Save changes' : 'Add note'}</button>
        ${edit ? '<button class="btn-ghost danger" data-act="sheet-delete">Delete note</button>' : ''}
      </div>`;
  }

  function sheetMarkupLog() {
    return sheetTitle('Log a session') + `
      <form id="logForm" novalidate>
        <label class="f-field">
          <span class="f-label">How long</span>
          <input class="f-input" id="logMins" type="number" inputmode="numeric" min="1" max="720" step="5" value="45">
        </label>
        <div class="f-field">
          <span class="f-label">Day</span>
          <div class="f-chips" id="dayChips">
            <button type="button" class="f-chip${S.sheet.day === TODAY ? ' on' : ''}" data-tday="${TODAY}">Today</button>
            <button type="button" class="f-chip${S.sheet.day === iso(addDays(parseISO(TODAY), -1)) ? ' on' : ''}" data-tday="${iso(addDays(parseISO(TODAY), -1))}">Yesterday</button>
            <input class="f-date" id="taskDate" type="date" value="${esc(S.sheet.day || TODAY)}" aria-label="Pick a day">
          </div>
        </div>
        <label class="f-field">
          <span class="f-label">What was it</span>
          <input class="f-input" id="logWhat" type="text" dir="auto" maxlength="80" autocomplete="off" placeholder="Optional · what you worked on">
        </label>
        <button type="submit" class="btn-main">Log it</button>
      </form>`;
  }

  function saveLogSession() {
    const minsEl = $('#logMins');
    const mins = Math.max(1, Math.min(720, Number(minsEl && minsEl.value) || 0));
    if (!mins) { shakeEl(minsEl); return; }
    const what = (($('#logWhat') || {}).value || '').trim();
    let taskId = null;
    if (what) {
      const hit = store.tasks.find(t => String(t.title).toLowerCase() === what.toLowerCase());
      if (hit) taskId = hit.id;
    }
    store.sessions = store.sessions || [];
    store.sessions.push({
      id: 'v3s' + Date.now().toString(36),
      taskId,
      date: (S.sheet && S.sheet.day) || TODAY,
      start: Date.now(),
      secs: mins * 60,
      manual: true,
      note: what || '',
      u: Date.now()
    });
    save(); closeSheet(); render(); toast('Session logged');
  }

  /* ── share today's focus ───────────────────────────────── */
  function shareStats() {
    const list = sessionsOn(TODAY);
    const secs = list.reduce((a, x) => a + (Number(x.secs) || 0), 0);
    const tasks = tasksOn(TODAY);
    return {
      secs, sessions: list.length,
      done: tasks.filter(t => t.done).length, total: tasks.length,
      streak: streak()
    };
  }

  function shareTotalText(secs) {
    const m = Math.round(secs / 60);
    if (m < 60) return m + 'm';
    const h = Math.floor(m / 60), r = m % 60;
    return h + 'h' + (r ? ' ' + r + 'm' : '');
  }

  function shareDateLabel() {
    const d = parseISO(TODAY);
    return DOW[d.getDay()].slice(0, 3).toUpperCase() + ' · ' + MONTH[d.getMonth()].toUpperCase() + ' ' + d.getDate();
  }

  function shareCardMarkup(mode) {
    const st = shareStats();
    const total = shareTotalText(st.secs);
    const art = mode === 'rings'
      ? `<div class="sh-ring"><svg viewBox="0 0 120 120" aria-hidden="true">
           <circle cx="60" cy="60" r="50" fill="none" stroke="#dfe8f4" stroke-width="11"/>
           <circle cx="60" cy="60" r="50" fill="none" stroke="#2f5fa8" stroke-width="11" stroke-linecap="round"
             stroke-dasharray="${Math.round(2 * Math.PI * 50)}" stroke-dashoffset="${Math.round(2 * Math.PI * 50 * (1 - Math.min(1, st.secs / Math.max(1, (store.settings.dayGoalMin || 120) * 60))))}"
             transform="rotate(-90 60 60)"/>
         </svg><b>${total}</b></div>`
      : `<div class="sh-duck"><span class="sh-bubble">I'm tired</span><img src="assets/duck/duck-tired.webp" alt=""></div>`;
    return `
    <div class="sh-card" id="shCard" data-mode="${mode}">
      <div class="sh-top"><span>• TODAY</span><span>${shareDateLabel()}</span></div>
      <div class="sh-total">${total}</div>
      <div class="sh-cap">FOCUSED TODAY</div>
      ${art}
      <div class="sh-hand">Finally done for today</div>
      <div class="sh-foot">
        <div><b>${st.sessions}</b><span>SESSIONS</span></div>
        <div><b>${st.done} of ${st.total}</b><span>TASKS</span></div>
        <div><b>${st.streak}</b><span>DAY STREAK</span></div>
      </div>
    </div>`;
  }

  function sheetMarkupShare() {
    const mode = (S.sheet && S.sheet.mode2) || 'duck';
    const st = shareStats();
    return `
      <div class="sh-head">
        <button type="button" class="sh-x" data-act="sheet-close" aria-label="Close">${icon('x')}</button>
        <span class="sh-mode"><i></i>FOCUS MODE</span>
        <span class="sh-icons"><button type="button" data-act="sheet-close" aria-label="Close share">${icon('x')}</button><button type="button" data-act="share-image" aria-label="Share image">${icon('share')}</button></span>
      </div>
      <h2 class="sh-title hand">Share today's focus</h2>
      <p class="sh-sub">Day total: ${shareTotalText(st.secs)} (all sessions)</p>
      <div class="sh-togs">
        <button type="button" class="sh-tog${mode === 'duck' ? ' on' : ''}" data-act="share-mode" data-mode="duck">Duck card</button>
        <button type="button" class="sh-tog${mode === 'rings' ? ' on' : ''}" data-act="share-mode" data-mode="rings">Rings card</button>
      </div>
      ${shareCardMarkup(mode)}
      <button type="button" class="sh-btn" data-act="share-image">${icon('share')}<span>Share image</span></button>`;
  }

  function shareImage() {
    const mode = (S.sheet && S.sheet.mode2) || 'duck';
    const st = shareStats();
    const total = shareTotalText(st.secs);
    const W = 900, H = 1350;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#fff7ea'); grad.addColorStop(1, '#dbe8f7');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.fillStyle = '#2f3b4a';
    g.font = '600 22px Sora, system-ui, sans-serif';
    g.textAlign = 'left'; g.fillText('• TODAY', 60, 82);
    g.textAlign = 'right'; g.fillText(shareDateLabel(), W - 60, 82);
    g.textAlign = 'center';
    g.fillStyle = '#1f2d40';
    g.font = '700 130px Sora, system-ui, sans-serif';
    g.fillText(total, W / 2, 300);
    g.fillStyle = '#7b8798';
    g.font = '600 22px Sora, system-ui, sans-serif';
    g.fillText('FOCUSED TODAY', W / 2, 345);
    const finish = () => {
      g.fillStyle = '#d9701f';
      g.font = '700 54px Caveat, "Segoe Script", cursive';
      g.fillText('Finally done for today', W / 2, 1010);
      g.fillStyle = '#1f2d40';
      g.font = '700 40px Sora, system-ui, sans-serif';
      g.fillText(String(st.sessions), 200, 1170);
      g.fillText(st.done + ' of ' + st.total, W / 2, 1170);
      g.fillText(String(st.streak), W - 200, 1170);
      g.fillStyle = '#7b8798';
      g.font = '600 18px Sora, system-ui, sans-serif';
      g.fillText('SESSIONS', 200, 1205);
      g.fillText('TASKS', W / 2, 1205);
      g.fillText('DAY STREAK', W - 200, 1205);
      cv.toBlob(blob => {
        if (!blob) { toast('Could not make the image'); return; }
        const file = new File([blob], 'focus-today.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          navigator.share({ files: [file], title: "Where I'm At" }).catch(err => {
            if (!err || err.name !== 'AbortError') downloadBlob(blob);
          });
        } else downloadBlob(blob);
      }, 'image/png');
    };
    if (mode === 'rings') {
      const r = 150, cx = W / 2, cy = 700;
      g.lineWidth = 26; g.strokeStyle = '#dfe8f4';
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      const goal = Math.max(1, (store.settings.dayGoalMin || 120) * 60);
      g.strokeStyle = '#2f5fa8'; g.lineCap = 'round';
      g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, st.secs / goal)); g.stroke();
      finish();
    } else {
      const img = new Image();
      img.onload = () => {
        const w = 460, h = Math.round(img.height * (w / img.width));
        g.drawImage(img, (W - w) / 2, 430, w, h);
        g.fillStyle = '#fff';
        g.strokeStyle = '#2f3b4a'; g.lineWidth = 3;
        const bx = W / 2 - 150, by = 385, bw = 300, bh = 92;
        g.beginPath();
        if (g.roundRect) g.roundRect(bx, by, bw, bh, 24); else g.rect(bx, by, bw, bh);
        g.fill(); g.stroke();
        g.fillStyle = '#d9701f';
        g.font = '700 46px Caveat, "Segoe Script", cursive';
        g.fillText("I'm tired", W / 2, by + 62);
        finish();
      };
      img.onerror = finish;
      img.src = 'assets/duck/duck-tired.webp';
    }
  }

  function downloadBlob(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'focus-today.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Image saved');
  }

  function sheetMarkup() {
    if (!S.sheet) return '';
    switch (S.sheet.kind) {
      case 'task': return sheetMarkupTask();
      case 'app': return sheetMarkupApp();
      case 'appView': return sheetMarkupAppView();
      case 'course': return sheetMarkupCourse();
      case 'draft': return sheetMarkupDraft();
      case 'daily': return sheetMarkupDaily();
      case 'log': return sheetMarkupLog();
      case 'share': return sheetMarkupShare();
      default: return '';
    }
  }

  function renderSheet() {
    $('#sheetBody').innerHTML = sheetMarkup();
  }

  /* ── saves / deletes ───────────────────────────────────── */
  function saveApp() {
    const title = ($('#appTitle') || {}).value ? $('#appTitle').value.trim() : '';
    const sub = ($('#appSub') || {}).value ? $('#appSub').value.trim() : '';
    if (!title) { shakeEl($('#appTitle')); return; }
    if (S.sheet.mode === 'edit') {
      const a = apps().find(x => x.id === S.sheet.id);
      if (a) Object.assign(a, { title, sub, status: S.sheet.status || a.status || 'Submitted', u: Date.now() });
      save(); closeSheet(); render(); toast('Changes saved');
    } else {
      apps().push({ title, sub, status: S.sheet.status || 'Submitted', progress: 0, time: '', type: 'video', id: uid(), created: Date.now(), src: 'mine', u: Date.now() });
      S.appFilter = 'all';
      save(); closeSheet(); render(); toast('Application added');
    }
  }

  function deleteApp(id) {
    store.items.apps = apps().filter(x => x.id !== id);
    store.adel = store.adel || {};
    store.adel[id] = 1;
    closeSheet();
    save(); render(); toast('Application deleted');
  }

  function saveCourse() {
    const title = ($('#courseTitle') || {}).value ? $('#courseTitle').value.trim() : '';
    const sub = ($('#courseSub') || {}).value ? $('#courseSub').value.trim() : '';
    const link = safeLink(($('#courseLink') || {}).value || '');
    const progress = Math.max(0, Math.min(100, Number(($('#courseProgress') || {}).value) || 0));
    if (!title) { shakeEl($('#courseTitle')); return; }
    if (S.sheet.mode === 'edit') {
      const c = courses().find(x => x.id === S.sheet.id);
      if (c) Object.assign(c, { title, sub, type: S.sheet.type || c.type || 'video', link, progress, u: Date.now() });
      save(); closeSheet(); render(); toast('Changes saved');
    } else {
      courses().push({ title, sub, status: '', progress, time: '', type: S.sheet.type || 'video', link, id: uid(), created: Date.now(), u: Date.now() });
      S.courseFilter = 'all';
      save(); closeSheet(); render(); toast('Course added');
    }
  }

  function deleteCourse(id) {
    store.items.courses = courses().filter(x => x.id !== id);
    store.cdel = store.cdel || {};
    store.cdel[id] = 1;
    closeSheet(); save(); render(); toast('Course deleted');
  }

  function saveDraft() {
    const name = ($('#draftName') || {}).value ? $('#draftName').value.trim() : '';
    const link = safeLink(($('#draftLink') || {}).value || '');
    const current = S.sheet.mode === 'edit' ? drafts().find(x => x.id === S.sheet.id) : null;
    const cat = S.sheet.cat || (current && current.cat) || 'Buy later';
    const photo = S.sheet.photo || '';
    if (!name) { shakeEl($('#draftName')); return; }
    if (S.sheet.mode === 'edit') {
      const d = drafts().find(x => x.id === S.sheet.id);
      if (d) {
        d.name = name; d.cat = cat; d.link = link || null;
        if (photo && photo !== d.src) d.src = photo;
        d.u = Date.now();
      }
      closeSheet(); save(); render(); renderViewer(); toast('Changes saved');
    } else {
      drafts().push({ id: uid(), name, cat, at: Date.now(), src: photo || null, link: link || null });
      S.draftCat = 'all';
      save(); closeSheet(); render(); toast('Draft saved');
    }
  }

  function deleteDraft(id) {
    store.drafts = drafts().filter(x => x.id !== id);
    store.ddel = store.ddel || {};
    store.ddel[id] = 1;
    S.viewer = null;
    closeSheet(); save(); render(); renderViewer(); toast('Draft deleted');
  }

  function saveDaily() {
    const title = ($('#dailyTitle') || {}).value ? $('#dailyTitle').value.trim() : '';
    const sub = ($('#dailySub') || {}).value ? $('#dailySub').value.trim() : '';
    const time = ($('#dailyTime') || {}).value ? $('#dailyTime').value.trim() : '';
    const body = ($('#dailyBody') || {}).value ? $('#dailyBody').value.trim() : '';
    if (!title) { shakeEl($('#dailyTitle')); return; }
    if (S.sheet.mode === 'edit') {
      const it = dailyItems().find(x => x.id === S.sheet.id);
      if (it) Object.assign(it, { title, sub, time: time || it.time || '', body, u: Date.now() });
      closeSheet(); save(); render(); renderViewer(); toast('Changes saved');
    } else {
      items().daily.unshift({ title, sub, status: '', progress: 0, time: time || stamp(Date.now()), type: 'video', body, id: uid(), created: Date.now(), src: 'mine' });
      save(); closeSheet(); render(); toast('Note added');
    }
  }

  function deleteDaily(id) {
    store.items.daily = dailyItems().filter(x => x.id !== id);
    store.dseen = Array.isArray(store.dseen) ? store.dseen : [];
    S.viewer = null;
    closeSheet(); save(); render(); renderViewer(); toast('Note deleted');
  }

  function shakeEl(el) {
    if (!el) return;
    el.focus();
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 420);
  }

  /* draft photos */
  function shrinkPhoto(file, done) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 900;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        done(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => done(null);
      img.src = reader.result;
    };
    reader.onerror = () => done(null);
    reader.readAsDataURL(file);
  }

  function paintPhotoPreview() {
    const btn = $('#photoPick');
    if (!btn) return;
    const photo = S.sheet && S.sheet.photo;
    btn.innerHTML = photo ? `<img src="${esc(photo)}" alt="">` : `<span class="ph">${icon('camera')}Add a photo</span>`;
  }

  /* ── notifications ─────────────────────────────────────── */
  function notifMarkup() {
    const open = tasksOn(TODAY).filter(t => !t.done);
    const rows = [];
    if (running) {
      rows.push({ ic: 'pause', tone: '', title: running.paused ? 'Focus paused' : 'Focus is running', sub: clock(remainingMs()) + ' left' });
    }
    if (open.length) {
      rows.push({ ic: 'tasks', tone: '', title: open.length + ' task' + (open.length === 1 ? '' : 's') + ' still open today', sub: open[0].title });
    } else if (tasksOn(TODAY).length) {
      rows.push({ ic: 'check', tone: '', title: 'All tasks done today', sub: 'the rest can wait.' });
    }
    if (streak() > 0) {
      rows.push({ ic: 'flame', tone: 'warm', title: streak() + '-day streak', sub: 'keep the thread warm.' });
    }
    if (freezes() > 0) {
      rows.push({ ic: 'snow', tone: 'cool', title: freezes() + ' freeze' + (freezes() === 1 ? '' : 's') + ' left', sub: 'for a rough day.' });
    }
    if (!rows.length) {
      rows.push({ ic: 'check', tone: '', title: 'All clear', sub: 'nothing needs you right now.' });
    }
    return `<div class="notif-head"><b>Notifications</b><span>today</span></div>` +
      rows.map(r => `<div class="notif-row"><span class="notif-ico ${r.tone}">${icon(r.ic)}</span><p>${esc(r.title)}<small>${esc(r.sub)}</small></p></div>`).join('');
  }

  function renderNotif() {
    const pop = $('#notifPop');
    if (pop) pop.innerHTML = notifMarkup();
  }

  function setNotif(open) {
    notifOpen = open;
    const pop = $('#notifPop');
    const btn = $('#notifBtn');
    if (!pop || !btn) return;
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) renderNotif();
  }

  function closeNotif() { if (notifOpen) setNotif(false); }

  function updateNotifDot() {
    const dot = $('#notifDot');
    if (dot) dot.hidden = !(running || tasksOn(TODAY).some(t => !t.done));
  }

  /* ── task actions ──────────────────────────────────────── */
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  }

  function copyText(text) {
    const done = ok => toast(ok ? 'Copied — share it anywhere' : 'Couldn’t copy this one');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true), () => done(legacyCopy(text)));
    } else {
      done(legacyCopy(text));
    }
  }

  function shareWin() {
    const info = S.focusInfo || {};
    const task = focusTaskRecord();
    const name = task ? '“' + task.title + '”' : '';
    let text;
    if (S.focusDone) {
      const mins = Math.round(info.mins || 0);
      text = (mins ? mins + ' focused minutes' : 'Focus session') + (name ? ' on ' + name : '') + ' — where i’m at.';
    } else if (running) {
      const block = Math.round((running.total || SESSION_MIN * 60000) / 60000);
      const left = Math.max(0, Math.ceil(remainingMs() / 60000));
      text = 'Focusing' + (name ? ' on ' + name : '') + ' · ' + block + ' min block, ' + left + ' to go — where i’m at.';
    } else {
      text = 'Focus session' + (name ? ' on ' + name : '') + ' — where i’m at.';
    }
    if (navigator.share) {
      navigator.share({ title: "Where I'm At", text }).catch(err => {
        if (!err || err.name !== 'AbortError') copyText(text);
      });
    } else {
      copyText(text);
    }
  }

  function toggleTask(id) {
    const t = store.tasks.find(x => x.id === id);
    if (!t) return;
    t.done = !t.done;
    t.doneDate = t.done ? TODAY : null;
    t.u = Date.now();
    save(); render();
  }

  function toggleSub(taskId, subId) {
    const t = store.tasks.find(x => x.id === taskId);
    if (!t) return;
    const s = (t.subs || []).find(x => x.id === subId);
    if (!s) return;
    s.done = !s.done;
    t.u = Date.now();
    save(); render();
    if (S.focusOpen) renderFocus();
  }

  function courseItems(c) {
    const raw = Array.isArray(c && c.items) ? c.items : [];
    return raw.filter(i => i && typeof i.title === 'string' && i.title.trim());
  }

  function courseView() {
    const c = courses().find(x => x.id === S.courseId);
    if (!c) { S.tab = 'courses'; return coursesView(); }
    const p = Math.max(0, Math.min(100, Number(c.progress) || 0));
    const items = courseItems(c);
    const doneN = items.filter(i => i.done).length;
    const pid = playlistId(c);
    const loading = S.courseLoad === c.id;
    const err = S.courseErr === c.id;
    const rows = items.length ? items.map(i => `
      <li class="ctask${i.done ? ' done' : ''}">
        <button class="ctask-check${i.done ? ' on' : ''}" data-course="${esc(c.id)}" data-course-item="${esc(i.id)}" aria-pressed="${i.done}" aria-label="${i.done ? 'Mark not done' : 'Mark done'}">${i.done ? icon('check') : ''}</button>
        <span class="ctask-t" dir="auto">${esc(en(i.title))}</span>
      </li>`).join('') : '';

    return `<header class="page-head course-head">
      <div>
        <h1 dir="auto">${esc(en(c.title))}</h1>
        <p class="head-sub">${items.length ? doneN + ' of ' + items.length + ' done' : (pid ? 'Playlist' : 'No items yet')}</p>
      </div>
      <button class="cal-arrow" data-nav="back" aria-label="Back">${icon('back')}</button>
    </header>
    <section class="block">
      <div class="course-meta">
        <span class="type-ico ${c.type || 'video'}">${icon((c.type === 'book') ? 'book' : (c.type === 'path') ? 'path' : 'video')}</span>
        <span class="cbody">
          ${c.sub ? `<small dir="auto">${esc(c.sub)}</small>` : '<small>No source</small>'}
          <span class="bar"><i style="width:${p}%"></i></span>
        </span>
        <span class="cpct">${p}%</span>
      </div>
    </section>
    <section class="block">
      <div class="block-head"><h2>Videos</h2><span class="count">${doneN} / ${items.length}</span></div>
      ${loading ? '<p class="citem-note">Loading videos…</p>' : ''}
      ${err ? '<p class="citem-note err">Could not read that playlist. Add them by hand below.</p>' : ''}
      ${(!loading && pid && !items.length && !err) ? `<button class="citem-fetch" data-course-fetch="${esc(c.id)}">Pull videos from the playlist</button>` : ''}
      ${rows ? `<ul class="ctasks">${rows}</ul>` : (loading ? '' : '<p class="citem-note">No items yet.</p>')}
      <div class="citem-add">
        <input class="citem-input" data-course-input="${esc(c.id)}" type="text" dir="auto" maxlength="90" autocomplete="off" enterkeyhint="done" placeholder="Add a video or task…">
        <button data-course-add="${esc(c.id)}" aria-label="Add item">${icon('plus')}</button>
      </div>
      <button class="btn-ghost view-edit" data-course-edit="${esc(c.id)}">Edit course</button>
    </section>`;
  }

  function playlistId(c) {
    const hay = ((c && c.link) || '') + ' ' + ((c && c.sub) || '');
    const m = hay.match(/[?&]list=([A-Za-z0-9_-]{10,60})/);
    return m ? m[1] : '';
  }

  function loadPlaylist(courseId) {
    const c = courses().find(x => x.id === courseId);
    if (!c) return;
    const pid = playlistId(c);
    if (!pid) return;
    S.courseLoad = c.id;
    S.courseErr = null;
    render();
    fetch(YT_API + '/?list=' + encodeURIComponent(pid))
      .then(r => r.json())
      .then(d => {
        const course = courses().find(x => x.id === courseId);
        if (!course) return;
        const titles = ((d && d.titles) || []).map(t => String(t || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
        if (!titles.length) throw new Error('empty');
        course.items = titles.map(t => ({ id: uid(), title: t, done: false }));
        course.u = Date.now();
        S.courseLoad = null;
        save(); render(); toast(course.items.length + ' videos added');
      })
      .catch(() => {
        S.courseLoad = null;
        S.courseErr = courseId;
        render();
      });
  }

  function toggleCourseItem(courseId, itemId) {
    const c = courses().find(x => x.id === courseId);
    if (!c) return;
    c.items = Array.isArray(c.items) ? c.items : [];
    const it = c.items.find(x => x.id === itemId);
    if (!it) return;
    it.done = !it.done;
    c.u = Date.now();
    S.openCourse = c.id;
    save(); render();
  }

  function addCourseItem(courseId) {
    const c = courses().find(x => x.id === courseId);
    if (!c) return;
    const input = document.querySelector('[data-course-input="' + courseId + '"]');
    const title = input ? input.value.trim() : '';
    if (!title) { if (input) shakeEl(input); return; }
    c.items = Array.isArray(c.items) ? c.items : [];
    c.items.push({ id: uid(), title, done: false });
    c.u = Date.now();
    S.courseId = c.id;
    save(); render(); toast('Item added');
    requestAnimationFrame(() => {
      const next = document.querySelector('[data-course-input="' + courseId + '"]');
      if (next) next.focus({ preventScroll: true });
    });
  }

  function addSubtask(taskId) {
    const t = store.tasks.find(x => x.id === taskId);
    if (!t) return;
    const input = $('#view .sub-input') || $('.sub-input');
    const title = input ? input.value.trim() : '';
    if (!title) { shakeEl(input); return; }
    t.subs = Array.isArray(t.subs) ? t.subs : [];
    t.subs.push({ id: uid(), title, done: false });
    t.u = Date.now();
    S.openSubs = t.id;
    save(); render(); toast('Subtask added');
    requestAnimationFrame(() => {
      const next = $('#view .sub-input');
      if (next) next.focus({ preventScroll: true });
    });
  }

  function deleteSub(taskId, subId) {
    const t = store.tasks.find(x => x.id === taskId);
    if (!t) return;
    t.subs = (t.subs || []).filter(x => x.id !== subId);
    t.u = Date.now();
    save(); render(); toast('Subtask removed');
  }

  function deleteTask(id) {
    store.tasks = store.tasks.filter(x => x.id !== id);
    S.openMenu = null;
    if (S.openSubs === id) S.openSubs = null;
    save(); render(); toast('Task deleted');
  }

  function logSession(taskId, secs) {
    if (!secs || secs < 60) return;
    const t = new Date(Date.now() - secs * 1000);
    store.sessions = store.sessions || [];
    store.sessions.push({
      id: 'v3-' + Date.now().toString(36),
      date: iso(t),
      start: t.getTime(),
      secs: Math.round(secs),
      taskId: taskId || '',
      manual: true
    });
    save();
  }

  function startTimer(taskId) {
    if (running) { openFocus(); return; }
    running = {
      taskId: taskId || null,
      startedAt: Date.now(),
      endsAt: Date.now() + SESSION_MIN * 60000,
      total: SESSION_MIN * 60000,
      paused: false,
      pauseLeft: 0
    };
    S.focusOpen = true;
    S.focusDone = false;
    S.focusInfo = null;
    duckTapIdx = 0;
    render();
    renderFocus();
    clearInterval(ticker);
    ticker = setInterval(updateTimer, 250);
    updateTimer();
  }

  function collectSession() {
    if (!running) return { mins: 0, taskId: null, elapsed: 0, total: 0 };
    const total = running.total;
    const elapsed = Math.min(total, total - remainingMs());
    const mins = Math.max(0, Math.round(elapsed / 60000));
    const taskId = running.taskId;
    clearInterval(ticker);
    ticker = 0;
    running = null;
    logSession(taskId, elapsed / 1000);
    return { mins, taskId, elapsed, total };
  }

  function endFocus() {
    const info = collectSession();
    S.focusOpen = false;
    S.focusDone = false;
    S.focusInfo = null;
    renderFocus();
    render();
    toast(info.elapsed >= 60000 ? 'Logged · ' + info.mins + ' min' : 'Session ended');
  }

  function completeTimer() {
    const info = collectSession();
    if (S.focusOpen) {
      S.focusDone = true;
      S.focusInfo = info;
      duckTapIdx = 0;
      renderFocus();
    } else {
      S.focusDone = false;
      S.focusInfo = null;
    }
    render();
    if (!S.focusOpen) toast(info.elapsed >= 60000 ? 'Session logged · ' + info.mins + ' min' : 'Session ended');
  }

  function addTask(title, est, extra) {
    const x = extra || {};
    const date = x.date || S.date;
    store.tasks.push({
      id: 'v3-' + Date.now().toString(36),
      title, tag: x.tag || 'General', date, notes: x.notes || '', done: false,
      subs: x.subs || [], prio: x.prio || 'medium', est, kind: '', link: '', time: '',
      remind: 'off', repeat: x.repeat || 'never', repeatDays: [], repeatStart: '', repeatEnd: '',
      u: Date.now()
    });
    if (date !== S.date) S.date = date;
    save(); render(); toast('Task added');
  }

  function addDraftSub() {
    if (!S.sheet) return;
    const el = $('#taskSub');
    const v = el ? el.value.trim() : String(S.sheet.subDraft || '').trim();
    if (!v) return;
    S.sheet.subs = (S.sheet.subs || []).concat([{ id: uid(), title: v, done: false }]);
    S.sheet.subDraft = '';
    renderSheet();
    const next = $('#taskSub');
    if (next) next.focus({ preventScroll: true });
  }

  function saveTaskFromSheet() {
    const input = $('#taskTitle');
    const title = (input ? input.value : (S.sheet.title || '')).trim();
    if (!title) { shakeEl(input); return; }
    const notesEl = $('#taskNotes');
    const dayEl = $('#taskDate');
    const day = (dayEl && dayEl.value) || S.sheet.day || S.date;
    addTask(title, S.est, {
      tag: S.sheet.track || 'General',
      date: day,
      prio: S.sheet.prio || 'medium',
      repeat: S.sheet.repeat || 'never',
      notes: notesEl ? notesEl.value : (S.sheet.notes || ''),
      subs: (S.sheet.subs || []).slice()
    });
    closeSheet();
  }

  function rollRepeats() {
    const list = store.tasks || [];
    if (!list.length) return;
    const have = new Set(list.map(t => t.date + '|' + String(t.title || '').trim().toLowerCase()));
    const dow = parseISO(TODAY).getDay();
    const add = [];
    list.slice().forEach(t => {
      const rep = t.repeat || 'never';
      if (rep === 'never' || !t.date || t.date >= TODAY) return;
      let due = null;
      if (rep === 'daily') due = TODAY;
      else if (rep === 'weekdays') due = (dow === 0 || dow === 6) ? null : TODAY;
      else if (rep === 'weekly') due = parseISO(t.date).getDay() === dow ? TODAY : null;
      if (!due) return;
      const key = due + '|' + String(t.title || '').trim().toLowerCase();
      if (have.has(key)) return;
      have.add(key);
      add.push(Object.assign({}, t, {
        id: 'v3-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4),
        date: due,
        done: false,
        subs: (t.subs || []).map(x => ({ id: uid(), title: x.title, done: false })),
        u: Date.now()
      }));
    });
    if (add.length) { store.tasks.push(...add); save(); }
  }

  /* ── render ────────────────────────────────────────────── */
  function updateTimer() {
    if (!running) return;
    const left = remainingMs();
    const label = $('#ctaLabel');
    if (label) label.textContent = (left > 0 ? 'Back to focus · ' : 'Logging · ') + clock(left);
    if (S.date === TODAY && S.tab === 'tasks') {
      const num = $('#ringNum');
      const cap = $('#ringCap');
      if (num) { num.textContent = clock(left); num.classList.add('time'); }
      if (cap) cap.textContent = 'remaining';
      const elapsed = (running.total - left) / 60000;
      const liveLeft = Math.max(0, goal() - Math.round(minutesOn(TODAY) + elapsed));
      const le = $('#lgLeft');
      if (le) le.innerHTML = liveLeft + '<small>m</small>';
      paintRing(Math.max(0, left / running.total));
    }
    if (S.focusOpen) {
      const fc = $('#focusClock');
      if (fc) fc.textContent = clock(left);
      const bar = $('#focusBar');
      if (bar) bar.style.width = (100 * (running.total - left) / running.total).toFixed(1) + '%';
    }
    if (left <= 0) completeTimer();
  }

  function currentView() {
    switch (S.tab) {
      case 'calendar': return calendarView();
      case 'course': return courseView();
      case 'apps': return appsView();
      case 'courses': return coursesView();
      case 'drafts': return draftsView();
      case 'daily': return dailyView();
      case 'profile': return profileView();
      case 'settings': return settingsView();
      case 'achievements': return achievementsView();
      case 'history': return historyView();
      case 'review': return reviewView();
      default: return tasksView();
    }
  }

  function render() {
    if (REAL_TABS.includes(S.tab)) S.lastTab = S.tab;
    $('#streakN').textContent = streak();
    $('#freezeN').textContent = freezes();
    // top bar: Home keeps freezes + bell; every other screen is streak + profile
    const isHome = S.tab === 'tasks';
    const pb = $('#profileBtn');
    if (pb) pb.style.display = (isHome || S.tab === 'profile') ? 'none' : '';
    const nb = $('#notifBtn');
    if (nb) nb.style.display = isHome ? '' : 'none';
    const fz = document.querySelector('.topbar-r .chip.counter:not(.warm)');
    if (fz) fz.style.display = isHome ? '' : 'none';
    updateNotifDot();
    if (notifOpen) renderNotif();
    $('#view').innerHTML = currentView();
    if (S.tab === 'tasks') {
      const g = goal();
      paintRing(running && S.date === TODAY
        ? Math.max(0, remainingMs() / running.total)
        : g > 0 ? Math.min(1, minutesOn(S.date) / g) : 0);
      requestAnimationFrame(centerWeek);
      wireWeekSwipe();
    }
    const tabFor = S.tab === 'calendar' ? 'tasks' : (S.tab === 'course' ? 'courses' : S.tab);
    $$('.tab').forEach(b => {
      const on = b.dataset.tab === tabFor;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    try { history.replaceState(null, '', '#/' + S.tab); } catch (e) {}
  }

  /* ── view events ───────────────────────────────────────── */
  $('#view').addEventListener('click', e => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      const nav = navEl.dataset.nav;
      S.tab = nav === 'back' ? (S.lastTab || 'tasks') : nav;
      S.openMenu = null;
      S.openSubs = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const setEl = e.target.closest('[data-set]');
    if (setEl) {
      if (setEl.dataset.set === 'name') saveName();
      else if (setEl.dataset.set === 'theme') toggleTheme();
      return;
    }

    const editEl = e.target.closest('[data-edit]');
    if (editEl) { editField(editEl.dataset.edit); return; }

    const prefEl = e.target.closest('[data-pref]');
    if (prefEl) { setPref(prefEl.dataset.pref, prefEl.dataset.val); return; }

    const actBtn = e.target.closest('[data-act]');
    if (actBtn && actBtn.dataset.act) {
      const a = actBtn.dataset.act;
      if (a === 'log-session') { openSheet('log'); return; }
      if (a === 'share-week') { shareWeek(); return; }
      if (a === 'push') { askPush(); return; }
      if (a === 'test-notif') { testNotif(); return; }
      if (a === 'export') { exportStore(); return; }
      if (a === 'restore') { restoreBackup(); return; }
      if (a === 'reset') { resetFlow(actBtn); return; }
    }

    const pmEl = e.target.closest('[data-pm]');
    if (pmEl) { S.pm = pmEl.dataset.pm; render(); return; }

    const cfgEl = e.target.closest('[data-cfg]');
    if (cfgEl) {
      const key = cfgEl.dataset.cfg;
      const val = cfgEl.dataset.val;
      store.settings = store.settings || {};
      store.settings[key] = /^\d+$/.test(val) ? Number(val) : val;
      save(); render(); toast('Saved');
      return;
    }

    const dataEl = e.target.closest('[data-act="export"], [data-act="reset"]');
    if (dataEl) {
      if (dataEl.dataset.act === 'export') { exportStore(); return; }
      resetFlow(dataEl);
      return;
    }

    const goalEl = e.target.closest('[data-goal]');
    if (goalEl) {
      setGoal(Number(goalEl.dataset.goal));
      return;
    }

    const calBtn = e.target.closest('[data-cal]');
    if (calBtn) {
      const act = calBtn.dataset.cal;
      if (act === 'open') {
        S.calMonth = S.date.slice(0, 7);
        S.tab = 'calendar';
        S.openMenu = null;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const base = calMonthDate();
      if (act === 'prev') base.setMonth(base.getMonth() - 1);
      else if (act === 'next') base.setMonth(base.getMonth() + 1);
      else if (act === 'today') { const n = new Date(); base.setFullYear(n.getFullYear(), n.getMonth(), 1); }
      S.calMonth = base.getFullYear() + '-' + String(base.getMonth() + 1).padStart(2, '0');
      render();
      return;
    }

    const calDay = e.target.closest('[data-cal-day]');
    if (calDay) {
      S.date = calDay.dataset.calDay;
      S.calMonth = S.date.slice(0, 7);
      render();
      return;
    }

    const day = e.target.closest('.day');
    if (day) {
      S.date = day.dataset.date;
      S.openMenu = null;
      S.openSubs = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const shAct = e.target.closest('#sheetBody [data-act]');
    if (shAct) {
      const sa = shAct.dataset.act;
      if (sa === 'share-mode') { S.sheet.mode2 = shAct.dataset.mode === 'rings' ? 'rings' : 'duck'; renderSheet(); return; }
      if (sa === 'share-image') { shareImage(); return; }
    }

    const subAct = e.target.closest('.task [data-act]');
    if (subAct) {
      const act = subAct.dataset.act;
      if (act === 'subs') {
        const id = subAct.closest('.task').dataset.id;
        S.openSubs = S.openSubs === id ? null : id;
        S.openMenu = null;
        render();
        if (S.openSubs) requestAnimationFrame(() => {
          const t = store.tasks.find(x => x.id === S.openSubs);
          const input = $('#view .sub-input');
          if (input && (!t || !(t.subs || []).length)) input.focus({ preventScroll: true });
        });
        return;
      }
      if (act === 'share-mode') {
        S.sheet.mode2 = subAct.dataset.mode === 'rings' ? 'rings' : 'duck';
        renderSheet();
        return;
      }
      if (act === 'share-image') { shareImage(); return; }
      if (act === 'sub-toggle' || act === 'sub-del' || act === 'sub-add') {
        const task = subAct.closest('.task');
        const id = task.dataset.id;
        const row = subAct.closest('.sub-row');
        if (act === 'sub-toggle' && row) toggleSub(id, row.dataset.sub);
        else if (act === 'sub-del' && row) deleteSub(id, row.dataset.sub);
        else if (act === 'sub-add') addSubtask(id);
        return;
      }
    }

    const menuItem = e.target.closest('.tmenu button');
    if (menuItem) {
      const li = menuItem.closest('.task');
      const id = li && li.dataset.id;
      if (menuItem.dataset.act === 'delete') deleteTask(id);
      if (menuItem.dataset.act === 'rowstart') {
        S.openMenu = null;
        S.openSubs = null;
        if (running) { openFocus(); render(); }
        else startTimer(id);
      }
      return;
    }

    const filter = e.target.closest('[data-filter]');
    if (filter) { S.appFilter = filter.dataset.filter; render(); return; }

    const ctype = e.target.closest('[data-ctype]');
    if (ctype) { S.courseFilter = ctype.dataset.ctype; render(); return; }

    const cat = e.target.closest('[data-cat]');
    if (cat) { S.draftCat = cat.dataset.cat; render(); return; }

    const appRow = e.target.closest('[data-app]');
    if (appRow) { openSheet('appView', { id: appRow.dataset.app }); return; }


    const cFetch = e.target.closest('[data-course-fetch]');
    if (cFetch) { loadPlaylist(cFetch.dataset.courseFetch); return; }

    const cItem = e.target.closest('[data-course-item]');
    if (cItem) { toggleCourseItem(cItem.dataset.course, cItem.dataset.courseItem); return; }

    const cAdd = e.target.closest('[data-course-add]');
    if (cAdd) { addCourseItem(cAdd.dataset.courseAdd); return; }

    const cEdit = e.target.closest('[data-course-edit]');
    if (cEdit) { openSheet('course', { mode: 'edit', id: cEdit.dataset.courseEdit }); return; }

    const courseRow = e.target.closest('[data-course]');
    if (courseRow && !e.target.closest('[data-course-item]')) {
      const id = courseRow.dataset.course;
      S.courseId = id;
      S.tab = 'course';
      S.openMenu = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const c = courses().find(x => x.id === id);
      if (c && playlistId(c) && !courseItems(c).length) loadPlaylist(id);
      return;
    }
    if (courseRow) { openSheet('course', { mode: 'edit', id: courseRow.dataset.course }); return; }

    const draftCard = e.target.closest('[data-draft]');
    if (draftCard) { openViewer('draft', draftCard.dataset.draft); return; }

    const dailyRow = e.target.closest('[data-daily]');
    if (dailyRow) { openViewer('daily', dailyRow.dataset.daily); return; }

    const add = e.target.closest('[data-add]');
    if (add) {
      const kind = add.dataset.add;
      if (kind === 'task') { openSheet('task'); return; }
      if (kind === 'app') { openSheet('app', { mode: 'add', status: 'Submitted' }); return; }
      if (kind === 'course') { openSheet('course', { mode: 'add', type: 'video' }); return; }
      if (kind === 'draft') { openSheet('draft', { mode: 'add', cat: 'Buy later' }); return; }
      if (kind === 'daily') { openSheet('daily', { mode: 'add' }); return; }
    }

    const actEl = e.target.closest('[data-act]');
    if (actEl) {
      const act = actEl.dataset.act;
      if (act === 'toggle') { toggleTask(actEl.closest('.task').dataset.id); return; }
      if (act === 'menu') {
        const id = actEl.closest('.task').dataset.id;
        S.openMenu = S.openMenu === id ? null : id;
        S.openSubs = null;
        render();
        return;
      }
      if (act === 'start') {
        if (S.date !== TODAY) { S.date = TODAY; S.tab = 'tasks'; render(); return; }
        if (running) openFocus(); else startTimer(null);
        return;
      }
    }

    const taskRow = e.target.closest('.task-row');
    if (taskRow && !e.target.closest('.tmore, .tsubs, .tmenu')) {
      if (S.openMenu) { S.openMenu = null; render(); return; }
      toggleTask(taskRow.closest('.task').dataset.id);
    }
  });

  $('#view').addEventListener('change', e => {
    const num = e.target.closest('[data-num]');
    if (num) {
      const v = Math.max(Number(num.min) || 1, Math.min(Number(num.max) || 999, Number(num.value) || 0));
      store.settings = store.settings || {};
      store.settings[num.dataset.num] = v;
      save(); render(); toast('Saved');
      return;
    }
    const tm = e.target.closest('[data-time]');
    if (tm) {
      store.settings = store.settings || {};
      store.settings[tm.dataset.time] = tm.value;
      save(); toast('Saved');
      return;
    }
    if (e.target.id === 'restoreFile' && e.target.files && e.target.files[0]) {
      applyRestore(e.target.files[0]);
    }
  });

  $('#view').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'setName') {
      e.preventDefault();
      saveName();
      return;
    }
    if (e.key === 'Escape' && e.target.classList.contains('sub-input')) {
      e.preventDefault();
      S.openSubs = null;
      render();
      return;
    }
    if (e.key !== 'Enter' || !e.target.classList.contains('sub-input')) return;
    e.preventDefault();
    addSubtask(e.target.closest('.task').dataset.id);
  });

  document.addEventListener('click', e => {
    if (S.openMenu && !e.target.closest('.tmenu') && !e.target.closest('.tmore') && !e.target.closest('#notifBtn')) {
      S.openMenu = null;
      render();
      e.stopPropagation();
    }
  }, true);

  $('#notifBtn').addEventListener('click', () => {
    if (S.openMenu) { S.openMenu = null; render(); }
    setNotif(!notifOpen);
  });

  $('#profileBtn').addEventListener('click', () => {
    closeNotif();
    S.tab = 'profile';
    S.openMenu = null;
    S.openSubs = null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.addEventListener('click', e => {
    if (notifOpen && !e.target.closest('#notifBtn') && !e.target.closest('#notifPop')) closeNotif();
  });

  /* ── focus events ──────────────────────────────────────── */
  $('#focusv').addEventListener('click', e => {
    const act = e.target.closest('[data-fact]');
    if (!act) return;
    const fact = act.dataset.fact;
    if (fact === 'close') closeFocus();
    else if (fact === 'toggle') togglePause();
    else if (fact === 'plus5') addFive();
    else if (fact === 'end') endFocus();
    else if (fact === 'duck') boopDuck(act);
    else if (fact === 'share') { openSheet('share', { mode2: 'duck' }); }
    else if (fact === 'again') {
      const id = S.focusInfo && S.focusInfo.taskId;
      S.focusDone = false;
      S.focusInfo = null;
      startTimer(id || null);
    } else if (fact === 'sub') {
      const task = focusTaskRecord();
      if (task) toggleSub(task.id, act.dataset.sub);
    }
  });

  /* ── sheet events ──────────────────────────────────────── */
  $('#sheet').addEventListener('click', e => {
    if (!S.sheet) return;

    const est = e.target.closest('[data-est]');
    if (est) {
      S.est = Number(est.dataset.est) || 25;
      $$('#estChips .f-chip').forEach(c => c.classList.toggle('on', c === est));
      return;
    }

    const trk = e.target.closest('[data-ttrack]');
    if (trk) {
      S.sheet.track = trk.dataset.ttrack;
      $$('#trackChips .f-chip').forEach(c => c.classList.toggle('on', c === trk));
      return;
    }

    const tday = e.target.closest('[data-tday]');
    if (tday) {
      S.sheet.day = tday.dataset.tday;
      const dEl = $('#taskDate');
      if (dEl) dEl.value = S.sheet.day;
      $$('#dayChips .f-chip').forEach(c => c.classList.toggle('on', c === tday));
      return;
    }

    const tpr = e.target.closest('[data-tprio]');
    if (tpr) {
      S.sheet.prio = tpr.dataset.tprio;
      $$('#prioChips .f-chip').forEach(c => c.classList.toggle('on', c === tpr));
      return;
    }

    const trp = e.target.closest('[data-trep]');
    if (trp) {
      S.sheet.repeat = trp.dataset.trep;
      $$('#repChips .f-chip').forEach(c => c.classList.toggle('on', c === trp));
      return;
    }

    const tsd = e.target.closest('[data-tsub-del]');
    if (tsd) {
      S.sheet.subs = (S.sheet.subs || []).filter((x, i) => String(i) !== tsd.dataset.tsubDel);
      renderSheet();
      return;
    }

    const status = e.target.closest('[data-status]');
    if (status) {
      S.sheet.status = status.dataset.status;
      $$('#statusChips .f-chip').forEach(c => c.classList.toggle('on', c === status));
      return;
    }

    const type = e.target.closest('[data-type]');
    if (type) {
      S.sheet.type = type.dataset.type;
      $$('#typeChips .f-chip').forEach(c => c.classList.toggle('on', c === type));
      return;
    }

    const cat = e.target.closest('[data-cat]');
    if (cat) {
      S.sheet.cat = cat.dataset.cat;
      $$('#catChips .f-chip').forEach(c => c.classList.toggle('on', c === cat));
      return;
    }

    const act = e.target.closest('[data-act]');
    if (!act) return;
    if (act.dataset.act === 'tsub-add') { addDraftSub(); return; }
    if (act.dataset.act === 'pick-photo') { const f = $('#photoInput'); if (f) f.click(); return; }
    if (act.dataset.act === 'sheet-close') { closeSheet(); return; }
    if (act.dataset.act === 'app-edit') { openSheet('app', { mode: 'edit', id: S.sheet.id }); return; }
    if (act.dataset.act === 'sheet-save') {
      if (S.sheet.kind === 'app') saveApp();
      else if (S.sheet.kind === 'course') saveCourse();
      else if (S.sheet.kind === 'draft') saveDraft();
      else if (S.sheet.kind === 'daily') saveDaily();
      return;
    }
    if (act.dataset.act === 'sheet-delete') {
      if (S.sheet.kind === 'app') deleteApp(S.sheet.id);
      else if (S.sheet.kind === 'course') deleteCourse(S.sheet.id);
      else if (S.sheet.kind === 'draft') deleteDraft(S.sheet.id);
      else if (S.sheet.kind === 'daily') deleteDaily(S.sheet.id);
    }
  });

  $('#sheet').addEventListener('submit', e => {
    if (e.target.id === 'logForm') { e.preventDefault(); saveLogSession(); return; }
    if (e.target.id !== 'taskForm') return;
    e.preventDefault();
    saveTaskFromSheet();
  });

  $('#view').addEventListener('keydown', e => {
    const ci = e.target.closest('[data-course-input]');
    if (ci && e.key === 'Enter') { e.preventDefault(); addCourseItem(ci.dataset.courseInput); }
  });

  $('#sheet').addEventListener('input', e => {
    if (S.sheet && S.sheet.kind === 'task') {
      if (e.target.id === 'taskTitle') { S.sheet.title = e.target.value; return; }
      if (e.target.id === 'taskNotes') { S.sheet.notes = e.target.value; return; }
      if (e.target.id === 'taskSub') { S.sheet.subDraft = e.target.value; return; }
    }
    if (e.target.id === 'courseProgress') {
      e.target.style.setProperty('--p', e.target.value + '%');
      const v = $('#progVal');
      if (v) v.textContent = e.target.value + '%';
    }
  });

  $('#sheet').addEventListener('keydown', e => {
    if (e.target.id === 'taskSub' && e.key === 'Enter') { e.preventDefault(); addDraftSub(); }
  });

  $('#sheet').addEventListener('change', e => {
    if (e.target.id === 'taskDate' && S.sheet) {
      S.sheet.day = e.target.value || S.date;
      $$('#dayChips .f-chip').forEach(c => c.classList.toggle('on', c.dataset.tday === S.sheet.day));
      return;
    }
    if (e.target.id !== 'photoInput') return;
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    shrinkPhoto(file, data => {
      if (!data || !S.sheet) return;
      S.sheet.photo = data;
      paintPhotoPreview();
    });
  });

  /* ── viewer events ─────────────────────────────────────── */
  $('#viewer').addEventListener('click', e => {
    const act = e.target.closest('[data-vact]');
    if (!act || !S.viewer) return;
    const id = S.viewer.id;
    if (act.dataset.vact === 'close') closeViewer();
    if (act.dataset.vact === 'edit-daily') openSheet('daily', { mode: 'edit', id });
    if (act.dataset.vact === 'del-daily') deleteDaily(id);
    if (act.dataset.vact === 'edit-draft') openSheet('draft', { mode: 'edit', id });
    if (act.dataset.vact === 'del-draft') deleteDraft(id);
  });

  /* ── tabs / scrim / keys ───────────────────────────────── */
  document.querySelector('.tabbar').addEventListener('click', e => {
    const b = e.target.closest('.tab');
    if (!b) return;
    S.tab = b.dataset.tab;
    S.openMenu = null;
    if (S.sheet) closeSheet();
    if (S.viewer) { S.viewer = null; renderViewer(); }
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('#scrim').addEventListener('click', closeSheet);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (S.sheet) closeSheet();
      else if (S.viewer) closeViewer();
      else if (S.focusOpen) closeFocus();
      else if (notifOpen) closeNotif();
      else if (S.tab === 'settings') { S.tab = 'profile'; render(); }
      else if (S.tab === 'profile') { S.tab = S.lastTab || 'tasks'; render(); }
      else if (S.openMenu) { S.openMenu = null; render(); }
      else if (S.openSubs) { S.openSubs = null; render(); }
    }
  });

  window.addEventListener('hashchange', () => {
    const h = (location.hash || '').replace('#/', '');
    if (ROUTES.includes(h) && h !== S.tab) {
      S.tab = h;
      S.openMenu = null;
      if (S.sheet) closeSheet();
      if (S.viewer) { S.viewer = null; renderViewer(); }
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  /* ── boot ──────────────────────────────────────────────── */
  store = loadStore();
  applyPrefs();
  rollRepeats();
  seedApplications();
  applyTheme();
  const hash = (location.hash || '').replace('#/', '');
  if (ROUTES.includes(hash)) S.tab = hash;
  render();
})();
