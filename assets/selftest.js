/*!
 * 开发自测：只有带 ?selftest 参数时才运行。
 * 在真实浏览器里渲染 canvas 并逐像素核对颜色，把结果写到页面右下角。
 */
(function () {
  'use strict';
  if (!/[?&]selftest\b/.test(location.search + location.hash)) return;

  var PF = window.PF, APP = window.PF_APP, FLAGS = window.FLAG_DATA;
  var results = [];
  var pass = 0, fail = 0;

  function hex2rgb(hex) {
    var s = String(hex).replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }

  function ok(name, cond, extra) {
    if (cond) { pass++; results.push('PASS  ' + name); }
    else { fail++; results.push('FAIL  ' + name + (extra ? '  → ' + extra : '')); }
  }

  function canvasOf(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function px(c, x, y) {
    var d = c.getContext('2d').getImageData(x, y, 1, 1).data;
    return [d[0], d[1], d[2], d[3]];
  }

  function colorAt(c, x, y) {
    var p = px(c, x, y);
    return '#' + p.slice(0, 3).map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
  }

  function expect(c, x, y, hex, tol, label) {
    var want = hex2rgb(hex), got = px(c, x, y);
    var near = Math.abs(got[0] - want[0]) <= (tol || 2) &&
               Math.abs(got[1] - want[1]) <= (tol || 2) &&
               Math.abs(got[2] - want[2]) <= (tol || 2);
    return near ? true : (label + ' @' + x + ',' + y + ' 期望 ' + hex + ' 实际 ' + colorAt(c, x, y));
  }

  function render(flag, w, h, orientation, wave) {
    var c = canvasOf(w, h);
    PF.renderFlag(c, { flag: flag, w: w, h: h, orientation: orientation || 'horizontal', wave: wave || 0, phase: 0 });
    return c;
  }

  function flag(id) {
    for (var i = 0; i < FLAGS.length; i++) if (FLAGS[i].id === id) return FLAGS[i];
    return null;
  }

  function scanGradients() {
    var bad = [];
    Array.prototype.forEach.call(document.querySelectorAll('body *'), function (el) {
      var bi = getComputedStyle(el).backgroundImage;
      if (bi && bi.indexOf('gradient') >= 0) {
        var cls = typeof el.className === 'string' ? el.className.split(' ')[0] : '';
        bad.push(el.tagName.toLowerCase() + (cls ? '.' + cls : ''));
      }
    });
    return bad.length ? bad.slice(0, 6).join(' ') : '';
  }

  /* ---------------- 用例 ---------------- */

  var TESTS = [
    ['彩虹旗横向六条', function () {
      var c = render(flag('rainbow'), 600, 360);
      var cols = ['#E40303', '#FF8C00', '#FFED00', '#008026', '#004DFF', '#750787'];
      for (var i = 0; i < 6; i++) {
        var r = expect(c, 300, 30 + i * 60, cols[i], 2);
        if (r !== true) return r;
      }
      return true;
    }],

    ['彩虹旗纵向（颜色随行变化）', function () {
      var c = render(flag('rainbow'), 360, 600, 'vertical');
      // 纵向时最上面一条在画布右侧
      var a = expect(c, 330, 300, '#E40303', 2); if (a !== true) return a;
      var b = expect(c, 30, 300, '#750787', 2); if (b !== true) return b;
      return expect(c, 210, 300, '#FFED00', 2);
    }],

    ['跨性别旗五条', function () {
      var c = render(flag('trans'), 500, 300);
      var cols = ['#5BCEFA', '#F5A9B8', '#FFFFFF', '#F5A9B8', '#5BCEFA'];
      for (var i = 0; i < 5; i++) {
        var r = expect(c, 250, 30 + i * 60, cols[i], 2);
        if (r !== true) return r;
      }
      return true;
    }],

    ['进步骄傲：箭头五色由外到内', function () {
      var c = render(flag('progress'), 600, 360);
      // 中线 y=180，旗面高 360：白 0–90、粉 90–135、青 135–180、棕 180–225、黑 225–270
      var checks = [
        [5, 180, '#FFFFFF'], [100, 180, '#FFAFC8'], [150, 180, '#74D7EE'],
        [200, 180, '#613915'], [250, 180, '#000000']
      ];
      for (var i = 0; i < checks.length; i++) {
        var r = expect(c, checks[i][0], checks[i][1], checks[i][2], 2);
        if (r !== true) return r;
      }
      // 箭头外仍是彩虹（中线处是第 4 条，绿色）
      return expect(c, 300, 180, '#008026', 2);
    }],

    ['进步骄傲：左上角是浅蓝（与官方 SVG 一致）', function () {
      var c = render(flag('progress'), 600, 360);
      return expect(c, 2, 40, '#74D7EE', 2);
    }],

    ['间性旗：黄底紫环', function () {
      var c = render(flag('intersex'), 400, 400);
      var a = expect(c, 200, 200, '#FFD800', 2); if (a !== true) return a;
      // 环半径 0.17*400=68，线宽 0.045*400=18
      return expect(c, 268, 200, '#7902AA', 2);
    }],

    ['跨性别旗带 ⚧ 符号', function () {
      var c = render(flag('trans-symbol'), 500, 300);
      var s = 0.44 * 300, r = s * 0.225, cy = 150 + s * 0.05;
      var y = Math.round(cy - r);
      var hit = px(c, 250, y);
      var want = hex2rgb('#5BCEFA');
      return Math.abs(hit[0] - want[0]) <= 3 && Math.abs(hit[1] - want[1]) <= 3 && Math.abs(hit[2] - want[2]) <= 3
        ? true : '符号没画到（' + colorAt(c, 250, y) + '）';
    }],

    ['任意分辨率不超出画布', function () {
      var c = render(flag('progress'), 1920, 1080);
      var a = expect(c, 10, 60, '#74D7EE', 3); if (a !== true) return a;
      var b = expect(c, 1915, 1075, '#750787', 3); if (b !== true) return b;
      return expect(c, 960, 540, '#008026', 3);
    }],

    ['极端比例 3000×180（横幅）', function () {
      var c = render(flag('rainbow'), 3000, 180);
      return expect(c, 1500, 75, '#FFED00', 2);
    }],

    ['极端比例 1080×1920（竖屏）', function () {
      var c = render(flag('bi'), 1080, 1920, 'vertical');
      // 纵向：上下条纹 → 左右三条（最上面的一条落到画布右侧）
      var a = expect(c, 900, 960, '#D60270', 2); if (a !== true) return a;
      var b = expect(c, 540, 960, '#9B4F96', 2); if (b !== true) return b;
      return expect(c, 180, 960, '#0038A8', 2);
    }],

    ['布料波纹：边缘不留透明', function () {
      var c = render(flag('progress'), 400, 300, 'horizontal', 1);
      var corners = [[0, 0], [399, 0], [0, 299], [399, 299], [200, 0], [200, 299]];
      for (var i = 0; i < corners.length; i++) {
        var a = px(c, corners[i][0], corners[i][1])[3];
        if (a !== 255) return '角落透明 ' + corners[i].join(',');
      }
      // 波纹应该真的改变了画面：任取两点，与平整版不同
      var flat = render(flag('progress'), 400, 300, 'horizontal', 0);
      var diff = 0;
      for (var x = 0; x < 400; x += 40) {
        var p1 = px(flat, x, 150), p2 = px(c, x, 150);
        if (Math.abs(p1[0] - p2[0]) + Math.abs(p1[1] - p2[1]) + Math.abs(p1[2] - p2[2]) > 24) diff++;
      }
      return diff > 2 ? true : '波纹没有生效（' + diff + ' 处差异）';
    }],

    ['纵向波纹也不留透明边', function () {
      var c = render(flag('trans'), 300, 500, 'vertical', 0.8);
      var pts = [[0, 0], [299, 0], [0, 499], [299, 499], [0, 250], [299, 250]];
      for (var i = 0; i < pts.length; i++) {
        var a = px(c, pts[i][0], pts[i][1])[3];
        if (a !== 255) return '透明 ' + pts[i].join(',');
      }
      return true;
    }],

    ['SVG：彩虹旗六条 + viewBox 正确', function () {
      var svg = PF.toSVG(flag('rainbow'), 1500, 500, 'horizontal');
      if (svg.indexOf('viewBox="0 0 1500 500"') < 0) return 'viewBox 缺失';
      var rects = (svg.match(/<rect /g) || []).length;
      if (rects !== 6) return '矩形数量 ' + rects;
      if (svg.indexOf('#E40303') < 0 || svg.indexOf('#750787') < 0) return '颜色缺失';
      if (/NaN|undefined/.test(svg)) return '包含 NaN/undefined';
      return true;
    }],

    ['SVG：纵向使用旋转组且无 NaN', function () {
      var svg = PF.toSVG(flag('progress'), 1080, 1920, 'vertical');
      if (svg.indexOf('rotate(90)') < 0) return '缺少 rotate(90)';
      if (svg.indexOf('viewBox="0 0 1080 1920"') < 0) return 'viewBox 错误';
      if (/NaN|undefined/.test(svg)) return '包含 NaN/undefined';
      var paths = (svg.match(/<path /g) || []).length;
      return paths === 5 ? true : '箭头路径数量 ' + paths;
    }],

    ['PNG 编码可用', function () {
      var c = render(flag('rainbow'), 300, 180);
      var url = c.toDataURL('image/png');
      return url.indexOf('data:image/png;base64,') === 0 ? true : '编码失败';
    }],

    ['所有旗帜都能构建场景', function () {
      var bad = [];
      FLAGS.forEach(function (f) {
        var scene = PF.buildScene(f, 600, 360);
        if (!scene.length) bad.push(f.id + ':空');
        scene.forEach(function (s) {
          if (s.fill && !/^#[0-9a-f]{6}$/i.test(s.fill)) bad.push(f.id + ':' + s.fill);
        });
      });
      return bad.length ? bad.join(',') : true;
    }],

    ['所有旗帜的条纹铺满整幅', function () {
      var bad = [];
      FLAGS.forEach(function (f) {
        var scene = PF.buildScene(f, 600, 360);
        var last = scene.filter(function (s) { return s.k === 'rect'; }).pop();
        if (!last) { bad.push(f.id + ':无条纹'); return; }
        if (Math.abs(last.y + last.h - 360) > 0.01) bad.push(f.id + ':高度 ' + (last.y + last.h));
        if (Math.abs(last.w - 600) > 0.01) bad.push(f.id + ':宽度');
      });
      return bad.length ? bad.join(',') : true;
    }],

    ['应用预设：X 主页横幅', function () {
      APP.applyPreset('0-0');
      var s = APP.state;
      return (s.w === 1500 && s.h === 500) ? true : s.w + '×' + s.h;
    }],

    ['自动方向：竖图变纵向', function () {
      APP.state.orientation = 'auto';
      APP.setSize(1080, 1920);
      return APP.effOrientation() === 'vertical' ? true : APP.effOrientation();
    }],

    ['自动方向：横图变横向', function () {
      APP.setSize(1500, 500);
      return APP.effOrientation() === 'horizontal' ? true : APP.effOrientation();
    }],

    ['布局：没有横向溢出', function () {
      var doc = document.documentElement;
      var vw = window.innerWidth;
      if (doc.scrollWidth <= vw + 1) return true;
      var over = [];
      Array.prototype.forEach.call(document.querySelectorAll('body *'), function (el) {
        var r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > vw + 1) {
          var cls = typeof el.className === 'string' ? el.className : '';
          over.push(el.tagName.toLowerCase() + (cls ? '.' + cls.split(' ')[0] : '') + '→' + Math.round(r.right));
        }
      });
      return '页面 ' + doc.scrollWidth + ' > 视口 ' + vw + ' ｜ ' + over.slice(0, 8).join(' ');
    }],

    ['没有渐变背景', function () {
      var bad = scanGradients();
      return bad ? '还有 ' + bad : true;
    }],

    ['三套主题都能切换，且都没有渐变', function () {
      var list = ['dark', 'light', 'trans'];
      var seen = [];
      for (var i = 0; i < list.length; i++) {
        var btn = document.querySelector('#themeSeg button[data-t="' + list[i] + '"]');
        if (!btn) return '缺少按钮 ' + list[i];
        btn.click();
        var attr = document.documentElement.getAttribute('data-theme') || 'dark';
        if (attr !== list[i]) return '切换后是 ' + attr;
        var bg = getComputedStyle(document.body).backgroundColor;
        if (!bg || bg === 'rgba(0, 0, 0, 0)') return list[i] + ' 没有背景色';
        seen.push(bg);
        var g = scanGradients();
        if (g) return list[i] + ' 里有渐变：' + g;
      }
      document.querySelector('#themeSeg button[data-t="dark"]').click();
      var uniq = seen.filter(function (v, idx) { return seen.indexOf(v) === idx; });
      return uniq.length === 3 ? true : '背景色重复：' + seen.join(' / ');
    }],

    ['自定义旗帜：两条色带', function () {
      APP.state.custom = [['#ff0000', 1], ['#00ff00', 1]];
      APP.state.flagId = 'custom';
      APP.syncUI();
      APP.drawPreview();
      var c = document.getElementById('preview');
      var top = px(c, Math.floor(c.width / 2), Math.floor(c.height * 0.25));
      var bottom = px(c, Math.floor(c.width / 2), Math.floor(c.height * 0.75));
      var okTop = Math.abs(top[0] - 255) <= 3 && top[1] <= 3;
      var okBottom = Math.abs(bottom[1] - 255) <= 3 && bottom[0] <= 3;
      return (okTop && okBottom) ? true : '上 ' + top.join(',') + ' 下 ' + bottom.join(',');
    }]
  ];

  function run() {
    for (var i = 0; i < TESTS.length; i++) {
      var name = TESTS[i][0], fn = TESTS[i][1];
      var r;
      try { r = fn(); } catch (e) { r = '异常：' + (e && e.message ? e.message : e); }
      ok(name, r === true, typeof r === 'string' ? r : '');
    }

    var summary = 'SELFTEST ' + pass + '/' + (pass + fail) + (fail ? ' FAILED' : ' ALL PASS');
    document.title = summary;

    var stage = document.getElementById('stage');
    var cv = document.getElementById('preview');
    var metrics = 'METRICS vw=' + window.innerWidth +
      ' scrollW=' + document.documentElement.scrollWidth +
      ' bodyW=' + Math.round(document.body.getBoundingClientRect().width) +
      ' stage=' + (stage ? stage.clientWidth : '?') +
      ' canvasCSS=' + (cv ? Math.round(cv.getBoundingClientRect().width) : '?') +
      ' cardW=' + Math.round(document.querySelector('.preview-card').getBoundingClientRect().width) +
      ' cols=' + getComputedStyle(document.querySelector('.layout')).gridTemplateColumns;

    var box = document.createElement('pre');
    box.id = 'selftest-result';
    box.style.cssText = [
      'position:fixed', 'right:12px', 'bottom:12px', 'z-index:999',
      'max-width:44vw', 'max-height:70vh', 'overflow:auto',
      'margin:0', 'padding:12px 14px', 'border-radius:12px',
      'background:rgba(8,10,14,.94)', 'color:#e9eaf0',
      'border:1px solid rgba(255,255,255,.16)',
      'font:11px/1.6 ui-monospace,Consolas,monospace',
      'white-space:pre-wrap', 'box-shadow:0 20px 50px rgba(0,0,0,.6)'
    ].join(';');
    box.textContent = summary + '\n' + metrics + '\n\n' + results.join('\n');
    document.body.appendChild(box);

    var pre = document.createElement('div');
    pre.id = 'selftest-summary';
    pre.style.cssText = 'position:fixed;left:-9999px;top:0';
    pre.textContent = summary;
    document.body.appendChild(pre);

    window.__SELFTEST__ = { summary: summary, pass: pass, fail: fail, results: results };
  }

  setTimeout(run, 300);
})();
