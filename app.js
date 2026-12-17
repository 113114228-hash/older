/* =========================================================
   好厝邊｜每天來窗邊坐一下
   所有紀錄都只存在這台裝置的 localStorage，不會上傳。
   ========================================================= */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
    },
    getRaw: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    setRaw: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var params = new URLSearchParams(location.search);
  var forcedHour = params.has('hour') ? Math.min(23, Math.max(0, parseInt(params.get('hour'), 10) || 0)) : null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hourNow() { return forcedHour === null ? new Date().getHours() : forcedHour; }

  /* ---------- 時間、問候語 ---------- */
  function dayPart(h) {
    if (h < 5) return '半夜';
    if (h < 12) return '上午';
    if (h < 13) return '中午';
    if (h < 18) return '下午';
    return '晚上';
  }
  function greetFor(h) {
    if (h >= 5 && h < 11) return '早安！今天也慢慢來。';
    if (h >= 11 && h < 14) return '呷飽未？記得吃飯喔。';
    if (h >= 14 && h < 18) return '午安，喝杯水休息一下。';
    if (h >= 18 && h < 22) return '晚安，今天辛苦了。';
    return '夜深了，早點休息喔。';
  }
  function phaseFor(h) {
    if (h >= 5 && h < 7) return 'dawn';
    if (h >= 7 && h < 17) return 'day';
    if (h >= 17 && h < 19) return 'dusk';
    return 'night';
  }
  function clockParts() {
    var d = new Date();
    var h = hourNow();
    var m = forcedHour === null ? d.getMinutes() : 0;
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return { h: h, m: m, h12: h12, part: dayPart(h) };
  }

  var clockEl = $('#clock');
  var greetEl = $('#greet');
  var windowEl = $('#window');

  function renderClock() {
    var c = clockParts();
    clockEl.textContent = c.part + ' ' + c.h12 + ':' + pad(c.m);
    greetEl.textContent = greetFor(c.h);
  }

  /* ---------- 日曆與今天的一句話 ---------- */
  var WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var LUNAR_DAY = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
  var SAYINGS = [
    ['食果子，拜樹頭。', '吃水果的時候，要記得種樹的人。做人要飲水思源。'],
    ['一枝草，一點露。', '每一棵小草都有露水滋潤，每個人都有自己的路。'],
    ['好天著存雨來糧。', '天氣好的時候，就先為下雨天準備好糧食。'],
    ['甘願做，歡喜受。', '心甘情願去做，再辛苦也會覺得歡喜。'],
    ['呷緊弄破碗。', '吃太快會打破碗，做事慢慢來就好。'],
    ['一樣米飼百樣人。', '吃一樣的米，養出各種不同的人，每個人都不一樣。'],
    ['天公疼憨人。', '老實、認真的人，老天爺會照顧。'],
    ['家和萬事興。', '家裡和和氣氣，什麼事都會順利。'],
    ['笑一笑，十年少。', '常常笑，心情好，人也會變年輕。'],
    ['飯後走一走，活到九十九。', '吃飽飯後散散步，身體會比較健康。'],
    ['良言一句三冬暖。', '一句好話，能讓人溫暖整個冬天。'],
    ['吃飯皇帝大。', '吃飯最重要，再忙也要好好吃飯。'],
    ['知足常樂。', '知道滿足的人，常常是快樂的。'],
    ['慢慢來，比較快。', '不急不忙，反而做得又好又穩。'],
    ['戲棚下站久，就是你的。', '只要有耐心、肯等待，機會就會來。'],
    ['留得青山在，不怕沒柴燒。', '身體顧好最重要，其他的都可以慢慢來。']
  ];

  function lunarText(d) {
    try {
      var parts = new Intl.DateTimeFormat('zh-TW-u-ca-chinese', { month: 'long', day: 'numeric' }).formatToParts(d);
      var month = '', day = 0;
      parts.forEach(function (p) {
        if (p.type === 'month') month = p.value;
        if (p.type === 'day') day = parseInt(p.value, 10);
      });
      month = month.replace('冬月', '十一月').replace('臘月', '十二月');
      if (!month || !day || !LUNAR_DAY[day]) return '';
      return '農曆' + month + LUNAR_DAY[day];
    } catch (e) { return ''; }
  }
  function dayOfYear(d) {
    var start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000);
  }

  var today = {};
  function renderCalendar() {
    var d = new Date();
    today.key = dateKey(d);
    today.month = d.getMonth() + 1;
    today.day = d.getDate();
    today.week = WEEK[d.getDay()];
    today.lunar = lunarText(d);
    var s = SAYINGS[dayOfYear(d) % SAYINGS.length];
    today.saying = s[0];
    today.meaning = s[1];

    $('#cal-month').textContent = d.getFullYear() + ' 年 ' + today.month + ' 月';
    $('#cal-week').textContent = today.week;
    $('#cal-day').textContent = today.day;
    $('#cal-lunar').textContent = today.lunar || '　';
    $('#cal-front').classList.toggle('is-sunday', d.getDay() === 0);
    $('#saying').textContent = today.saying;
    $('#saying-meaning').textContent = today.meaning;
  }

  var calPad = $('#cal-pad');
  var flipBtn = $('#btn-flip');
  flipBtn.addEventListener('click', function () {
    var open = !calPad.classList.contains('is-open');
    calPad.classList.toggle('is-open', open);
    flipBtn.setAttribute('aria-expanded', String(open));
    flipBtn.textContent = open ? '把日曆蓋回去' : '掀開日曆，看今天的一句話';
  });

  /* ---------- 5.2 canvas：窗外的天空 ---------- */
  var SKY = {
    dawn: ['#f4c3a1', '#f8e2c3', '#cfe7ef'],
    day: ['#86c5e8', '#bfe2f3', '#e6f5fa'],
    dusk: ['#e98b62', '#f3b47e', '#fbe0b8'],
    night: ['#0b1631', '#14284d', '#24406b']
  };
  var sky = {
    canvas: $('#sky'), ctx: null, w: 0, h: 0, dpr: 1,
    phase: 'day', parts: [], raf: 0, last: 0, visible: true
  };
  sky.ctx = sky.canvas.getContext('2d');

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeParticles() {
    var p = [], i, w = sky.w, h = sky.h;
    if (sky.phase === 'night') {
      for (i = 0; i < 40; i++) p.push({ kind: 'star', x: rand(0, w), y: rand(h * .12, h * .62), r: rand(.6, 1.6), tw: rand(0, 6.28), sp: rand(.6, 1.6) });
      for (i = 0; i < 12; i++) p.push({ kind: 'fly', x: rand(0, w), y: rand(h * .55, h * .95), vx: rand(-.25, .25), vy: rand(-.2, .2), r: rand(1.8, 2.8), tw: rand(0, 6.28) });
    } else if (sky.phase === 'day') {
      for (i = 0; i < 3; i++) p.push({ kind: 'cloud', x: rand(0, w), y: rand(h * .2, h * .45), s: rand(.7, 1.15), vx: rand(.05, .12) });
      for (i = 0; i < 26; i++) p.push({ kind: 'seed', x: rand(0, w), y: rand(0, h), r: rand(1.4, 2.8), vx: rand(.08, .28), vy: rand(-.35, -.12), sw: rand(0, 6.28) });
    } else {
      for (i = 0; i < 24; i++) p.push({ kind: 'mote', x: rand(0, w), y: rand(0, h), r: rand(1.2, 2.4), vx: rand(-.1, .15), vy: rand(-.25, -.08), tw: rand(0, 6.28) });
    }
    sky.parts = p;   /* 最多 52 顆，控制在 60 顆以內 */
  }

  function sizeSky() {
    var r = sky.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    sky.dpr = Math.min(window.devicePixelRatio || 1, 2);
    sky.canvas.width = Math.round(r.width * sky.dpr);
    sky.canvas.height = Math.round(r.height * sky.dpr);
    sky.ctx.setTransform(sky.dpr, 0, 0, sky.dpr, 0, 0);
    sky.w = r.width;
    sky.h = r.height;
    makeParticles();
    drawSky(0);
  }

  function drawBody() {
    var ctx = sky.ctx, w = sky.w, h = sky.h, m = Math.min(w, h);
    var cfg = {
      day: { x: .8, y: .3, r: .075, c: '#fff1b8', g: 'rgba(255,240,180,.55)' },
      dawn: { x: .2, y: .5, r: .085, c: '#ffd9a8', g: 'rgba(255,214,160,.6)' },
      dusk: { x: .8, y: .48, r: .09, c: '#ffb46b', g: 'rgba(255,170,100,.55)' },
      night: { x: .8, y: .3, r: .06, c: '#f6f1d8', g: 'rgba(246,241,216,.35)' }
    }[sky.phase];
    var x = cfg.x * w, y = cfg.y * h, r = cfg.r * m;
    var glow = ctx.createRadialGradient(x, y, r * .6, x, y, r * 3.2);
    glow.addColorStop(0, cfg.g);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, 6.2832); ctx.fill();
    ctx.fillStyle = cfg.c;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }

  function drawCloud(c) {
    var ctx = sky.ctx, s = c.s * Math.min(sky.w, sky.h) / 300;
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 18 * s, 0, 6.2832);
    ctx.arc(c.x + 22 * s, c.y - 10 * s, 22 * s, 0, 6.2832);
    ctx.arc(c.x + 48 * s, c.y, 17 * s, 0, 6.2832);
    ctx.rect(c.x, c.y, 48 * s, 17 * s);
    ctx.fill();
  }

  function drawSky(dt) {
    var ctx = sky.ctx, w = sky.w, h = sky.h, t = performance.now() / 1000;
    if (!w) return;
    var c = SKY[sky.phase];
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, c[0]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    drawBody();

    sky.parts.forEach(function (p) {
      if (p.kind === 'star') {
        var a = .45 + .55 * Math.abs(Math.sin(t * p.sp + p.tw));
        ctx.fillStyle = 'rgba(255,250,230,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      } else if (p.kind === 'fly') {
        p.x += p.vx * dt * .06; p.y += p.vy * dt * .06 + Math.sin(t + p.tw) * .1;
        if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
        if (p.y < h * .5) p.vy = Math.abs(p.vy); if (p.y > h) p.vy = -Math.abs(p.vy);
        var fa = .35 + .65 * Math.abs(Math.sin(t * 1.3 + p.tw));
        var fg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        fg.addColorStop(0, 'rgba(255,214,102,' + (fa * .9).toFixed(3) + ')');
        fg.addColorStop(1, 'rgba(255,214,102,0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 6.2832); ctx.fill();
      } else if (p.kind === 'cloud') {
        p.x += p.vx * dt * .06;
        if (p.x > w + 20) p.x = -90;
        drawCloud(p);
      } else if (p.kind === 'seed') {
        p.x += (p.vx + Math.sin(t + p.sw) * .15) * dt * .06; p.y += p.vy * dt * .06;
        if (p.y < -6) { p.y = h + 6; p.x = rand(0, w); }
        if (p.x > w + 6) p.x = -6;
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.r * 1.6, p.y + p.r * 2.4); ctx.stroke();
      } else {
        p.x += p.vx * dt * .06; p.y += p.vy * dt * .06;
        if (p.y < -6) { p.y = h + 6; p.x = rand(0, w); }
        var ma = .35 + .5 * Math.abs(Math.sin(t + p.tw));
        ctx.fillStyle = 'rgba(255,236,180,' + ma.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
    });
  }

  function loop(now) {
    var dt = sky.last ? Math.min(now - sky.last, 50) : 16;
    sky.last = now;
    drawSky(dt);
    sky.raf = requestAnimationFrame(loop);
  }
  function startSky() {
    if (sky.raf || reduceMotion.matches || !sky.visible || document.hidden) return;
    sky.last = 0;
    sky.raf = requestAnimationFrame(loop);
  }
  function stopSky() {
    if (sky.raf) cancelAnimationFrame(sky.raf);
    sky.raf = 0;
  }

  function setPhase() {
    var phase = phaseFor(hourNow());
    windowEl.classList.remove('is-dawn', 'is-day', 'is-dusk', 'is-night');
    windowEl.classList.add('is-' + phase);
    if (phase !== sky.phase) {
      sky.phase = phase;
      makeParticles();
    }
    drawSky(0);
    catSleepCheck();
  }

  if ('ResizeObserver' in window) {
    new ResizeObserver(function () { sizeSky(); }).observe(sky.canvas);
  } else {
    window.addEventListener('resize', sizeSky);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      sky.visible = entries[0].isIntersecting;
      if (sky.visible) startSky(); else stopSky();
    }).observe(sky.canvas);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopSky(); else startSky();
  });
  reduceMotion.addEventListener && reduceMotion.addEventListener('change', function () {
    if (reduceMotion.matches) { stopSky(); drawSky(0); } else startSky();
  });

  /* ---------- 今天的三件小事 ---------- */
  var tasksKey = function () { return 'hcb-tasks-' + dateKey(); };
  var talkedBtn = $('#btn-talked');
  var stampEl = $('#stamp');
  var todayStatus = $('#today-status');

  function getTasks() { return store.get(tasksKey(), { water: false, breathe: false, talk: false }); }

  function renderTasks(announce) {
    var t = getTasks();
    t.water = plantWateredToday();
    $$('.task').forEach(function (li) {
      var k = li.getAttribute('data-task');
      li.classList.toggle('is-done', !!t[k]);
      $('.task-state', li).textContent = t[k] ? '完成了' : '還沒做';
    });
    talkedBtn.disabled = !!t.talk;
    talkedBtn.textContent = t.talk ? '今天說過話了' : '我說過話了';
    var all = t.water && t.breathe && t.talk;
    stampEl.classList.toggle('is-on', all);
    if (announce && all) todayStatus.textContent = '三件小事都做完了，今天很棒！';
  }
  function setTask(name) {
    var t = getTasks();
    t[name] = true;
    store.set(tasksKey(), t);
    renderTasks(true);
  }
  talkedBtn.addEventListener('click', function () { setTask('talk'); });

  /* ---------- 窗台上的茉莉花 ---------- */
  var plantSvg = $('#plant');
  var plantNote = $('#plant-note');
  var waterBtn = $('#btn-water');
  var STEM_HIDE = [.86, .62, .42, .22, 0, 0, 0, 0];
  var PLANT_LINES = [
    '茉莉花今天還沒喝水。',
    '冒出兩片新葉子了！明天再來澆水吧。',
    '又長了兩片葉子，綠油油的。',
    '長高了一點，看起來很有精神。',
    '長出一個小花苞了！',
    '開了第一朵茉莉花！',
    '第二朵也開了，聞起來好香。',
    '三朵都開了，滿屋子都是茉莉花香。'
  ];

  function plantState() { return store.get('hcb-plant', { days: 0, last: null }); }
  function plantWateredToday() { return plantState().last === dateKey(); }

  function renderPlant(animate) {
    var st = plantState();
    var stage = Math.min(st.days, 7);
    $$('[data-stage]', plantSvg).forEach(function (el) {
      var from = +el.getAttribute('data-stage');
      var until = el.hasAttribute('data-until') ? +el.getAttribute('data-until') : 99;
      var on = stage >= from && stage <= until;
      var was = el.classList.contains('on');
      el.classList.toggle('on', on);
      if (on && !was && animate && !reduceMotion.matches) {
        el.classList.add('grow');
        el.addEventListener('animationend', function () { el.classList.remove('grow'); }, { once: true });
      }
    });
    plantSvg.style.setProperty('--stem-hide', STEM_HIDE[stage]);
    var watered = st.last === dateKey();
    waterBtn.disabled = watered;
    waterBtn.lastChild.textContent = watered ? '今天澆過了' : '幫它澆水';
    plantNote.textContent = watered ? PLANT_LINES[Math.max(1, stage)] : (stage > 0 ? '茉莉花今天還沒喝水，已經澆了 ' + st.days + ' 天。' : PLANT_LINES[0]);
    $('#plant-title').textContent = '窗台上的茉莉花' + (stage >= 5 ? '，已經開花了' : stage >= 4 ? '，長出花苞了' : '');
  }

  function waterPlant(demo) {
    var st = plantState();
    if (!demo && st.last === dateKey()) return;
    st.days += 1;
    st.last = demo ? null : dateKey();
    store.set('hcb-plant', st);
    if (reduceMotion.matches) {
      renderPlant(false);
      renderTasks(true);
      return;
    }
    waterBtn.disabled = true;
    plantSvg.classList.add('is-watering');
    setTimeout(function () {
      plantSvg.classList.remove('is-watering');
      renderPlant(true);
      renderTasks(true);
    }, 1600);
  }
  waterBtn.addEventListener('click', function () { waterPlant(false); });

  /* ---------- 橘貓阿咪 ---------- */
  var cat = $('#cat');
  var catNote = $('#cat-note');
  var CAT_LINES = ['呼嚕呼嚕～阿咪很開心。', '阿咪蹭蹭您的手。', '阿咪瞇起眼睛，好舒服。', '喵～阿咪說謝謝您。'];
  var catTimer = 0, catLine = 0;

  function catSleepCheck() {
    var sleeping = sky.phase === 'night';
    cat.classList.toggle('is-sleeping', sleeping);
    if (!cat.classList.contains('is-happy')) {
      catNote.textContent = sleeping ? '阿咪睡著了，輕輕摸牠也沒關係。' : '阿咪在窗邊陪您。';
    }
  }
  function petCat() {
    cat.classList.remove('is-happy');
    void cat.getBoundingClientRect();
    cat.classList.add('is-happy');
    catNote.textContent = CAT_LINES[catLine++ % CAT_LINES.length];
    clearTimeout(catTimer);
    catTimer = setTimeout(function () {
      cat.classList.remove('is-happy');
      catSleepCheck();
    }, 2800);
  }
  $('#btn-pet').addEventListener('click', petCat);
  cat.addEventListener('click', petCat);

  /* ---------- 一起深呼吸 ---------- */
  var ball = $('#breath-ball');
  var breathWord = $('#breath-word');
  var breathStatus = $('#breath-status');
  var breatheLabel = $('#breathe-label');
  var breathing = false, breathTimers = [];

  function setBall(scale, secs) {
    if (reduceMotion.matches) return;
    ball.style.transitionDuration = secs + 's';
    ball.style.transform = 'scale(' + scale + ')';
  }
  function sayBreath(word, status) {
    breathWord.textContent = word;
    breathStatus.textContent = status;
  }
  function clearBreath() { breathTimers.forEach(clearTimeout); breathTimers = []; }
  function startBreathing() {
    breathing = true;
    breatheLabel.textContent = '停止';
    var round = 0;
    (function cycle() {
      round += 1;
      sayBreath('吸氣', '第 ' + round + ' 次（共 3 次）：慢慢吸氣…');
      setBall(1.55, 4);
      breathTimers.push(setTimeout(function () {
        sayBreath('吐氣', '第 ' + round + ' 次（共 3 次）：慢慢吐氣…');
        setBall(1, 6);
        breathTimers.push(setTimeout(function () {
          if (round < 3) cycle();
          else {
            breathing = false;
            breatheLabel.textContent = '再做一次';
            sayBreath('很好', '做得很好，肩膀放鬆了。');
            setTask('breathe');
          }
        }, 6000));
      }, 4000));
    })();
  }
  function stopBreathing() {
    clearBreath();
    breathing = false;
    setBall(1, .8);
    breatheLabel.textContent = '開始';
    sayBreath('準備', '準備好了，就按「開始」。');
  }
  $('#btn-breathe').addEventListener('click', function () {
    if (breathing) stopBreathing(); else startBreathing();
  });

  /* ---------- 翻牌找一對（5.1 SVG 圖示） ---------- */
  var ICONS = {
    rice: ['電鍋', '<path d="M5 9.5Q12 4 19 9.5"/><path d="M10.8 5.6h2.4"/><rect x="4" y="9.5" width="16" height="10" rx="2.5"/><path d="M2.5 12H4M20 12h1.5M10 15.5h4"/>'],
    teapot: ['茶壺', '<path d="M6 10h11v4.5a5.5 5.5 0 0 1-5.5 5.5A5.5 5.5 0 0 1 6 14.5z"/><path d="M8.5 10a3 2 0 0 1 6 0"/><circle cx="11.5" cy="6.6" r="1"/><path d="M6 12 3 9.5M17 11.5a2.6 2.6 0 0 1 0 5.2"/>'],
    radio: ['收音機', '<rect x="3" y="9" width="18" height="11" rx="2"/><circle cx="9" cy="14.5" r="3"/><path d="M15 12.5h3M15 15h3M15 17.5h3M7 9l10-5"/>'],
    bike: ['腳踏車', '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h6l-4 7zM10 9l2 7M16 9l2 7M16 9l.5-2.5M15 6.5h3M8.5 8.5h3"/>'],
    lantern: ['燈籠', '<path d="M12 1.5v2M9 3.5h6M9 20.5h6M12 20.5V23"/><path d="M12 3.5c5 0 7 3.6 7 8.5s-2 8.5-7 8.5-7-3.6-7-8.5 2-8.5 7-8.5z"/><path d="M12 3.5v17M8.6 4.6C7.2 6.6 6.8 9.2 6.8 12s.4 5.4 1.8 7.4M15.4 4.6c1.4 2 1.8 4.6 1.8 7.4s-.4 5.4-1.8 7.4"/>']
  };
  var cardsEl = $('#cards');
  var gameMsg = $('#game-msg');
  var deck = [], openCards = [], lock = false, found = 0;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function cardLabel(i, state) {
    var name = ICONS[deck[i]][0];
    if (state === 'open') return '第 ' + (i + 1) + ' 張牌：' + name;
    if (state === 'matched') return '第 ' + (i + 1) + ' 張牌：' + name + '，已經配成一對';
    return '第 ' + (i + 1) + ' 張牌，蓋著';
  }
  function newGame() {
    var keys = shuffle(Object.keys(ICONS)).slice(0, 3);
    deck = shuffle(keys.concat(keys));
    openCards = []; lock = false; found = 0;
    gameMsg.textContent = '';
    cardsEl.innerHTML = deck.map(function (k, i) {
      return '<button class="card" type="button" data-i="' + i + '" aria-label="' + cardLabel(i, 'closed') + '">' +
        '<span class="card-inner">' +
        '<span class="card-cover" aria-hidden="true"></span>' +
        '<span class="card-face" aria-hidden="true"></span>' +
        '</span></button>';
    }).join('');
  }
  /* 牌面翻開時才放上圖案，蓋著的牌不會被讀出答案 */
  function showFace(btn, i) {
    $('.card-face', btn).innerHTML = '<svg class="icon" viewBox="0 0 24 24" focusable="false">' + ICONS[deck[i]][1] + '</svg>' +
      '<span class="card-name">' + ICONS[deck[i]][0] + '</span>';
  }
  cardsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('.card');
    if (!btn || lock || btn.disabled || btn.classList.contains('is-open')) return;
    var i = +btn.getAttribute('data-i');
    showFace(btn, i);
    btn.classList.add('is-open');
    btn.setAttribute('aria-label', cardLabel(i, 'open'));
    openCards.push(btn);
    if (openCards.length < 2) { gameMsg.textContent = '翻到「' + ICONS[deck[i]][0] + '」，再翻一張。'; return; }

    var a = openCards[0], b = openCards[1];
    var ia = +a.getAttribute('data-i'), ib = +b.getAttribute('data-i');
    openCards = [];
    if (deck[ia] === deck[ib]) {
      [a, b].forEach(function (c, n) {
        c.classList.remove('is-open');
        c.classList.add('is-matched');
        c.disabled = true;
        c.setAttribute('aria-label', cardLabel(n === 0 ? ia : ib, 'matched'));
      });
      found += 1;
      gameMsg.textContent = found === 3 ? '全部找到了！要不要再玩一次？' : '找到一對「' + ICONS[deck[ia]][0] + '」！';
    } else {
      lock = true;
      gameMsg.textContent = '不一樣，沒關係，再試試看。';
      setTimeout(function () {
        [a, b].forEach(function (c) {
          c.classList.remove('is-open');
          c.setAttribute('aria-label', cardLabel(+c.getAttribute('data-i'), 'closed'));
          setTimeout(function () {
            if (!c.classList.contains('is-open')) $('.card-face', c).innerHTML = '';
          }, 600);
        });
        lock = false;
      }, 1400);
    }
  });
  $('#btn-again').addEventListener('click', newGame);

  /* ---------- 想念的人：照片只存在這台裝置 ---------- */
  var photoMsg = $('#photo-msg');
  function loadPhotos() {
    [1, 2].forEach(function (n) {
      var url = store.getRaw('hcb-photo-' + n);
      if (url) { var img = $('#photo-' + n); img.src = url; img.alt = '家人的照片'; }
    });
  }
  $$('input[type="file"][data-slot]').forEach(function (input) {
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var n = input.getAttribute('data-slot');
      var reader = new FileReader();
      reader.onload = function () {
        var src = new Image();
        src.onload = function () {
          var size = 360, c = document.createElement('canvas');
          c.width = size; c.height = size;
          var s = Math.min(src.width, src.height);
          c.getContext('2d').drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, size, size);
          var url = c.toDataURL('image/jpeg', .82);
          var img = $('#photo-' + n);
          img.src = url;
          img.alt = '家人的照片';
          photoMsg.textContent = store.setRaw('hcb-photo-' + n, url)
            ? '照片放好了。想他們的時候，就打個電話吧。'
            : '照片放好了，但這台裝置的空間不夠，關掉網頁後就不會留著。';
        };
        src.onerror = function () { photoMsg.textContent = '這個檔案打不開，請換一張照片試試看。'; };
        src.src = reader.result;
      };
      reader.readAsDataURL(file);
      input.value = '';
    });
  });

  /* ---------- 字放大 ---------- */
  var sizeBtn = $('#btn-size');
  function renderSize() {
    var big = document.documentElement.classList.contains('fs-large');
    sizeBtn.setAttribute('aria-pressed', String(big));
    $('.tool-label', sizeBtn).textContent = big ? '字變回來' : '字放大';
  }
  sizeBtn.addEventListener('click', function () {
    var big = document.documentElement.classList.toggle('fs-large');
    store.setRaw('hcb-size', big ? 'large' : 'normal');
    renderSize();
  });

  /* ---------- 唸給我聽 ---------- */
  var readBtn = $('#btn-read');
  var canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  if (!canSpeak) {
    readBtn.hidden = true;
  } else {
    readBtn.addEventListener('click', function () {
      if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
      var c = clockParts();
      var text = '現在是' + c.part + c.h12 + '點' + (c.m ? c.m + '分' : '') + '。' + greetFor(c.h) +
        '今天是' + today.month + '月' + today.day + '日，' + today.week + '，' + (today.lunar ? today.lunar + '。' : '') +
        '今天的一句話：' + today.saying + today.meaning;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-TW';
      u.rate = .85;
      var voices = speechSynthesis.getVoices();
      var v = voices.filter(function (x) { return /zh[-_]TW/i.test(x.lang); })[0] || voices.filter(function (x) { return /^zh/i.test(x.lang); })[0];
      if (v) u.voice = v;
      u.onstart = function () { readBtn.classList.add('is-speaking'); $('.tool-label', readBtn).textContent = '停止朗讀'; };
      u.onend = u.onerror = function () { readBtn.classList.remove('is-speaking'); $('.tool-label', readBtn).textContent = '唸給我聽'; };
      speechSynthesis.speak(u);
    });
  }

  /* ---------- 課堂展示用 ---------- */
  $$('[data-demo]').forEach(function (b) {
    b.addEventListener('click', function () {
      var what = b.getAttribute('data-demo');
      if (what === 'night') { forcedHour = 21; tick(true); }
      if (what === 'day') { forcedHour = 10; tick(true); }
      if (what === 'grow') { waterPlant(true); }
      if (what === 'reset') {
        try {
          Object.keys(localStorage).forEach(function (k) { if (k.indexOf('hcb-') === 0) localStorage.removeItem(k); });
        } catch (e) {}
        location.reload();
      }
    });
  });

  /* ---------- 每分鐘更新一次 ---------- */
  var lastDay = dateKey();
  function tick(force) {
    renderClock();
    setPhase();
    if (force || dateKey() !== lastDay) {
      lastDay = dateKey();
      renderCalendar();
      renderPlant(false);
      renderTasks(false);
    }
  }

  /* ---------- 開始 ---------- */
  renderCalendar();
  renderClock();
  sizeSky();
  setPhase();
  renderPlant(false);
  renderTasks(false);
  newGame();
  loadPhotos();
  renderSize();
  startSky();
  setInterval(tick, 30000);

  /* 打開網頁時，鐵窗花一筆一筆畫出來（5.5）；之後才開放打勾動畫 */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      windowEl.classList.add('is-drawn');
      document.documentElement.classList.remove('is-instant');
    });
  });
})();
