/*!
 * 旗帜数据
 * bands: [[颜色, 宽度权重], ...]  从上到下（横向）排列
 * elements:
 *   chevron  色带箭头，colors 从外到内，a = 顶点距旗边的距离（单位：旗高）
 *   triangle 旗杆侧三角
 *   ring     圆环，cx/cy 缺省居中（cx 以旗高为单位）
 *   trans    ⚧ 符号
 *   pi       多元之爱 π
 * 颜色以 Wikimedia Commons 标准 SVG 为准。
 */
(function (root) {
  'use strict';

  var RAINBOW = [
    ['#E40303', 1], ['#FF8C00', 1], ['#FFED00', 1],
    ['#008026', 1], ['#004DFF', 1], ['#750787', 1]
  ];

  var FLAGS = [
    {
      id: 'progress', short: '进步骄傲', name: '进步骄傲旗', en: 'Progress Pride',
      note: 'Daniel Quasar，2018：在彩虹旗上加入跨性别与有色人种的箭头。',
      bands: RAINBOW,
      elements: [{ type: 'chevron', colors: [
        { c: '#000000', a: 0.75 }, { c: '#613915', a: 0.625 }, { c: '#74D7EE', a: 0.5 },
        { c: '#FFAFC8', a: 0.375 }, { c: '#FFFFFF', a: 0.25 }
      ] }]
    },
    {
      id: 'progress-intersex', short: '进步＋间性', name: '进步骄傲旗 · 双性人纳入版', en: 'Intersex-inclusive Progress',
      note: 'Valentino Vecchietti，2021：箭头里加入间性旗的黄色与紫色圆环。',
      bands: RAINBOW,
      elements: [
        { type: 'chevron', colors: [
          { c: '#000000', a: 0.90 }, { c: '#945516', a: 0.77 }, { c: '#7BCCE5', a: 0.64 },
          { c: '#F4AEC8', a: 0.51 }, { c: '#FFFFFF', a: 0.38 }, { c: '#FDD817', a: 0.25 }
        ] },
        { type: 'ring', cx: 0.095, cy: 0.5, r: 0.082, lw: 0.021, color: '#66338B' }
      ]
    },
    {
      id: 'rainbow', short: '彩虹', name: '彩虹旗', en: 'Rainbow',
      note: '1979 年定稿的六色版本（1978 年原版为八色）。',
      bands: RAINBOW
    },
    {
      id: 'trans', short: '跨性别', name: '跨性别旗', en: 'Transgender',
      note: 'Monica Helms，1999：蓝、粉、白，代表跨性别者的日常与过渡。',
      bands: [['#5BCEFA', 1], ['#F5A9B8', 1], ['#FFFFFF', 1], ['#F5A9B8', 1], ['#5BCEFA', 1]]
    },
    {
      id: 'trans-symbol', short: '跨性别⚧', name: '跨性别旗 · 带符号', en: 'Transgender with symbol',
      note: '在白色中央加上 ⚧ 的常见变体。',
      bands: [['#5BCEFA', 1], ['#F5A9B8', 1], ['#FFFFFF', 1], ['#F5A9B8', 1], ['#5BCEFA', 1]],
      elements: [{ type: 'trans', color: '#5BCEFA', size: 0.44 }]
    },
    {
      id: 'lesbian', short: '女同性恋', name: '女同性恋旗', en: 'Lesbian',
      note: '2018 年社群通行的六色版本，橙到玫红。',
      bands: [['#D52D00', 1], ['#EF7627', 1], ['#FF9A56', 1], ['#FFFFFF', 1], ['#D162A4', 1], ['#B55690', 1]]
    },
    {
      id: 'bi', short: '双性恋', name: '双性恋旗', en: 'Bisexual',
      note: 'Michael Page，1998：粉、紫、蓝。',
      bands: [['#D60270', 1], ['#9B4F96', 1], ['#0038A8', 1]]
    },
    {
      id: 'pan', short: '泛性恋', name: '泛性恋旗', en: 'Pansexual',
      note: '粉、黄、蓝，注意与双性恋旗区分。',
      bands: [['#FF1B8D', 1], ['#FFDA00', 1], ['#1BB3FF', 1]]
    },
    {
      id: 'nonbinary', short: '非二元', name: '非二元性别旗', en: 'Non-binary',
      note: 'Kye Rowan，2014：黄、白、紫、黑。',
      bands: [['#FFF430', 1], ['#FFFFFF', 1], ['#9C59D1', 1], ['#000000', 1]]
    },
    {
      id: 'genderfluid', short: '性别流动', name: '性别流动旗', en: 'Genderfluid',
      note: 'JJ Poole，2012：粉、白、紫、黑、蓝。',
      bands: [['#FF75A2', 1], ['#FFFFFF', 1], ['#BE18D6', 1], ['#000000', 1], ['#333EBD', 1]]
    },
    {
      id: 'genderqueer', short: '性别酷儿', name: '性别酷儿旗', en: 'Genderqueer',
      note: 'Marilyn Roxie，2011：薰衣草、白、绿。',
      bands: [['#B57EDC', 1], ['#FFFFFF', 1], ['#4A8123', 1]]
    },
    {
      id: 'agender', short: '无性别', name: '无性别旗', en: 'Agender',
      note: '七条：黑、灰、白、绿对称排列。',
      bands: [['#000000', 1], ['#BABABA', 1], ['#FFFFFF', 1], ['#B8F483', 1], ['#FFFFFF', 1], ['#BABABA', 1], ['#000000', 1]]
    },
    {
      id: 'intersex', short: '间性人', name: '间性人旗', en: 'Intersex',
      note: 'Morgan Carpenter，2013：黄底上一个未闭合的紫环。',
      bands: [['#FFD800', 1]],
      elements: [{ type: 'ring', r: 0.17, lw: 0.045, color: '#7902AA' }]
    },
    {
      id: 'ace', short: '无性恋', name: '无性恋旗', en: 'Asexual',
      note: '黑、灰、白、紫四色。',
      bands: [['#000000', 1], ['#A3A3A3', 1], ['#FFFFFF', 1], ['#800080', 1]]
    },
    {
      id: 'aro', short: '无浪漫', name: '无浪漫倾向旗', en: 'Aromantic',
      note: '深绿、浅绿、白、灰、黑五色。',
      bands: [['#3DA542', 1], ['#A7D379', 1], ['#FFFFFF', 1], ['#A9A9A9', 1], ['#000000', 1]]
    },
    {
      id: 'aroace', short: '无性无浪漫', name: '无性无浪漫旗', en: 'Aroace',
      note: '橙、黄、白、浅蓝、深蓝，融合无性恋与无浪漫。',
      bands: [['#E28C00', 1], ['#ECCD00', 1], ['#FFFFFF', 1], ['#62AEDC', 1], ['#203856', 1]]
    },
    {
      id: 'demisexual', short: '半性恋', name: '半性恋旗', en: 'Demisexual',
      note: '无性恋四色加上旗杆侧的黑色三角。',
      bands: [['#000000', 1], ['#A3A3A3', 1], ['#FFFFFF', 1], ['#6E0070', 1]],
      elements: [{ type: 'triangle', color: '#000000', apex: 0.52 }]
    },
    {
      id: 'demiromantic', short: '半浪漫', name: '半浪漫倾向旗', en: 'Demiromantic',
      note: '无浪漫四色加上旗杆侧的黑色三角。',
      bands: [['#000000', 1], ['#A3A3A3', 1], ['#FFFFFF', 1], ['#3DA542', 1]],
      elements: [{ type: 'triangle', color: '#000000', apex: 0.52 }]
    },
    {
      id: 'mlm', short: '男同性恋', name: '男同性恋旗', en: 'Gay men / Vincian',
      note: '2019 年社群通行的七色版本，青绿到深紫。',
      bands: [['#078D70', 1], ['#26CEAA', 1], ['#98E8C1', 1], ['#FFFFFF', 1], ['#7BADE2', 1], ['#5049CC', 1], ['#3D1A78', 1]]
    },
    {
      id: 'polysexual', short: '多性恋', name: '多性恋旗', en: 'Polysexual',
      note: '粉、绿、蓝三色，指向「被多种性别吸引」。',
      bands: [['#F61CB9', 1], ['#07D569', 1], ['#1C92F6', 1]]
    },
    {
      id: 'polyamory', short: '多元之爱', name: '多元之爱旗', en: 'Polyamory',
      note: 'Jim Evans，1995：蓝、红、黑加金色 π，π 代表无限的爱。',
      bands: [['#0033A0', 1], ['#E4002B', 1], ['#000000', 1]],
      elements: [{ type: 'pi', color: '#FFC72C', size: 0.46 }]
    },
    {
      id: 'ally', short: '直人盟友', name: '直人盟友旗', en: 'Straight ally',
      note: '黑白灰条纹配一道彩虹箭头，表示支持而非自身身份。',
      bands: [['#000000', 1], ['#A9A9A9', 1], ['#FFFFFF', 1], ['#A9A9A9', 1], ['#000000', 1]],
      elements: [{ type: 'chevron', colors: [
        { c: '#E40303', a: 0.62 }, { c: '#FF8C00', a: 0.555 }, { c: '#FFED00', a: 0.49 },
        { c: '#008026', a: 0.425 }, { c: '#004DFF', a: 0.36 }, { c: '#750787', a: 0.295 }
      ] }]
    },
    {
      id: 'bear', short: '熊族', name: '熊族旗', en: 'Bear',
      note: '1995 年国际熊族兄弟会旗，深浅棕到米色。',
      bands: [['#3E2415', 1], ['#6B4A2A', 1], ['#A17A4E', 1], ['#D9C3A0', 1], ['#A17A4E', 1], ['#6B4A2A', 1], ['#3E2415', 1]]
    }
  ];

  root.FLAG_DATA = FLAGS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
