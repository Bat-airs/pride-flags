/*!
 * 渲染核心
 * 先把一面旗帜拆成「纯几何场景」（矩形 / 多边形 / 圆 / 线），
 * 再用同一个场景喂给 canvas 和 SVG 两个后端，保证预览与导出完全一致。
 */
(function (root) {
  'use strict';

  var TAU = Math.PI * 2;

  function clampInt(v, min, max) {
    v = Math.round(Number(v) || 0);
    if (!isFinite(v)) v = min;
    return Math.max(min, Math.min(max, v));
  }

  function normBands(flag) {
    var b = flag && flag.bands;
    if (!Array.isArray(b) || !b.length) return [['#888888', 1]];
    return b.map(function (item) {
      var color = String(item[0] || '#888888');
      var w = Number(item[1]);
      return [color, isFinite(w) && w > 0 ? w : 1];
    });
  }

  /* ---------- 场景构建 ---------- */

  function pushBands(out, bands, cw, ch) {
    var total = 0;
    bands.forEach(function (b) { total += b[1]; });
    if (!(total > 0)) total = bands.length;
    var y = 0;
    bands.forEach(function (b, i) {
      var h = (i === bands.length - 1) ? Math.max(0, ch - y) : ch * (b[1] / total);
      out.push({ k: 'rect', x: 0, y: y, w: cw, h: h, fill: b[0] });
      y += h;
    });
  }

  /* 色带箭头：同心 45° 三角，从外到内依次覆盖 */
  function pushChevron(out, el, cw, ch) {
    var colors = Array.isArray(el.colors) ? el.colors : [];
    var mid = ch / 2;
    colors.forEach(function (c) {
      var a = Math.max(0, Number(c.a) || 0) * ch;
      out.push({
        k: 'poly', fill: c.c,
        pts: [[0, mid - a], [a, mid], [0, mid + a]],
        tag: 'chevron'
      });
    });
  }

  function pushTriangle(out, el, cw, ch) {
    var a = Math.max(0, Number(el.apex) || 0.45) * ch;
    out.push({ k: 'poly', fill: el.color || '#000000', pts: [[0, 0], [a, ch / 2], [0, ch]], tag: 'triangle' });
  }

  function pushRing(out, el, cw, ch) {
    var x = (el.cx == null) ? cw / 2 : Number(el.cx) * ch;
    var y = (el.cy == null) ? ch / 2 : Number(el.cy) * ch;
    var r = Math.max(0.5, (Number(el.r) || 0.15) * ch);
    var lw = Math.max(0.5, (Number(el.lw) || 0.04) * ch);
    out.push({ k: 'circle', x: x, y: y, r: r, lw: lw, stroke: el.color || '#7902AA', fill: null });
  }

  /* ⚧：圆 + 右上箭头 + 下方十字 */
  function pushTrans(out, el, cw, ch) {
    var s = (Number(el.size) || 0.44) * ch;
    var cx = (el.cx == null ? 0.5 : Number(el.cx)) * cw;
    var cy = (el.cy == null ? 0.5 : Number(el.cy)) * ch;
    var color = el.color || '#5BCEFA';
    var lw = Math.max(1, s * 0.055);
    var r = s * 0.225;
    var ccY = cy + s * 0.05;
    var dx = Math.SQRT1_2, dy = -Math.SQRT1_2;
    var px = -dy, py = dx;

    out.push({ k: 'circle', x: cx, y: ccY, r: r, lw: lw, stroke: color, fill: null, tag: 'trans' });

    var sx = cx + r * dx * 0.96, sy = ccY + r * dy * 0.96;
    var ex = cx + (r + s * 0.30) * dx, ey = ccY + (r + s * 0.30) * dy;
    out.push({ k: 'line', x1: sx, y1: sy, x2: ex, y2: ey, lw: lw, stroke: color, tag: 'trans' });

    var tip = s * 0.085, half = s * 0.072;
    out.push({
      k: 'poly', fill: color, tag: 'trans', pts: [
        [ex + dx * tip, ey + dy * tip],
        [ex - dx * tip * 0.5 + px * half, ey - dy * tip * 0.5 + py * half],
        [ex - dx * tip * 0.5 - px * half, ey - dy * tip * 0.5 - py * half]
      ]
    });

    var by = ccY + r;
    out.push({ k: 'line', x1: cx, y1: by - s * 0.01, x2: cx, y2: by + s * 0.27, lw: lw, stroke: color, tag: 'trans' });
    out.push({ k: 'line', x1: cx - s * 0.115, y1: by + s * 0.175, x2: cx + s * 0.115, y2: by + s * 0.175, lw: lw, stroke: color, tag: 'trans' });
  }

  /* π：金色，多元之爱旗 */
  function pushPi(out, el, cw, ch) {
    var s = (Number(el.size) || 0.46) * ch;
    var cx = cw / 2, cy = ch / 2;
    var color = el.color || '#FFC72C';
    var lw = Math.max(1, s * 0.085);
    var w = s * 0.86, h = s * 0.8;
    out.push({ k: 'line', x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy - h / 2, lw: lw, stroke: color, tag: 'pi' });
    out.push({ k: 'line', x1: cx - w * 0.29, y1: cy - h / 2, x2: cx - w * 0.33, y2: cy + h / 2, lw: lw, stroke: color, tag: 'pi' });
    out.push({ k: 'line', x1: cx + w * 0.33, y1: cy - h / 2, x2: cx + w * 0.29, y2: cy + h / 2, lw: lw, stroke: color, tag: 'pi' });
  }

  function buildScene(flag, cw, ch) {
    cw = Math.max(1, Number(cw) || 1);
    ch = Math.max(1, Number(ch) || 1);
    var out = [];
    pushBands(out, normBands(flag), cw, ch);
    var els = (flag && flag.elements) || [];
    els.forEach(function (el) {
      switch (el.type) {
        case 'chevron': pushChevron(out, el, cw, ch); break;
        case 'triangle': pushTriangle(out, el, cw, ch); break;
        case 'ring': pushRing(out, el, cw, ch); break;
        case 'trans': pushTrans(out, el, cw, ch); break;
        case 'pi': pushPi(out, el, cw, ch); break;
      }
    });
    return out;
  }

  /* ---------- canvas 后端 ---------- */

  function paintScene(ctx, scene) {
    for (var i = 0; i < scene.length; i++) {
      var s = scene[i];
      if (s.k === 'rect') {
        ctx.fillStyle = s.fill;
        ctx.fillRect(s.x, s.y, s.w, s.h);
      } else if (s.k === 'poly') {
        ctx.beginPath();
        for (var p = 0; p < s.pts.length; p++) {
          if (p === 0) ctx.moveTo(s.pts[p][0], s.pts[p][1]);
          else ctx.lineTo(s.pts[p][0], s.pts[p][1]);
        }
        ctx.closePath();
        ctx.fillStyle = s.fill;
        ctx.fill();
      } else if (s.k === 'circle') {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, TAU);
        if (s.fill) { ctx.fillStyle = s.fill; ctx.fill(); }
        if (s.stroke) {
          ctx.strokeStyle = s.stroke;
          ctx.lineWidth = s.lw;
          ctx.stroke();
        }
      } else if (s.k === 'line') {
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.strokeStyle = s.stroke;
        ctx.lineWidth = s.lw;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
  }

  var srcCache = { canvas: null, w: 0, h: 0 };
  function getSource(w, h) {
    if (!srcCache.canvas) srcCache.canvas = document.createElement('canvas');
    if (srcCache.w !== w || srcCache.h !== h) {
      srcCache.canvas.width = w;
      srcCache.canvas.height = h;
      srcCache.w = w;
      srcCache.h = h;
    }
    return srcCache.canvas;
  }

  function renderFlag(canvas, opts) {
    var W = clampInt(opts.w, 1, 16384);
    var H = clampInt(opts.h, 1, 16384);
    var vertical = opts.orientation === 'vertical';
    var wave = Math.max(0, Math.min(1, Number(opts.wave) || 0));
    var phase = Number(opts.phase) || 0;
    var flag = opts.flag;

    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (!(wave > 0.004)) {
      ctx.save();
      if (vertical) { ctx.translate(W, 0); ctx.rotate(Math.PI / 2); }
      paintScene(ctx, buildScene(flag, vertical ? H : W, vertical ? W : H));
      ctx.restore();
      return;
    }

    /* 布料波纹：先画一张带余量的源图，再按垂直于条纹的方向切片错位 */
    var amp = Math.max(1, (vertical ? W : H) * 0.055 * wave);
    var pad = Math.ceil(amp);
    var srcW = vertical ? W + pad * 2 : W;
    var srcH = vertical ? H : H + pad * 2;
    var src = getSource(srcW, srcH);
    var sctx = src.getContext('2d');
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, srcW, srcH);
    sctx.save();
    if (vertical) {
      /* 纵向：源图在水平方向留余量，画满整条源带宽，再按行错位 */
      sctx.translate(srcW, 0);
      sctx.rotate(Math.PI / 2);
      paintScene(sctx, buildScene(flag, H, srcW));
    } else {
      /* 横向：源图在垂直方向留余量 */
      paintScene(sctx, buildScene(flag, W, srcH));
    }
    sctx.restore();

    var i, ph, off, shade, style;
    if (vertical) {
      for (i = 0; i < H; i++) {
        ph = phase + (i / H) * TAU * 1.15;
        off = amp * Math.sin(ph);
        ctx.drawImage(src, 0, i, srcW, 1, off - pad, i, srcW, 1);
        shade = Math.max(0, Math.cos(ph)) * 0.10 * wave;
        if (shade > 0.002) {
          style = 'rgba(0,0,0,' + shade.toFixed(3) + ')';
          ctx.fillStyle = style;
          ctx.fillRect(0, i, W, 1);
        }
      }
    } else {
      for (i = 0; i < W; i++) {
        ph = phase + (i / W) * TAU * 1.15;
        off = amp * Math.sin(ph);
        ctx.drawImage(src, i, pad - off, 1, H, i, 0, 1, H);
        shade = Math.max(0, Math.cos(ph)) * 0.10 * wave;
        if (shade > 0.002) {
          style = 'rgba(0,0,0,' + shade.toFixed(3) + ')';
          ctx.fillStyle = style;
          ctx.fillRect(i, 0, 1, H);
        }
      }
    }
  }

  /* ---------- SVG 后端 ---------- */

  function num(v) {
    var n = Math.round(v * 1000) / 1000;
    return String(n);
  }

  function svgShape(s) {
    if (s.k === 'rect') {
      return '<rect x="' + num(s.x) + '" y="' + num(s.y) + '" width="' + num(s.w) + '" height="' + num(s.h) + '" fill="' + s.fill + '"/>';
    }
    if (s.k === 'poly') {
      var d = s.pts.map(function (p, i) { return (i ? 'L' : 'M') + num(p[0]) + ' ' + num(p[1]); }).join('');
      return '<path d="' + d + 'Z" fill="' + s.fill + '"/>';
    }
    if (s.k === 'circle') {
      return '<circle cx="' + num(s.x) + '" cy="' + num(s.y) + '" r="' + num(s.r) + '" fill="' + (s.fill || 'none') +
        '" stroke="' + s.stroke + '" stroke-width="' + num(s.lw) + '"/>';
    }
    if (s.k === 'line') {
      return '<line x1="' + num(s.x1) + '" y1="' + num(s.y1) + '" x2="' + num(s.x2) + '" y2="' + num(s.y2) +
        '" stroke="' + s.stroke + '" stroke-width="' + num(s.lw) + '" stroke-linecap="round"/>';
    }
    return '';
  }

  function toSVG(flag, w, h, orientation) {
    var W = clampInt(w, 1, 16384);
    var H = clampInt(h, 1, 16384);
    var vertical = orientation === 'vertical';
    var scene = buildScene(flag, vertical ? H : W, vertical ? W : H);
    var body = scene.map(svgShape).join('');
    var group = vertical
      ? '<g transform="translate(' + W + ' 0) rotate(90)">' + body + '</g>'
      : '<g>' + body + '</g>';
    var title = (flag && flag.name ? flag.name : 'Pride flag').replace(/[<>&]/g, '');
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">\n' +
      '<title>' + title + '</title>\n' + group + '\n</svg>\n';
  }

  /* ---------- 供测试使用：点采样 ---------- */

  function inPoly(pts, x, y) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function hitTest(s, x, y) {
    if (s.k === 'rect') return x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
    if (s.k === 'poly') return inPoly(s.pts, x, y);
    if (s.k === 'circle') {
      var dx = x - s.x, dy = y - s.y, d = Math.sqrt(dx * dx + dy * dy);
      if (s.fill) return d <= s.r;
      return Math.abs(d - s.r) <= s.lw / 2;
    }
    return false;
  }

  function sampleScene(scene, x, y) {
    var hit = null;
    for (var i = 0; i < scene.length; i++) {
      if (hitTest(scene[i], x, y)) hit = scene[i];
    }
    return hit;
  }

  root.PF = {
    buildScene: buildScene,
    renderFlag: renderFlag,
    toSVG: toSVG,
    paintScene: paintScene,
    sampleScene: sampleScene,
    hitTest: hitTest
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
