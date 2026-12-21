/* 白雞跳跳 v0.2 — 關卡、模式、蜿蜒地圖與 DOM 介面（與「綠燈放行」同一套版型）。
   依賴 index.html 內的遊戲主程式（共用全域變數 st／plats／score …）與 assets/levelmap.js。 */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const STORE_KEY = 'baijiStore.v03';

  // ---------- 關卡設定：每關有自己的天氣、功能平台組合與目標 ----------
  const LEVELS = [
    { id: 1, name: '草原暖身', weather: 'clear', goal: 8, feat: null, p2: 3, p3: 6,
      hint: '按住蓄力、放開起跳：短按跳近台，長按跳遠台。落在平台中線附近就是「完美」。' },
    { id: 2, name: '彈簧跳台', weather: 'tailwind', goal: 10, feat: { spring: 0.5 }, p2: 4, p3: 7,
      hint: '粉紅彈簧台起跳會飛得更高更遠，下一座是長距離平台，順風幫你一把。' },
    { id: 3, name: '金蛋小徑', weather: 'hot', goal: 10, feat: { egg: 0.85 }, p2: 4, p3: 7,
      hint: '沿著跳躍弧線可吃到空中金蛋；連續 3 次完美落點進入 Fever，得分加倍。' },
    { id: 4, name: '浮雲電梯', weather: 'rain', goal: 12, feat: { moving: 0.5, egg: 0.4 }, p2: 5, p3: 8,
      hint: '白雲平台會上下漂浮，等它到合適的高度再起跳；雨天地面比較滑。' },
    { id: 5, name: '易碎踏板', weather: 'snow', goal: 12, feat: { fragile: 0.5, egg: 0.4 }, p2: 5, p3: 8,
      hint: '沙色裂紋平台落地不久就會碎，白雞會用當下的蓄力自動起跳；落地就要按住。' },
    { id: 6, name: '逆風高原', weather: 'headwind', goal: 14, feat: { spring: 0.25, moving: 0.25, egg: 0.5 }, p2: 5, p3: 9,
      hint: '逆風會縮短飛距，彈簧台能補回來；長跳記得多蓄一點力。' },
    { id: 7, name: '月球漫步', weather: 'moon', goal: 14, feat: { spring: 0.2, moving: 0.25, fragile: 0.25, egg: 0.6 }, p2: 6, p3: 10,
      hint: '月球重力小、沒有空氣阻力，白雞會飄得更久；短按就跳很遠。' },
    { id: 8, name: '火星大挑戰', weather: 'mars', goal: 16, feat: { spring: 0.25, moving: 0.25, fragile: 0.25, egg: 0.5 }, p2: 7, p3: 11,
      hint: '全部機制大集合：彈簧、浮雲、易碎台與金蛋，火星風很大，穩住節奏。' }
  ];
  LEVELS.forEach((L) => { L.seed = 20261000 + L.id * 977; });
  const FEAT_RUN = { spring: 0.14, moving: 0.16, fragile: 0.12, egg: 0.5 };   // 無盡與每日挑戰
  const MAX_STARS = LEVELS.length * 3;

  // ---------- 存檔 ----------
  let store = { best: {}, endless: 0, daily: {} };
  try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (s && typeof s === 'object') store = Object.assign(store, s); } catch (e) {}
  store.best = store.best || {}; store.daily = store.daily || {};
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {} }
  function todayStr() { return taipeiDateLabel(SEED0); }
  function prevDay(s) { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
  function streakShown(dd) { return dd && (dd.last === todayStr() || dd.last === prevDay(todayStr())) ? (dd.streak || 0) : 0; }
  function unlocked(id) { return id === 1 || !!(store.best[id - 1] && store.best[id - 1].stars); }
  function modesOpen() { const b = store.best[LEVELS.length]; return !!(b && b.stars); }
  function totalStars() { return LEVELS.reduce((a, L) => a + ((store.best[L.id] && store.best[L.id].stars) || 0), 0); }
  function currentLevel() {
    for (let i = 0; i < LEVELS.length; i++) { const L = LEVELS[i]; if (unlocked(L.id) && !(store.best[L.id] && store.best[L.id].stars)) return L.id; }
    return 0;
  }
  function points() { return score + bonusPts; }

  const el = {
    menu: $('menu'), sheet: $('sheet'), hud: $('hud'), hudTitle: $('hudTitle'), hudSub: $('hudSub'), wxChip: $('wxChip'), feverChip: $('feverChip'), feverEdge: $('feverEdge'),
    pause: $('pauseBtn'), mute: $('muteBtn'), toast: $('toast'), count: $('count'),
    resTitle: $('resTitle'), resStars: $('resStars'), resBody: $('resBody'), btnRetry: $('btnRetry'), btnNext: $('btnNext'), btnMenu: $('btnMenu'), vib: $('vibBtn')
  };
  const mapEl = { wrap: $('mapWrap'), nodes: $('mapNodes'), stars: $('mapStars'), max: $('mapStarsMax'), mute: $('mapMute'),
    pop: $('lvPop'), popNum: $('popNum'), popKicker: $('popKicker'), popTitle: $('popTitle'), popStars: $('popStars'), popGoal: $('popGoal'), popTip: $('popTip'),
    popStart: $('popStart'), popClose: $('popClose'), toast: $('mapToast') };
  let actPri = null, actSec = null, sheetTimer = null, mapToastT = null, mapBuilt = false, popLevel = null;
  let customToast = null;      // { head, small, t }
  let lastHud = '', lastWx = '', lastCount = '', lastBanner = '';

  // ---------- 開局 ----------
  function weatherOverride(id) { return WEATHER_FORCE && WEATHER_IDS.indexOf(WEATHER_FORCE) >= 0 ? WEATHER_FORCE : id; }
  function beginRun() {
    clearTimeout(sheetTimer);
    document.body.classList.remove('atmenu'); document.body.classList.add('playing');
    el.menu.hidden = true; el.sheet.classList.remove('on'); el.hud.hidden = false; el.pause.hidden = false; el.pause.textContent = '暫停';
    closePop();
    reset();
    uiFeverSync();
    startCountdown();
    lastHud = lastWx = lastCount = lastBanner = '';
  }
  function startLevel(id) {
    const L = LEVELS.find((x) => x.id === id) || LEVELS[0];
    runMode = 'level'; runLevel = L; levelFeat = L.feat; curSeed = L.seed;
    initWeather(L.seed, weatherOverride(L.weather));
    beginRun();
  }
  function startRun(kind, o) {
    o = o || {};
    runMode = kind; runLevel = null; levelFeat = FEAT_RUN;
    curSeed = kind === 'daily' ? SEED0 : (o.seed != null ? o.seed : ((Math.random() * 2147483000) | 0) + 1);
    initWeather(curSeed);            // 每日：同一天同一天氣（台北日期）；無盡：隨機
    beginRun();
  }
  function menu() {
    clearTimeout(sheetTimer);
    st = 'menu'; paused = false; feverOn = false; charging = false;
    document.body.classList.remove('playing'); document.body.classList.add('atmenu');
    el.sheet.classList.remove('on'); el.menu.hidden = false; el.hud.hidden = true; el.pause.hidden = true; el.wxChip.hidden = true;
    el.toast.hidden = true; el.count.hidden = true; customToast = null;
    uiFeverSync();
    renderMap();
    scrollMapTo(currentLevel());
  }

  // ---------- 結算 ----------
  function starHTML(n) { let s = ''; for (let i = 1; i <= 3; i++) s += '<i' + (i <= n ? '' : ' class="off"') + '>★</i>'; return s; }
  function showSheet(o) {
    el.resTitle.textContent = o.title;
    el.resStars.innerHTML = o.stars || ''; el.resStars.hidden = !o.stars;
    el.resBody.textContent = o.body || '';
    el.btnRetry.textContent = o.pri[0]; actPri = o.pri[1];
    if (o.sec) { el.btnNext.hidden = false; el.btnNext.textContent = o.sec[0]; actSec = o.sec[1]; } else { el.btnNext.hidden = true; actSec = null; }
    el.vib.hidden = !o.vib;
    el.sheet.classList.add('on');
  }
  function levelStars(L) { return 1 + (perfectN >= L.p2 ? 1 : 0) + (perfectN >= L.p3 ? 1 : 0); }
  function endRun(win) {
    el.pause.hidden = true;
    el.count.hidden = true;
    const delay = win ? 650 : 750;   // 先讓玩家看到最後一刻，再跳出結算
    clearTimeout(sheetTimer);
    const stat = '跳過 ' + score + (runLevel ? '/' + runLevel.goal : '') + ' 座　完美 ' + perfectN + '　金蛋 ' + eggsGot + '\n最高連擊 ×' + bestCombo;
    if (runMode === 'level') {
      const L = runLevel, id = L.id;
      if (win) {
        const s = levelStars(L), prev = store.best[id], wasOpen = unlocked(id + 1);
        if (!prev || s > (prev.stars || 0)) store.best[id] = { stars: s, perfect: perfectN, eggs: eggsGot };
        save();
        const last = id === LEVELS.length;
        let body = stat + '\n' + (s >= 3 ? '三星達成！' : '完美落點 ' + (s === 1 ? L.p2 : L.p3) + ' 次可拿 ' + (s + 1) + ' 星');
        if (!last && !wasOpen) body += '\n已解鎖第 ' + (id + 1) + ' 關';
        if (last && !modesOpen()) body += '';
        sheetTimer = setTimeout(() => showSheet({
          title: '第 ' + id + ' 關　過關！', stars: starHTML(s), body: body,
          pri: last ? ['挑戰無盡模式', () => startRun('endless')] : ['下一關', () => startLevel(id + 1)],
          sec: ['馬上重來', () => startLevel(id)]
        }), delay);
      } else {
        sheetTimer = setTimeout(() => showSheet({
          title: '差一點！', body: '跳過 ' + score + '/' + L.goal + ' 座，再試一次吧。\n小提醒：' + L.hint,
          pri: ['馬上重來', () => startLevel(id)]
        }), delay);
      }
      return;
    }
    const daily = runMode === 'daily';
    const pts = points();
    let best = 0, body;
    if (daily) {
      const d = store.daily, today = todayStr();
      const prevBest = d.bestDate === today ? (d.best || 0) : 0;
      best = Math.max(prevBest, pts);
      let streak = d.streak || 0;
      if (d.last !== today) streak = d.last === prevDay(today) ? streak + 1 : 1;
      store.daily = { bestDate: today, best: best, last: today, streak: streak, maxStreak: Math.max(d.maxStreak || 0, streak) };
      save();
      body = '得分 ' + pts + (pts > prevBest && prevBest ? '　新紀錄！' : '　今日最佳 ' + best) + '\n' + stat.split('\n')[0] + '\n' + today.replace(/-/g, '/') + '　連續 ' + streak + ' 天';
    } else {
      const prevBest = store.endless || 0;
      best = Math.max(prevBest, pts);
      store.endless = best; save();
      body = '得分 ' + pts + (pts > prevBest && prevBest ? '　新紀錄！' : '　最佳 ' + best) + '\n' + stat.split('\n')[0] + '\n最高連擊 ×' + bestCombo;
    }
    sheetTimer = setTimeout(() => showSheet({
      title: (daily ? '每日挑戰' : '無盡模式') + '結束', body: body,
      pri: ['馬上重來', () => startRun(runMode)],
      sec: [daily ? '無盡模式' : '每日挑戰', () => startRun(daily ? 'endless' : 'daily')]
    }), delay);
  }
  window.endRun = endRun;

  // ---------- 暫停 ----------
  function pause() {
    if (paused || (st !== 'play' && st !== 'countdown')) return;
    paused = true; charging = false; charge = 0; bufferedJump = false;
    el.pause.textContent = '繼續';
    const tail = runMode === 'level' ? '第 ' + runLevel.id + ' 關　' + runLevel.name + '\n跳過 ' + score + '/' + runLevel.goal + ' 座' : (runMode === 'daily' ? '每日挑戰' : '無盡模式') + '\n得分 ' + points();
    showSheet({ title: '暫停中', body: tail, pri: ['繼續', resume], sec: ['馬上重來', restartRun], vib: true });
  }
  function resume() {
    if (!paused) return;
    paused = false; ignoreHoldUntilRelease = isHeld();
    el.sheet.classList.remove('on'); el.pause.textContent = '暫停';
  }
  function restartRun() {
    if (runMode === 'level') startLevel(runLevel.id); else startRun(runMode);
  }
  el.pause.addEventListener('click', () => { if (paused) resume(); else pause(); });
  el.btnRetry.addEventListener('click', () => { unlockAudio(); if (actPri) actPri(); });
  el.btnNext.addEventListener('click', () => { unlockAudio(); if (actSec) actSec(); });
  el.btnMenu.addEventListener('click', () => { menu(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (st === 'play' || st === 'countdown')) pause(); });

  // ---------- 蜿蜒關卡地圖 ----------
  function pct(v, total) { return (v / total * 100).toFixed(3) + '%'; }
  function buildMapBG() {
    if (mapBuilt || !window.LevelMap) return;
    mapEl.wrap.insertAdjacentHTML('afterbegin', window.LevelMap.buildSVG());
    mapBuilt = true;
  }
  const LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="#8d8577"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#8d8577" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="15.3" r="1.6" fill="#fff8ea"/></svg>';
  function flagSVG() {
    return '<svg class="flag" viewBox="0 0 44 40" aria-hidden="true"><rect x="4" y="2" width="4" height="38" rx="2" fill="#a97b55"/><path d="M8 4 Q18 0 26 5 T42 5 V22 Q34 26 26 21 T8 21Z" fill="#f4a3a0" stroke="#fffdf6" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="12.5" r="3.2" fill="#fff3c4"/></svg>';
  }
  function featTag(L) {
    const f = L.feat || {};
    return f.spring ? '彈簧' : f.moving ? '浮雲' : f.fragile ? '易碎' : f.egg ? '金蛋' : '';
  }
  function mapToast(msg) {
    mapEl.toast.textContent = msg; mapEl.toast.hidden = false; mapEl.toast.style.opacity = '1';
    clearTimeout(mapToastT); mapToastT = setTimeout(() => { mapEl.toast.hidden = true; }, 1500);
  }
  function shake(elm) { elm.classList.remove('shake'); void elm.offsetWidth; elm.classList.add('shake'); }
  function renderMap() {
    if (!window.LevelMap) return;
    buildMapBG();
    const M = window.LevelMap, cur = currentLevel(), open = modesOpen(), n = LEVELS.length;
    mapEl.nodes.innerHTML = '';
    mapEl.stars.textContent = String(totalStars());
    mapEl.max.textContent = '/' + MAX_STARS;
    mapEl.mute.textContent = mutedOn ? '聲音 關' : '聲音 開';
    LEVELS.forEach((L, i) => {
      const p = M.NODES[i], best = store.best[L.id], stars = best && best.stars ? best.stars : 0;
      const state = !unlocked(L.id) ? 'locked' : stars ? 'done' : 'fresh';
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'mnode ' + state + (L.id === cur ? ' cur' : '');
      b.style.left = pct(p[0], M.W); b.style.top = pct(p[1], M.H);
      b.dataset.level = String(L.id); b.dataset.state = state;
      b.setAttribute('aria-label', '第 ' + L.id + ' 關 ' + L.name + (state === 'locked' ? '（未解鎖）' : ''));
      let inner = '<span class="base"></span><span class="face"><span class="num">' + L.id + '</span></span>';
      if (state === 'locked') inner += '<span class="lock">' + LOCK_SVG + '</span>';
      if (stars) inner += '<span class="mst">' + starHTML(stars) + '</span>';
      const tag = featTag(L);
      if (tag && state !== 'locked' && !stars) inner += '<span class="tag">' + tag + '</span>';
      if (L.id === cur) inner = '<span class="pulse"></span>' + flagSVG() + '<span class="bob">' + inner + '</span>';
      b.innerHTML = inner;
      b.addEventListener('click', () => {
        unlockAudio();
        if (state === 'locked') { shake(b); tone(220, 0.12, 'sine', 0.04); mapToast('先通過第 ' + (L.id - 1) + ' 關才能解鎖'); return; }
        tone(660, 0.08, 'triangle', 0.04);
        openPop(L);
      });
      mapEl.nodes.appendChild(b);
    });
    const today = todayStr(), dd = store.daily;
    const dBest = dd.bestDate === today ? (dd.best || 0) : 0;
    [['endless', '∞', '無盡模式', open ? '最佳 ' + (store.endless || 0) + ' 分' : '🔒 破完 ' + n + ' 關解鎖'],
     ['daily', '☀', '每日挑戰', open ? '今日最佳 ' + dBest + ' 分<br>連續 ' + streakShown(dd) + ' 天' : '🔒 破完 ' + n + ' 關解鎖']].forEach((c) => {
      const p = M.LM[c[0]];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lm ' + (open ? 'open' : 'locked'); b.dataset.mode = c[0];
      b.style.left = pct(p[0], M.W); b.style.top = pct(p[1], M.H);
      b.innerHTML = '<span class="glow"></span><span class="post"></span><span class="rib">' + (open ? '終點站' : '終點') + '</span><span class="board"><span class="ico">' + c[1] + '</span><span class="nm">' + c[2] + '</span><span class="sb">' + c[3] + '</span></span>';
      b.setAttribute('aria-label', c[2] + (open ? '' : '（未解鎖）'));
      b.addEventListener('click', () => {
        unlockAudio();
        if (!modesOpen()) { shake(b); tone(220, 0.12, 'sine', 0.04); mapToast('破完 ' + n + ' 關就解鎖' + c[2]); return; }
        closePop(); startRun(c[0]);
      });
      mapEl.nodes.appendChild(b);
    });
  }
  function goalText(L) { return '目標：跳過 ' + L.goal + ' 座平台　★★ 完美落點 ' + L.p2 + '　★★★ ' + L.p3; }
  function openPop(L) {
    popLevel = L.id;
    const best = store.best[L.id], stars = best && best.stars ? best.stars : 0;
    mapEl.popNum.textContent = String(L.id);
    mapEl.popKicker.textContent = '第 ' + L.id + ' 關' + (stars ? '　已過關' : '') + '　' + weatherTitle(L.weather);
    mapEl.popTitle.textContent = L.name;
    mapEl.popStars.innerHTML = starHTML(stars);
    mapEl.popGoal.textContent = goalText(L);
    mapEl.popTip.textContent = L.hint;
    mapEl.popStart.textContent = stars ? '再挑戰一次' : '開始挑戰';
    mapEl.pop.classList.add('on');
  }
  function weatherTitle(id) { const w = buildWeather(id, 1); return w.emoji + ' ' + w.title; }
  function closePop() { mapEl.pop.classList.remove('on'); popLevel = null; }
  mapEl.popStart.addEventListener('click', () => { unlockAudio(); const id = popLevel; closePop(); if (id) startLevel(id); });
  mapEl.popClose.addEventListener('click', closePop);
  mapEl.pop.addEventListener('pointerdown', (e) => { if (e.target === mapEl.pop) closePop(); });
  mapEl.mute.addEventListener('click', () => { el.mute.click(); mapEl.mute.textContent = mutedOn ? '聲音 關' : '聲音 開'; });
  function scrollMapTo(id) {
    if (!window.LevelMap) return;
    const M = window.LevelMap;
    const scale = mapEl.wrap.clientWidth / M.W || 1;
    const y = id ? M.NODES[id - 1][1] : 300;
    const target = y * scale - el.menu.clientHeight * (id ? 0.66 : 0.45);
    el.menu.scrollTop = Math.max(0, Math.min(target, el.menu.scrollHeight - el.menu.clientHeight));
  }

  // ---------- 每幀 DOM：HUD、倒數、橫幅 ----------
  function uiToast(head, small, secs) { customToast = { head: head, small: small || '', t: secs || 1.4 }; }
  window.uiToast = uiToast;
  function uiFeverSync() {
    el.feverChip.hidden = !feverOn;
    if (feverOn) el.feverChip.textContent = 'FEVER ×' + combo;
    el.feverEdge.classList.toggle('on', !!feverOn);
  }
  window.uiFeverSync = uiFeverSync;
  function setToast(head, small) {
    const key = head + '|' + small;
    if (key === lastBanner) return;
    lastBanner = key;
    el.toast.innerHTML = '';
    el.toast.appendChild(document.createTextNode(head));
    if (small) { const s = document.createElement('small'); s.textContent = small; el.toast.appendChild(s); }
  }
  function uiFrame(dt) {
    if (st === 'menu') return;
    const playing = st === 'play' || st === 'countdown';
    if (playing || st === 'over') {
      const title = runMode === 'level' ? '第 ' + runLevel.id + ' 關　' + runLevel.name : runMode === 'daily' ? '每日挑戰' : '無盡模式';
      const sub = runMode === 'level'
        ? '跳過 ' + score + '/' + runLevel.goal + '　完美 ' + perfectN + '　金蛋 ' + eggsGot
        : '得分 ' + points() + '　跳過 ' + score + '　金蛋 ' + eggsGot;
      const k = title + '|' + sub;
      if (k !== lastHud) { lastHud = k; el.hudTitle.textContent = title; el.hudSub.textContent = sub; }
      const wx = weather ? weatherHeadline(weather, envAt(chick.x)) : '';
      if (wx !== lastWx) { lastWx = wx; el.wxChip.textContent = wx; }
      el.wxChip.hidden = !wx || PROMO;
    }
    // 倒數數字
    let cnt = '';
    if (st === 'countdown') cnt = String(countN);
    else if (st === 'play' && wxBannerT > 1.46) cnt = '開跑';
    if (cnt !== lastCount) {
      lastCount = cnt;
      el.count.hidden = !cnt;
      if (cnt) { el.count.textContent = cnt; el.count.classList.remove('tick'); void el.count.offsetWidth; el.count.classList.add('tick'); }
    }
    // 橫幅：開局顯示關卡名與天氣，之後被提示（FEVER 等）暫時蓋過
    if (customToast) {
      customToast.t -= dt;
      if (customToast.t <= 0) customToast = null;
    }
    if (customToast) { setToast(customToast.head, customToast.small); el.toast.hidden = false; }
    else if (st === 'countdown' || (st === 'play' && wxBannerT > 0)) {
      const head = runMode === 'level' ? runLevel.name : runMode === 'daily' ? '每日挑戰' : '無盡模式';
      setToast(head, weather ? weatherHeadline(weather, envAt(chick.x)) : '');
      el.toast.hidden = false;
    } else { el.toast.hidden = true; lastBanner = ''; }
  }
  window.uiFrame = uiFrame;

  // ---------- 測試／除錯介面 ----------
  const T = window.__BAIJI__;
  T.start = function () { if (st === 'ready') startCountdown(); else if (st === 'menu') startLevel(1); return st; };
  Object.assign(T, {
    LEVELS: LEVELS, startLevel: startLevel, startEndless: (o) => startRun('endless', o), startDaily: () => startRun('daily'), menu: menu,
    pause: pause, resume: resume, store: () => JSON.parse(JSON.stringify(store)),
    setStore: (s) => { store = Object.assign({ best: {}, endless: 0, daily: {} }, s); save(); renderMap(); },
    ext() {
      return { st, runMode, level: runLevel && runLevel.id, score, points: points(), combo, perfectN, eggsGot, bonusPts, bestCombo, feverOn, paused, seed: curSeed, weather: weather && weather.id };
    },
    platsFull() { return plats.map((p) => ({ id: p.id, x: p.x, y: p.y, by: p.by, w: p.w, kind: p.kind, type: p.type || 'normal', gone: !!p.gone, crumbleT: p.crumbleT || 0, eggs: p.eggs ? p.eggs.map((e) => ({ x: e.x, y: e.y, got: e.got })) : null })); },
    chick() { return chick; },
    setChick(o) { Object.assign(chick, o); },
    win() { winRun(); }, die: die,
    advance(sec) { const n = Math.round(sec / CFG.TICK); for (let i = 0; i < n; i++) { if (st === 'menu') break; step(CFG.TICK); } return st; },
    // 測試用：算出「落在下一座正中央」的蓄力與起跳點（含彈簧加成）
    plan(takeX) {
      if (!grounded || st !== 'play') return null;
      const cur = plats.find((p) => p.id === onPlatId); if (!cur) return null;
      const next = plats.find((p) => p.id === cur.id + 1); if (!next || next.gone) return null;
      const x0 = takeX != null ? takeX : cur.x + cur.w - 8;
      const y0 = (cur.by != null ? cur.by : cur.y) - CFG.CHICKEN_R, ny = next.by != null ? next.by : next.y, target = next.x + next.w * 0.5;
      boostNow = cur.type === 'spring' ? CFG.SPRING_BOOST : 1;
      let lo = 0, hi = 1, r = null;
      try {
        for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; r = simJumpTo(m, x0, y0, CFG.RUN_SPEED, ny); if (!r.landed || r.x < target) lo = m; else hi = m; }
        r = simJumpTo(hi, x0, y0, CFG.RUN_SPEED, ny);
      } finally { boostNow = 1; }
      return { charge: hi, x0: x0, landed: r.landed, landX: r.x, target: target, curType: cur.type || 'normal', nextType: next.type || 'normal' };
    },
    fakeScore(n) { score = n; }
  });

  // ---------- 啟動 ----------
  reset();
  syncSceneChrome();
  initAds();
  const qs = URL_PARAMS;
  if (PROMO) { st = 'ready'; }
  else if (qs.get('level')) startLevel(+qs.get('level') || 1);
  else if (qs.get('endless') === '1') startRun('endless');
  else if (qs.get('daily') === '1') startRun('daily');
  else menu();
  requestAnimationFrame(loop);
})();
