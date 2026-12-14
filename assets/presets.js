/*!
 * 尺寸预设
 * 取各平台当前（2025 前后）公开推荐的导出尺寸；平台会偷偷改规格，
 * 这里按「上传后不会被二次压缩得太狠」的常见值给。
 */
(function (root) {
  'use strict';

  var GROUPS = [
    {
      label: 'X / Twitter',
      items: [
        { name: '主页横幅', w: 1500, h: 500, note: 'X 主页横幅：1500 × 500，中间区域才不会被裁。' },
        { name: '头像', w: 400, h: 400, note: '头像会被裁成圆形，建议把重点放在中心。' },
        { name: '帖子配图 16:9', w: 1200, h: 675, note: '时间线上的标准横图。' },
        { name: '方形配图', w: 1080, h: 1080, note: '方形信息流图。' },
        { name: '竖版配图 4:5', w: 1080, h: 1350, note: '竖图在手机端占屏更大。' }
      ]
    },
    {
      label: 'YouTube',
      items: [
        { name: '频道横幅（安全区 1546×423）', w: 2560, h: 1440, note: '整幅 2560 × 1440；只有中间 1546 × 423 在所有设备可见。' },
        { name: '视频缩略图', w: 1280, h: 720, note: '缩略图上限 2 MB，导出后记得压一下。' },
        { name: '频道头像', w: 800, h: 800, note: '会上传后裁圆。' }
      ]
    },
    {
      label: 'Instagram',
      items: [
        { name: '方形帖子', w: 1080, h: 1080, note: '' },
        { name: '竖版帖子 4:5', w: 1080, h: 1350, note: '' },
        { name: '快拍 / Reels 9:16', w: 1080, h: 1920, note: '上下各留约 250 px 给界面元素。' },
        { name: '头像', w: 320, h: 320, note: '' }
      ]
    },
    {
      label: 'Facebook',
      items: [
        { name: '封面', w: 851, h: 315, note: '桌面与手机会裁掉两侧。' },
        { name: '头像', w: 320, h: 320, note: '' }
      ]
    },
    {
      label: 'Twitch',
      items: [
        { name: '横幅', w: 1200, h: 480, note: '' },
        { name: '头像', w: 256, h: 256, note: '' },
        { name: '面板 320×100', w: 320, h: 100, note: '' }
      ]
    },
    {
      label: 'Discord',
      items: [
        { name: '头像', w: 128, h: 128, note: '' },
        { name: '横幅', w: 960, h: 540, note: '' }
      ]
    },
    {
      label: 'TikTok / 短视频',
      items: [
        { name: '竖屏视频 / 封面 9:16', w: 1080, h: 1920, note: '' },
        { name: '方形封面', w: 1080, h: 1080, note: '' }
      ]
    },
    {
      label: '视频',
      items: [
        { name: '720p 16:9', w: 1280, h: 720, note: '' },
        { name: '1080p 16:9', w: 1920, h: 1080, note: '' },
        { name: '1440p 16:9', w: 2560, h: 1440, note: '' },
        { name: '4K UHD 16:9', w: 3840, h: 2160, note: '' },
        { name: 'DCI 4K', w: 4096, h: 2160, note: '' },
        { name: '竖屏 9:16（Shorts / Reels）', w: 1080, h: 1920, note: '' },
        { name: '方形 1:1', w: 1080, h: 1080, note: '' },
        { name: '超宽 21:9', w: 3440, h: 1440, note: '' },
        { name: '宽银幕 2.39:1', w: 2048, h: 858, note: '' },
        { name: '竖屏 4K 9:16', w: 2160, h: 3840, note: '' }
      ]
    },
    {
      label: '壁纸 / 印刷',
      items: [
        { name: '桌面 4K 壁纸', w: 3840, h: 2160, note: '' },
        { name: '手机壁纸', w: 1170, h: 2532, note: '' },
        { name: '平板壁纸', w: 2048, h: 2732, note: '' },
        { name: '旗面 3:5', w: 3000, h: 1800, note: '标准旗面比例，适合做头像底图或印刷。' },
        { name: 'A4 海报 300dpi', w: 2480, h: 3508, note: '' }
      ]
    }
  ];

  root.PRESET_GROUPS = GROUPS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
