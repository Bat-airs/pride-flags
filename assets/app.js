/*!
 * 骄傲旗帜工坊 · 交互逻辑
 */
(function () {
  'use strict';

  var PF = globalThis.PF;
  var FLAGS = globalThis.FLAG_DATA || [];
  var GROUPS = globalThis.PRESET_GROUPS || [];
  var CUSTOM_ID = 'custom';
  var STORE_KEY = 'pride-flag-studio.v1';
  var MIN_SIDE = 16, MAX_SIDE = 12000;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  var els = {
    flagGrid: $('#flagGrid'),
    flagCount: $('#flagCount'),
    preset: $('#presetSelect'),
    presetNote: $('#presetNote'),
    inW: $('#inW'),
    inH: $('#inH'),
    btnSwap: $('#btnSwap'),
    btnLock: $('#btnLock'),
    ratioChips: $('#ratioChips'),
    orientSeg: $('#orientSeg'),
    orientBadge: $('#orientBadge'),
    orientBadgeInline: $('#orientBadgeInline'),
    waveRange: $('#waveRange'),
    waveVal: $('#waveVal'),
    flagTitle: $('#flagTitle'),
    flagNote: $('#flagNote'),
    btnClone: $('#btnClone'),
    stage: $('#stage'),
    canvas: $('#preview'),
    dimText: $('#dimText'),
    ratioText: $('#ratioText'),
    zoomText: $('#zoomText'),
    fmtSeg: $('#fmtSeg'),
    btnDownload: $('#btnDownload'),
    btnCopyCss: $('#btnCopyCss'),
    btnCopyHex: $('#btnCopyHex'),
    btnOpenTab: $('#btnOpenTab'),
    btnRandom: $('#btnRandom'),
    btnShare: $('#btnShare'),
    themeSeg: $('#themeSeg'),
    customSec: $('#customSec'),
    stripeList: $('#stripeList'),
    stripeCount: $('#stripeCount'),
    btnAddStripe: $('#btnAddStripe'),
    btnEven: $('#btnEven'),
    btnReverse: $('#btnReverse'),
    toast: $('#toast')
  };

  /* ---------------- 状态 ---------------- */

  var state = {
    flagId: 'progress',
    custom: null,
    orientation: 'auto',
    w: 1500,
    h: 500,
    wave: 0,
    lock: false,
    fmt: 'png',
    preset: '0-0'
  };

  var presetIndex = {};
  var thumbs = [];
  var phase = 0;
  var rafId = 0;
  var lastT = 0;
  var saveTimer = 0;
  var hashTimer = 0;
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 工具 ---------------- */

  function clampNum(v, lo, hi) {
    v = Math.round(Number(v));
    if (!isFinite(v)) return null;
    return Math.max(lo, Math.min(hi, v));
  }

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }

  function ratioLabel(w, h) {
    var g = gcd(w, h), a = w / g, b = h / g;
    if (a > 64 || b > 64) return (w / h).toFixed(2) + ' : 1';
    return a + ' : ' + b;
  }

  function normalizeHex(v) {
    if (!v) return null;
    var s = String(v).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(s)) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-f]{6}$/i.test(s)) return null;
    return '#' + s.toLowerCase();
  }

  function cloneBands(bands) {
    return (bands || []).map(function (b) { return [String(b[0]), Number(b[1]) || 1]; });
  }

  function encodeBands(bands) {
    return bands.map(function (b) { return b[0].replace('#', '') + ':' + b[1]; }).join(',');
  }

  function decodeBands(s) {
    if (!s) return null;
    var out = [];
    s.split(',').slice(0, 16).forEach(function (part) {
      var kv = part.split(':');
      var c = normalizeHex(kv[0]);
      if (!c) return;
      var w = clampNum(kv[1], 1, 10) || 1;
      out.push([c, w]);
    });
    return out.length ? out : null;
  }

  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { els.toast.classList.remove('on'); }, 2400);
  }

  /* ---------------- 旗帜 ---------------- */

  function flagById(id) {
    for (var i = 0; i < FLAGS.length; i++) if (FLAGS[i].id === id) return FLAGS[i];
    return null;
  }

  function currentFlag() {
    if (state.flagId === CUSTOM_ID) {
      var bands = state.custom || cloneBands(FLAGS[0].bands);
      return {
        id: CUSTOM_ID, short: '自定义', name: '自定义旗帜', en: 'Custom',
        note: '自己排的 ' + bands.length + ' 条条纹，颜色与宽度都可以改。',
        bands: bands
      };
    }
    return flagById(state.flagId) || FLAGS[0];
  }

  function ensureCustom(seed) {
    if (!state.custom || !state.custom.length) {
      var src = seed || (state.flagId !== CUSTOM_ID ? currentFlag().bands : FLAGS[0].bands);
      state.custom = cloneBands(src);
    }
    return state.custom;
  }

  function effOrientation() {
    if (state.orientation === 'horizontal' || state.orientation === 'vertical') return state.orientation;
    return state.h > state.w * 1.02 ? 'vertical' : 'horizontal';
  }

  /* ---------------- 初始化界面 ---------------- */

  function buildFlagGrid() {
    var frag = document.createDocumentFragment();
    var list = FLAGS.concat([{ id: CUSTOM_ID, short: '自定义', name: '自定义旗帜', en: 'Custom' }]);
    list.forEach(function (f) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'flag-card';
      btn.dataset.id = f.id;
      btn.setAttribute('role', 'option');
      btn.title = f.name + (f.en ? ' · ' + f.en : '');

      var thumb = document.createElement('span');
      thumb.className = 'thumb';
      var cv = document.createElement('canvas');
      cv.width = 150;
      cv.height = 90;
      thumb.appendChild(cv);

      var nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = f.short || f.name;

      btn.appendChild(thumb);
      btn.appendChild(nm);
      btn.addEventListener('click', function () { selectFlag(f.id); });
      frag.appendChild(btn);
      thumbs.push({ id: f.id, canvas: cv });
    });
    els.flagGrid.appendChild(frag);
    els.flagCount.textContent = list.length + ' 面';
  }

  function paintThumb(item) {
    var flag;
    if (item.id === CUSTOM_ID) {
      if (!state.custom) return;
      flag = { bands: state.custom };
    } else {
      flag = flagById(item.id);
    }
    if (!flag) return;
    PF.renderFlag(item.canvas, {
      flag: flag, w: item.canvas.width, h: item.canvas.height,
      orientation: 'horizontal', wave: 0
    });
  }

  function paintAllThumbs() {
    thumbs.forEach(function (t) { if (t.id !== CUSTOM_ID || state.custom) paintThumb(t); });
  }

  function paintCustomThumb() {
    var item = thumbs.filter(function (t) { return t.id === CUSTOM_ID; })[0];
    if (item) paintThumb(item);
  }

  function buildPresetSelect() {
    var sel = els.preset;
    sel.innerHTML = '';
    var own = document.createElement('option');
    own.value = '';
    own.textContent = '自定义尺寸';
    sel.appendChild(own);

    GROUPS.forEach(function (g, gi) {
      var og = document.createElement('optgroup');
      og.label = g.label;
      g.items.forEach(function (it, ii) {
        var key = gi + '-' + ii;
        presetIndex[key] = { name: it.name, w: it.w, h: it.h, note: it.note || '', group: g.label };
        var o = document.createElement('option');
        o.value = key;
        o.textContent = it.name + ' · ' + it.w + '×' + it.h;
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
  }

  /* ---------------- 渲染预览 ---------------- */

  function drawPreview() {
    var stage = els.stage;
    if (!stage) return;
    var cs = getComputedStyle(stage);
    var padX = parseFloat(cs.paddingLeft || 0) + parseFloat(cs.paddingRight || 0);
    var padY = parseFloat(cs.paddingTop || 0) + parseFloat(cs.paddingBottom || 0);
    var availW = stage.clientWidth - padX;
    if (!(availW > 40)) return;

    var ar = state.w / state.h;
    var maxH = Math.max(200, Math.min(window.innerHeight * 0.58, 620));
    var cw = availW, chh = cw / ar;
    if (chh > maxH) { chh = maxH; cw = chh * ar; }
    cw = Math.max(24, Math.floor(cw));
    chh = Math.max(24, Math.floor(chh));

    /* 让留白跟着旗帜比例走：宽旗不再被塞进一个过高的框里 */
    var stageH = Math.max(150, Math.round(chh + padY));
    if (Math.abs(stageH - stage.clientHeight) > 1) stage.style.height = stageH + 'px';

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cvs = els.canvas;
    cvs.style.width = cw + 'px';
    cvs.style.height = chh + 'px';

    PF.renderFlag(cvs, {
      flag: currentFlag(),
      w: Math.round(cw * dpr),
      h: Math.round(chh * dpr),
      orientation: effOrientation(),
      wave: state.wave,
      phase: phase
    });

    if (els.zoomText) {
      var pct = Math.round(cw / state.w * 100);
      els.zoomText.textContent = '预览 ' + pct + '%';
    }
  }

  function scheduleDraw() {
    if (scheduleDraw._id) return;
    scheduleDraw._id = requestAnimationFrame(function () {
      scheduleDraw._id = 0;
      drawPreview();
    });
  }

  function ensureLoop() {
    if (!state.wave) return;
    if (rafId) return;
    if (reducedMotion) { drawPreview(); return; }
    lastT = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function tick(t) {
    rafId = 0;
    if (!state.wave) { drawPreview(); return; }
    var dt = Math.max(0, Math.min(80, t - lastT));
    lastT = t;
    phase += dt * 0.0011 * (0.5 + state.wave);
    drawPreview();
    rafId = requestAnimationFrame(tick);
  }

  /* ---------------- 状态同步到界面 ---------------- */

  function syncUI() {
    var flag = currentFlag();

    els.flagTitle.textContent = flag.name;
    els.flagNote.textContent = flag.note || '';
    document.title = flag.name + ' · 骄傲旗帜工坊';

    Array.prototype.forEach.call(els.flagGrid.children, function (card) {
      var on = card.dataset.id === state.flagId;
      card.classList.toggle('on', on);
      card.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    Array.prototype.forEach.call(els.orientSeg.children, function (b) {
      var on = b.dataset.o === state.orientation;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    var effective = effOrientation();
    els.orientBadge.textContent = (effective === 'vertical' ? '纵向' : '横向') +
      (state.orientation === 'auto' ? ' · 自动' : '');
    els.orientBadgeInline.textContent = state.orientation === 'auto' ? '自动' : '';

    if (document.activeElement !== els.inW) els.inW.value = state.w;
    if (document.activeElement !== els.inH) els.inH.value = state.h;
    els.preset.value = state.preset || '';

    if (state.preset && presetIndex[state.preset]) {
      var p = presetIndex[state.preset];
      els.presetNote.textContent = p.note || (p.group + ' · ' + p.name);
    } else {
      els.presetNote.textContent = '自定义尺寸，可直接改数字或用下面的比例。';
    }

    els.waveRange.value = Math.round(state.wave * 100);
    els.waveVal.textContent = state.wave ? Math.round(state.wave * 100) + '%' : '关';

    els.btnLock.classList.toggle('on', !!state.lock);
    els.btnLock.setAttribute('aria-pressed', state.lock ? 'true' : 'false');

    els.dimText.textContent = state.w + ' × ' + state.h;
    els.ratioText.textContent = ratioLabel(state.w, state.h);

    Array.prototype.forEach.call(els.fmtSeg.children, function (b) {
      var on = b.dataset.f === state.fmt;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    var isCustom = state.flagId === CUSTOM_ID;
    els.customSec.hidden = !isCustom;
    els.btnClone.hidden = isCustom;
    if (isCustom) {
      ensureCustom();
      renderStripes();
    }
  }

  /* ---------------- 自定义条纹编辑器 ---------------- */

  function renderStripes() {
    var bands = state.custom || [];
    var list = els.stripeList;
    list.innerHTML = '';
    bands.forEach(function (b, i) {
      var row = document.createElement('div');
      row.className = 'stripe-row';
      row.dataset.i = i;
      row.innerHTML =
        '<input type="color" class="sw" value="' + b[0] + '" aria-label="第 ' + (i + 1) + ' 条颜色">' +
        '<input type="text" class="hex" value="' + b[0].toUpperCase() + '" spellcheck="false" maxlength="7" aria-label="第 ' + (i + 1) + ' 条色值">' +
        '<input type="number" class="wgt" value="' + b[1] + '" min="1" max="10" step="1" aria-label="第 ' + (i + 1) + ' 条宽度权重">' +
        '<button type="button" data-act="up" title="上移"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button type="button" data-act="down" title="下移"' + (i === bands.length - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button type="button" data-act="del" title="删除">✕</button>';
      list.appendChild(row);
    });
    els.stripeCount.textContent = bands.length + ' 条';
  }

  function onCustomChanged() {
    paintCustomThumb();
    syncUI();
    scheduleDraw();
    saveSoon();
  }

  /* ---------------- 尺寸 ---------------- */

  function setSize(w, h, presetKey) {
    var cw = clampNum(w, MIN_SIDE, MAX_SIDE);
    var chh = clampNum(h, MIN_SIDE, MAX_SIDE);
    if (cw == null || chh == null) return;
    state.w = cw;
    state.h = chh;
    state.preset = presetKey || '';
    syncUI();
    scheduleDraw();
    saveSoon();
    hashSoon();
  }

  function applyPreset(key) {
    var p = presetIndex[key];
    if (!p) return;
    state.preset = key;
    state.w = p.w;
    state.h = p.h;
    syncUI();
    scheduleDraw();
    saveSoon();
    hashSoon();
  }

  /* ---------------- 选择 ---------------- */

  function selectFlag(id) {
    if (id === CUSTOM_ID) ensureCustom();
    if (id !== CUSTOM_ID && !flagById(id)) return;
    state.flagId = id;
    phase = 0;
    if (id === CUSTOM_ID) paintCustomThumb();
    syncUI();
    scheduleDraw();
    saveSoon();
    hashSoon();
    ensureLoop();
  }

  /* ---------------- 导出 ---------------- */

  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
      URL.revokeObjectURL(url);
    }, 8000);
  }

  function exportImage() {
    var flag = currentFlag();
    var orient = effOrientation();
    var base = 'pride-' + flag.id + '-' + state.w + 'x' + state.h;

    if (state.fmt === 'svg') {
      var svg = PF.toSVG(flag, state.w, state.h, orient);
      saveBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), base + '.svg');
      toast(state.wave ? 'SVG 已导出（矢量，不含波纹）' : 'SVG 已导出');
      return;
    }

    if (state.w * state.h > 90000000) {
      toast('尺寸太大，浏览器可能画不出来，建议 ≤ 9000 万像素');
    }
    var cvs = document.createElement('canvas');
    cvs.width = state.w;
    cvs.height = state.h;
    PF.renderFlag(cvs, {
      flag: flag, w: state.w, h: state.h, orientation: orient,
      wave: state.wave, phase: 0
    });
    var type = state.fmt === 'png' ? 'image/png' : state.fmt === 'jpeg' ? 'image/jpeg' : 'image/webp';
    var ext = state.fmt === 'jpeg' ? 'jpg' : state.fmt;
    cvs.toBlob(function (blob) {
      if (!blob) { toast('这个格式导出失败，换 PNG 试试'); return; }
      saveBlob(blob, base + '.' + ext);
      toast('已导出 ' + state.w + '×' + state.h + ' ' + state.fmt.toUpperCase());
    }, type, 0.95);
  }

  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      toast(ok ? okMsg : '复制失败，请手动选择');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback);
    } else {
      fallback();
    }
  }

  function cssGradient() {
    var bands = currentFlag().bands;
    var total = bands.reduce(function (s, b) { return s + (Number(b[1]) || 1); }, 0);
    var acc = 0;
    var stops = bands.map(function (b) {
      var from = acc / total * 100;
      acc += Number(b[1]) || 1;
      var to = acc / total * 100;
      return b[0] + ' ' + (+from.toFixed(2)) + '% ' + (+to.toFixed(2)) + '%';
    });
    var deg = effOrientation() === 'vertical' ? '90deg' : '180deg';
    return 'background-image: linear-gradient(' + deg + ', ' + stops.join(', ') + ');';
  }

  function openFullSize() {
    var cvs = document.createElement('canvas');
    cvs.width = state.w;
    cvs.height = state.h;
    PF.renderFlag(cvs, {
      flag: currentFlag(), w: state.w, h: state.h,
      orientation: effOrientation(), wave: state.wave, phase: 0
    });
    cvs.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var win = window.open(url, '_blank');
      if (!win) { toast('浏览器拦下了新标签页'); URL.revokeObjectURL(url); return; }
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }, 'image/png');
  }

  /* ---------------- 主题 ---------------- */

  function currentTheme() {
    var t = document.documentElement.dataset.theme;
    return (t === 'light' || t === 'trans') ? t : 'dark';
  }

  function themeFromQuery() {
    var m = /[?&]theme=(dark|light|trans)(?![a-z])/.exec(location.search);
    return m ? m[1] : null;
  }

  function applyTheme(t, save) {
    if (t !== 'light' && t !== 'trans') t = 'dark';
    if (t === 'dark') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
    if (els.themeSeg) {
      Array.prototype.forEach.call(els.themeSeg.children, function (b) {
        var on = b.dataset.t === t;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    if (save) {
      try { localStorage.setItem('pf-theme', t); } catch (e) { /* 忽略 */ }
    }
  }

  /* ---------------- 持久化 ---------------- */

  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 忽略 */ }
    }, 350);
  }

  function hashSoon() {
    clearTimeout(hashTimer);
    hashTimer = setTimeout(function () {
      var p = new URLSearchParams();
      p.set('flag', state.flagId);
      p.set('o', state.orientation);
      p.set('w', state.w);
      p.set('h', state.h);
      p.set('fmt', state.fmt);
      if (state.wave) p.set('wave', (Math.round(state.wave * 100) / 100).toFixed(2));
      if (state.flagId === CUSTOM_ID && state.custom) p.set('c', encodeBands(state.custom));
      try { history.replaceState(null, '', '#' + p.toString()); } catch (e) { /* file:// 下可能受限 */ }
    }, 400);
  }

  function readHash() {
    var raw = (location.hash || '').replace(/^#/, '');
    if (!raw) return null;
    var p = new URLSearchParams(raw);
    if (!p.get('flag') && !p.get('w') && !p.get('h')) return null;
    var out = {};
    var fid = p.get('flag');
    if (fid === CUSTOM_ID) out.flagId = CUSTOM_ID;
    else if (fid && flagById(fid)) out.flagId = fid;
    var o = p.get('o');
    if (o === 'auto' || o === 'horizontal' || o === 'vertical') out.orientation = o;
    var w = clampNum(p.get('w'), MIN_SIDE, MAX_SIDE);
    var h = clampNum(p.get('h'), MIN_SIDE, MAX_SIDE);
    if (w) out.w = w;
    if (h) out.h = h;
    var wave = Number(p.get('wave'));
    if (isFinite(wave)) out.wave = Math.max(0, Math.min(1, wave));
    var fmt = p.get('fmt');
    if (fmt === 'png' || fmt === 'jpeg' || fmt === 'webp' || fmt === 'svg') out.fmt = fmt;
    var c = decodeBands(p.get('c'));
    if (c) { out.custom = c; out.flagId = CUSTOM_ID; }
    return out;
  }

  function readStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return (s && typeof s === 'object') ? s : null;
    } catch (e) { return null; }
  }

  function restore() {
    var fromHash = readHash();
    var saved = readStore();
    var src = fromHash || saved;
    if (!src) return;
    if (src.flagId && (src.flagId === CUSTOM_ID || flagById(src.flagId))) state.flagId = src.flagId;
    if (src.flagId === CUSTOM_ID && !src.custom && saved && saved.custom) state.custom = cloneBands(saved.custom);
    if (src.custom) state.custom = cloneBands(src.custom);
    if (src.orientation) state.orientation = src.orientation;
    if (src.w) state.w = clampNum(src.w, MIN_SIDE, MAX_SIDE);
    if (src.h) state.h = clampNum(src.h, MIN_SIDE, MAX_SIDE);
    if (src.wave != null) state.wave = Math.max(0, Math.min(1, Number(src.wave) || 0));
    if (src.fmt) state.fmt = src.fmt;
    if (src.preset) state.preset = src.preset;
    if (fromHash) state.preset = '';
    if (state.flagId === CUSTOM_ID) ensureCustom();
  }

  /* ---------------- 事件绑定 ---------------- */

  function bind() {
    els.preset.addEventListener('change', function () {
      if (els.preset.value) applyPreset(els.preset.value);
    });

    els.inW.addEventListener('input', function () {
      var w = clampNum(els.inW.value, MIN_SIDE, MAX_SIDE);
      if (w == null) return;
      var ratio = state.w / state.h;
      var h = state.lock ? clampNum(Math.round(w / ratio), MIN_SIDE, MAX_SIDE) : state.h;
      setSize(w, h, '');
    });
    els.inH.addEventListener('input', function () {
      var h = clampNum(els.inH.value, MIN_SIDE, MAX_SIDE);
      if (h == null) return;
      var ratio = state.w / state.h;
      var w = state.lock ? clampNum(Math.round(h * ratio), MIN_SIDE, MAX_SIDE) : state.w;
      setSize(w, h, '');
    });
    els.inW.addEventListener('blur', function () { els.inW.value = state.w; });
    els.inH.addEventListener('blur', function () { els.inH.value = state.h; });

    els.btnSwap.addEventListener('click', function () {
      setSize(state.h, state.w, '');
    });

    els.btnLock.addEventListener('click', function () {
      state.lock = !state.lock;
      syncUI();
      saveSoon();
      toast(state.lock ? '已锁定宽高比' : '已解锁宽高比');
    });

    els.ratioChips.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-ar]');
      if (!b) return;
      var parts = b.dataset.ar.split(':').map(Number);
      var h = Math.round(state.w * parts[1] / parts[0]);
      setSize(state.w, h, '');
    });

    els.orientSeg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-o]');
      if (!b) return;
      state.orientation = b.dataset.o;
      phase = 0;
      syncUI();
      scheduleDraw();
      saveSoon();
      hashSoon();
    });

    els.waveRange.addEventListener('input', function () {
      state.wave = clampNum(els.waveRange.value, 0, 100) / 100;
      els.waveVal.textContent = state.wave ? Math.round(state.wave * 100) + '%' : '关';
      scheduleDraw();
      ensureLoop();
      saveSoon();
      hashSoon();
    });

    els.fmtSeg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-f]');
      if (!b) return;
      state.fmt = b.dataset.f;
      syncUI();
      saveSoon();
      hashSoon();
    });

    els.themeSeg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-t]');
      if (!b) return;
      applyTheme(b.dataset.t, true);
    });

    els.btnDownload.addEventListener('click', exportImage);

    els.btnCopyCss.addEventListener('click', function () {
      copyText(cssGradient(), 'CSS 渐变已复制');
    });
    els.btnCopyHex.addEventListener('click', function () {
      var hex = currentFlag().bands.map(function (b) { return b[0].toUpperCase(); }).join(', ');
      copyText(hex, '已复制 ' + currentFlag().bands.length + ' 个色值');
    });
    els.btnOpenTab.addEventListener('click', openFullSize);

    els.btnRandom.addEventListener('click', function () {
      var pool = FLAGS.map(function (f) { return f.id; });
      var id = state.flagId;
      var guard = 0;
      while (id === state.flagId && guard++ < 30) id = pool[Math.floor(Math.random() * pool.length)];
      selectFlag(id);
      if (Math.random() < 0.4) {
        state.wave = Math.round((0.2 + Math.random() * 0.5) * 100) / 100;
        syncUI();
        scheduleDraw();
        ensureLoop();
      }
      toast('换成了「' + flagById(id).name + '」');
    });

    els.btnShare.addEventListener('click', function () {
      hashSoon();
      setTimeout(function () {
        copyText(location.href, '链接已复制，打开即可复原当前设置');
      }, 450);
    });

    els.btnClone.addEventListener('click', function () {
      if (state.flagId === CUSTOM_ID) return;
      state.custom = cloneBands(currentFlag().bands);
      state.flagId = CUSTOM_ID;
      paintCustomThumb();
      syncUI();
      scheduleDraw();
      saveSoon();
      hashSoon();
      toast('已复制条纹到「自定义」，可以继续改');
    });

    /* 条纹编辑器 */
    els.stripeList.addEventListener('input', function (e) {
      var row = e.target.closest('.stripe-row');
      if (!row) return;
      var i = Number(row.dataset.i);
      if (!state.custom || !state.custom[i]) return;
      if (e.target.classList.contains('sw')) {
        state.custom[i][0] = e.target.value;
        var hex = row.querySelector('.hex');
        if (hex) hex.value = e.target.value.toUpperCase();
        onCustomChanged();
      } else if (e.target.classList.contains('hex')) {
        var v = normalizeHex(e.target.value);
        if (v) {
          state.custom[i][0] = v;
          row.querySelector('.sw').value = v;
          onCustomChanged();
        }
      } else if (e.target.classList.contains('wgt')) {
        var w = clampNum(e.target.value, 1, 10);
        if (w != null) {
          state.custom[i][1] = w;
          onCustomChanged();
        }
      }
    });

    els.stripeList.addEventListener('change', function (e) {
      if (e.target.classList.contains('wgt')) {
        var row = e.target.closest('.stripe-row');
        var i = Number(row.dataset.i);
        if (state.custom && state.custom[i]) e.target.value = state.custom[i][1];
      }
    });

    els.stripeList.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn || !state.custom) return;
      var row = btn.closest('.stripe-row');
      var i = Number(row.dataset.i);
      var act = btn.dataset.act;
      if (act === 'up' && i > 0) {
        var t = state.custom[i - 1]; state.custom[i - 1] = state.custom[i]; state.custom[i] = t;
      } else if (act === 'down' && i < state.custom.length - 1) {
        var t2 = state.custom[i + 1]; state.custom[i + 1] = state.custom[i]; state.custom[i] = t2;
      } else if (act === 'del') {
        if (state.custom.length <= 1) { toast('至少保留一条条纹'); return; }
        state.custom.splice(i, 1);
      } else {
        return;
      }
      renderStripes();
      onCustomChanged();
    });

    els.btnAddStripe.addEventListener('click', function () {
      ensureCustom();
      if (state.custom.length >= 12) { toast('最多 12 条，够用了'); return; }
      state.custom.push(['#ffffff', 1]);
      renderStripes();
      onCustomChanged();
    });

    els.btnEven.addEventListener('click', function () {
      if (!state.custom) return;
      state.custom.forEach(function (b) { b[1] = 1; });
      renderStripes();
      onCustomChanged();
    });

    els.btnReverse.addEventListener('click', function () {
      if (!state.custom) return;
      state.custom.reverse();
      renderStripes();
      onCustomChanged();
    });

    window.addEventListener('resize', scheduleDraw);
    if (window.ResizeObserver) {
      new ResizeObserver(scheduleDraw).observe(els.stage);
    }
    window.addEventListener('hashchange', function () {
      var h = readHash();
      if (!h) return;
      restore();
      syncUI();
      scheduleDraw();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') e.target.blur();
    });
  }

  /* ---------------- 启动 ---------------- */

  function init() {
    buildFlagGrid();
    buildPresetSelect();
    restore();
    bind();
    applyTheme(themeFromQuery() || currentTheme(), false);
    paintAllThumbs();
    syncUI();
    requestAnimationFrame(function () {
      drawPreview();
      ensureLoop();
      if (state.flagId === CUSTOM_ID) {
        var item = thumbs.filter(function (t) { return t.id === CUSTOM_ID; })[0];
        if (item) paintThumb(item);
      }
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleDraw);
    }
  }

  // 供 selftest / 外部调用
  window.PF_APP = {
    get state() { return state; },
    currentFlag: currentFlag,
    effOrientation: effOrientation,
    drawPreview: drawPreview,
    selectFlag: selectFlag,
    applyPreset: applyPreset,
    setSize: setSize,
    setWave: function (v) {
      state.wave = Math.max(0, Math.min(1, Number(v) || 0));
      syncUI();
      scheduleDraw();
      ensureLoop();
    },
    restore: restore,
    syncUI: syncUI
  };

  init();
})();
