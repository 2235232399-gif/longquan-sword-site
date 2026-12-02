/* ============================================================
   龙泉剑目录站 · 前端逻辑
   1) 地区识别 → 自动币种 / 自动语种（繁 / 简 / EN）
   2) 价格：人民币售价 → 按访客地区换算当地货币
   3) 列表渲染 / 分类筛选 / 搜索（中英双语关键词）/ 排序
   4) 详情页渲染
   5) 三个私域联系方式 + 悬浮按钮
   ============================================================ */
(function () {
  'use strict';

  var C = window.SITE_CONFIG || {};
  var RATES = C.RATES || { CNY: 1, TWD: 4.45, HKD: 1.09, SGD: 0.185, MYR: 0.65, USD: 0.14, EUR: 0.13 };
  var SYM = { CNY: '¥', TWD: 'NT$', HKD: 'HK$', SGD: 'S$', MYR: 'RM', USD: 'US$', EUR: '€' };
  var NAME = { CNY: '人民幣', TWD: '新台幣', HKD: '港幣', SGD: '新幣', MYR: '馬幣', USD: '美元', EUR: '歐元' };
  var NAME_EN = window.LQ_EN_CUR || {};
  var CUR_ZH = ['TWD', 'HKD', 'SGD', 'MYR', 'CNY', 'USD', 'EUR'];
  var CUR_EN = ['USD', 'EUR', 'TWD', 'HKD', 'SGD', 'MYR', 'CNY'];
  /* 价格：每款商品自带人民币售价 price_base，前端只按汇率换算成当地货币。
     这里只做币种换算。定价资料属于内部信息，不放在前端文件里。 */

  /* ---------- 币种：时区识别 + IP 兜底 + 手动切换 ---------- */
  function tzCur() {
    try {
      var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').toLowerCase();
      if (tz.indexOf('taipei') > -1) return 'TWD';
      if (tz.indexOf('hong_kong') > -1 || tz.indexOf('macau') > -1 || tz.indexOf('macao') > -1) return 'HKD';
      if (tz.indexOf('singapore') > -1) return 'SGD';
      if (tz.indexOf('kuala_lumpur') > -1) return 'MYR';
      if (tz.indexOf('shanghai') > -1 || tz.indexOf('chongqing') > -1 || tz.indexOf('urumqi') > -1) return 'CNY';
    } catch (e) { }
    return null;
  }

  function getCur() {
    var saved = null;
    try { saved = localStorage.getItem('cur'); } catch (e) { }
    if (saved && RATES[saved]) return saved;
    return tzCur() || C.DEFAULT_CUR || 'TWD';
  }

  function setCur(code) {
    try { localStorage.setItem('cur', code); } catch (e) { }
    location.reload();
  }
  window.LQ_setCur = setCur;

  /* 欧元区国家 */
  var EU = ('AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK '
    + 'AD MC ME RS BA BG CZ DK HU IS LI NO PL RO SE CH').split(' ');

  /* IP 兜底（时区识别不到时异步补一次，命中后自动刷新一次） */
  function ipDetect() {
    if (tzCur()) return;
    try { if (localStorage.getItem('cur')) return; } catch (e) { }
    var xhr = new XMLHttpRequest();
    xhr.open('GET', 'https://ipwho.is/', true);
    xhr.timeout = 4000;
    xhr.onload = function () {
      try {
        var d = JSON.parse(xhr.responseText);
        var cc = (d && d.country_code || '').toUpperCase();
        var map = { TW: 'TWD', HK: 'HKD', MO: 'HKD', SG: 'SGD', MY: 'MYR', CN: 'CNY' };
        var c = map[cc] || (EU.indexOf(cc) > -1 ? 'EUR' : 'USD');
        try {
          if (!localStorage.getItem('cur')) {
            localStorage.setItem('cur', c);
            location.reload();
          }
        } catch (e) { }
      } catch (e) { }
    };
    try { xhr.send(); } catch (e) { }
  }

  /* ---------- 价格换算 ---------- */
  function roundBy(code, v) {
    if (code === 'TWD') return Math.round(v / 10) * 10;
    return Math.round(v);
  }
  /* 人民币售价 → 当前币种 */
  function price(baseP) {
    var cur = window.__CUR__ || 'TWD';
    var out = (Number(baseP) || 0) * (RATES[cur] || 1);
    return roundBy(cur, out);
  }
  function cnyBase(baseP) {
    return Number(baseP) || 0;
  }
  function fmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  /* 价格展示：只显示访客所在地货币 */
  function priceHTML(baseP, cls) {
    var cur = window.__CUR__ || 'TWD';
    var v = price(baseP);
    var main = '<span class="p-cur">' + SYM[cur] + '</span><span class="p-num">' + fmt(v) + '</span>';
    return '<div class="price ' + (cls || '') + '">' + main + '</div>';
  }
  window.LQ_priceHTML = priceHTML;
  window.LQ_price = price;
  window.LQ_cnyBase = cnyBase;

  /* ---------- 图片占位 ---------- */
  /* 列表页用小尺寸版本，详情页继续用原图 */
  function thumbOf(src) {
    if (!src || src.indexOf('assets/img/') !== 0) return src;
    if (src.indexOf('placeholder') >= 0) return src;
    return 'assets/t/' + src.slice('assets/img/'.length);
  }
  window.LQ_thumb = thumbOf;

  function imgTag(src, alt, lazy) {
    return '<img src="' + src + '" alt="' + (alt || '') + '" loading="' + (lazy === false ? 'eager' : 'lazy') +
      '" onerror="this.onerror=null;this.src=\'assets/img/placeholder.svg\'">';
  }
  window.LQ_img = imgTag;

  /* ============================================================
     语种：繁 / 简 / EN
     - 繁↔简 走字形转换（variants.js），不刷新页面
     - 繁简↔EN 刷新页面（文案、商品名、规格都要整页重排）
     ============================================================ */
  var EN_UI = window.LQ_EN || {};
  var EN_MAP = null;
  function flat(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  /* 字典同时建两份索引：折叠空白 / 去掉全部空白。
     页面上换行缩进的长段落用后者才匹配得上。 */
  function enLookup() {
    if (!EN_MAP) {
      EN_MAP = {};
      for (var k in EN_UI) {
        if (!Object.prototype.hasOwnProperty.call(EN_UI, k)) continue;
        EN_MAP[flat(k)] = EN_UI[k];
        EN_MAP[String(k).replace(/\s+/g, '')] = EN_UI[k];
      }
    }
    return EN_MAP;
  }
  function enPick(map, s) {
    var v = map[flat(s)];
    if (v !== undefined) return v;
    return map[String(s).replace(/\s+/g, '')];
  }

  var VARIANTS = (function () {
    var m = {}, s = window.LQ_VARIANTS || '';
    for (var i = 0; i < s.length; i += 2) m[s.charAt(i)] = s.charAt(i + 1);
    return m;
  })();
  var RMAP = (function () {
    var m = {}, s = window.LQ_VARIANTS_R || '';
    for (var i = 0; i < s.length; i += 2) m[s.charAt(i)] = s.charAt(i + 1);
    return m;
  })();

  function langOk(l) { return l === 'hant' || l === 'hans' || l === 'en'; }

  function autoLang() {
    try {
      var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').toLowerCase();
      if (/singapore|kuala_lumpur/.test(tz)) return 'hans';
      if (/shanghai|chongqing|urumqi|harbin|beijing/.test(tz)) return 'hans';
      if (/taipei|hong_kong|macau|macao/.test(tz)) return 'hant';
    } catch (e) { }
    try {
      var ls = navigator.languages || [navigator.language || ''];
      for (var i = 0; i < ls.length; i++) {
        var l = String(ls[i] || '').toLowerCase();
        if (l.indexOf('zh') === 0) return /cn|sg|hans/.test(l) ? 'hans' : 'hant';
      }
      if (ls.length && ls[0]) return 'en';
    } catch (e) { }
    return (C.DEFAULT_LANG === 'hans') ? 'hans' : 'hant';
  }
  function getLang() {
    var v = null;
    try { v = localStorage.getItem('lang'); } catch (e) { }
    return langOk(v) ? v : autoLang();
  }
  function isEN() { return getLang() === 'en'; }

  function conv(s, map) {
    var out = '', ch;
    for (var i = 0; i < s.length; i++) { ch = s.charAt(i); out += (map[ch] || ch); }
    return out;
  }
  function setLang(l) {
    if (!langOk(l)) return;
    var was = getLang();
    try { localStorage.setItem('lang', l); } catch (e) { }
    if ((l === 'en') !== (was === 'en')) {           // 中英互换：整页重排
      try { sessionStorage.setItem('lq_y', String(window.scrollY || 0)); } catch (e) { }
      location.reload();
      return;
    }
    document.documentElement.setAttribute('lang', l === 'hans' ? 'zh-Hans' : 'zh-Hant');
    document.body.classList.remove('lang-en');
    applyLang(document.body);
  }

  /* 英文：把页面上的繁體中文原文换成英文 */
  function applyEN(root) {
    var map = enLookup();
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [];
    while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(function (n) {
      var p = n.parentNode;
      if (!p) return;
      var tag = p.nodeName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return;
      if (p.closest && p.closest('[data-noconv]')) return;
      var src = n.nodeValue;
      if (!src || !src.trim()) return;
      var v = enPick(map, src);
      if (v === undefined) return;
      n.nodeValue = v;
    });
    var els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
    [].forEach.call(els, function (el) {
      if (!el.__origAttr) el.__origAttr = {};
      ['placeholder', 'title', 'aria-label'].forEach(function (k) {
        var v = el.getAttribute(k);
        if (!v) return;
        if (el.__origAttr[k] === undefined) el.__origAttr[k] = v;
        var v2 = enPick(map, el.__origAttr[k]);
        if (v2 !== undefined) el.setAttribute(k, v2);
      });
    });
  }

  var ORIG = new WeakMap();
  function applyLang(root) {
    root = root || document.body;
    if (!root) return;
    if (isEN()) { applyEN(root); return; }
    var map = getLang() === 'hans' ? VARIANTS : RMAP;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [];
    while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(function (n) {
      var p = n.parentNode;
      if (!p) return;
      var tag = p.nodeName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return;
      if (p.closest && p.closest('[data-noconv]')) return;
      if (!ORIG.has(n)) ORIG.set(n, n.nodeValue);
      var src = ORIG.get(n);
      if (!src || !src.trim()) return;
      n.nodeValue = conv(src, map);
    });
    var els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
    [].forEach.call(els, function (el) {
      if (!el.__origAttr) el.__origAttr = {};
      ['placeholder', 'title', 'aria-label'].forEach(function (k) {
        var v = el.getAttribute(k);
        if (!v) return;
        if (el.__origAttr[k] === undefined) el.__origAttr[k] = v;
        el.setAttribute(k, conv(el.__origAttr[k], map));
      });
    });
  }

  /* 单条文案翻译（JS 里拼出来的字符串用它） */
  function T(s) {
    if (!isEN()) return s;
    var v = EN_UI[s];
    return v === undefined ? s : v;
  }
  window.LQ_T = T;

  function langSwitcher() {
    var box = document.querySelectorAll('.lang-switch');
    if (!box.length) return;
    var cur = getLang();
    [].forEach.call(box, function (el) {
      el.innerHTML = '<select aria-label="語言">' +
        '<option value="hant"' + (cur === 'hant' ? ' selected' : '') + '>繁體中文</option>' +
        '<option value="hans"' + (cur === 'hans' ? ' selected' : '') + '>简体中文</option>' +
        '<option value="en"' + (cur === 'en' ? ' selected' : '') + '>English</option>' +
        '</select>';
      el.querySelector('select').addEventListener('change', function () { setLang(this.value); });
    });
  }
  window.LQ_setLang = setLang;
  window.LQ_applyLang = applyLang;

  /* ---------- 简繁归一 + 中英关键词：搜索双向命中 ---------- */
  function norm(s) {
    s = (s || '').toLowerCase();
    var out = '', ch;
    for (var i = 0; i < s.length; i++) {
      ch = s.charAt(i);
      out += (VARIANTS[ch] || ch);
    }
    return out;
  }
  var CATNAME = {};
  (window.CATEGORIES || []).forEach(function (c) { CATNAME[c.id] = c.name || ''; });
  /* 站点级关键词：全站都是龙泉手工锻打刀剑，搜品牌/产地时应该能出全部商品 */
  var SITE_KEY = norm('龍泉 浙江麗水 ' + (C.SLOGAN || '')) + ' longquan';
  function keyOf(p) {
    if (p._k === undefined) {
      var spec = (p.specs || []).map(function (r) { return r[0] + r[1]; }).join(' ');
      p._k = norm([p.name, p.desc, p.tag, CATNAME[p.cat], spec].join(' ')) + ' ' + SITE_KEY;
      var e = enOf(p);
      if (e.k) p._k += ' ' + e.k;
    }
    return p._k;
  }

  /* ---------- 英文商品文案 ---------- */
  var ENP = window.LQ_EN_P || {};
  function enOf(p) { return (p && ENP[p.id]) || {}; }
  function pname(p) { return isEN() ? (enOf(p).t || p.name) : p.name; }
  function pdesc(p) { return isEN() ? (enOf(p).d || '') : (p.desc || ''); }
  function pspecs(p) {
    if (isEN()) {
      var sp = enOf(p).sp;
      if (sp && sp.length) return sp;
    }
    return p.specs || [];
  }
  function ptag(p) { return isEN() ? (enOf(p).g || '') : (p.tag || ''); }

  /* ---------- 币种切换器 ---------- */
  function curSwitcher() {
    var box = document.querySelectorAll('.cur-switch');
    [].forEach.call(box, function (el) {
      var cur = window.__CUR__;
      var list = isEN() ? CUR_EN : CUR_ZH;
      var html = '<select aria-label="' + T('幣種') + '">';
      list.forEach(function (c) {
        if (!RATES[c] && c !== 'CNY') return;
        var label = isEN() ? (NAME_EN[c] || c) : NAME[c];
        html += '<option value="' + c + '"' + (c === cur ? ' selected' : '') + '>' + label + ' ' + SYM[c] + '</option>';
      });
      html += '</select>';
      html += '<span class="cur-note">' + T('已按你的地區自動切換') + '</span>';
      el.innerHTML = html;
      el.querySelector('select').addEventListener('change', function () { setCur(this.value); });
    });
  }

  /* ---------- 联系方式 ---------- */
  function waMsg(p) {
    return encodeURIComponent(isEN()
      ? 'Hello, I would like to ask the price and availability of “' + pname(p) + '”.'
      : '你好，我想詢問「' + pname(p) + '」的價格與庫存');
  }
  function contactHTML(p, extra) {
    var k = C.CONTACT || {};
    var msg = waMsg(p || {});
    var wa = k.wa_link ? (k.wa_link + '?text=' + msg) : '#';
    var lWa = T('WhatsApp 詢價'), lLine = T('LINE：'), lWx = isEN() ? 'WeChat: ' : '微信：';
    return '<div class="cta-row' + (extra ? ' ' + extra : '') + '">' +
      '<a class="cta wa" href="' + wa + '" target="_blank" rel="noopener">' + lWa + '</a>' +
      '<a class="cta line" href="' + (k.line_link || '#') + '" target="_blank" rel="noopener">' + lLine + (k.line || '') + '</a>' +
      '<a class="cta wx" href="javascript:void(0)" data-copy="' + (k.wechat || '') + '">' + lWx + (k.wechat || '') + '</a>' +
      '</div>';
  }
  window.LQ_contact = contactHTML;

  /* ---------- 底部悬浮咨询卡 ---------- */
  function floatBar() {
    var k = C.CONTACT || {};
    if (!k.whatsapp && !k.line && !k.wechat) return;

    var tips;
    if (isEN() && Array.isArray(window.LQ_EN_DOCK) && window.LQ_EN_DOCK.length) {
      tips = window.LQ_EN_DOCK.slice();
    } else {
      tips = (Array.isArray(C.DOCK_TIPS) && C.DOCK_TIPS.length) ? C.DOCK_TIPS.slice()
        : [C.DOCK_TIP || '掌櫃在線 · <b>報個預算</b>，我幫你挑最合適的一把'];
    }

    var wxLabel = isEN() ? 'WeChat' : '微信';
    var btns = '';
    if (k.line_link) btns += '<a class="l" href="' + k.line_link + '" target="_blank" rel="noopener">' +
      '<span class="lb">LINE</span><span class="vl">' + k.line + '</span></a>';
    if (k.wa_link) btns += '<a class="w" href="' + k.wa_link + '" target="_blank" rel="noopener">' +
      '<span class="lb">WhatsApp</span><span class="vl">' + k.whatsapp + '</span></a>';
    if (k.wechat) btns += '<a class="x" href="javascript:void(0)" data-copy="' + k.wechat + '">' +
      '<span class="lb">' + wxLabel + '</span><span class="vl">' + k.wechat + '</span></a>';

    var d = document.createElement('div');
    d.className = 'dock';
    d.id = 'dock';
    d.innerHTML =
      '<div class="dock-in">' +
      '<div class="dock-tip">' +
      '<span class="dot"></span>' +
      '<span class="tx-wrap"><span class="tx">' + tips[0] + '</span></span>' +
      '<button class="x" type="button" aria-label="' + (isEN() ? 'Hide' : '收起') + '" onclick="LQ_dock(1)">✕</button>' +
      '</div>' +
      '<div class="dock-btns">' + btns + '</div>' +
      '</div>';
    document.body.appendChild(d);

    var peek = document.createElement('button');
    peek.className = 'peek';
    peek.type = 'button';
    peek.setAttribute('aria-label', isEN() ? 'Show contact options' : '展開聯絡方式');
    peek.setAttribute('onclick', 'LQ_dock(0)');
    peek.innerHTML = (isEN() && window.LQ_EN_PEEK) ? window.LQ_EN_PEEK : (C.DOCK_PEEK || '問價<br>最快');
    document.body.appendChild(peek);

    /* 文案轮播：淡出→换字→淡入 */
    if (tips.length > 1) {
      var txEl = d.querySelector('.dock-tip .tx');
      var i = 0, ms = Number(C.DOCK_TIP_MS) || 4200;
      setInterval(function () {
        if (d.classList.contains('hide')) return;
        if (document.hidden) return;
        txEl.classList.add('out');
        setTimeout(function () {
          i = (i + 1) % tips.length;
          txEl.innerHTML = tips[i];
          txEl.classList.remove('out');
        }, 320);
      }, ms);
    }
  }
  window.LQ_dock = function (hide) {
    var d = document.getElementById('dock');
    if (!d) return;
    if (hide) d.classList.add('hide'); else d.classList.remove('hide');
  };

  /* 复制微信号 */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-copy]') : null;
    if (!t) return;
    var v = t.getAttribute('data-copy');
    try {
      var ta = document.createElement('textarea');
      ta.value = v; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
    } catch (err) { }
    var lbl = t.querySelector ? t.querySelector('.vl') : null;
    if (lbl) {
      var oldL = lbl.textContent;
      lbl.textContent = T('已複製 ✓');
      setTimeout(function () { lbl.textContent = oldL; }, 1600);
      return;
    }
    var old = t.textContent;
    t.textContent = T('已複製：') + v;
    setTimeout(function () { t.textContent = old; }, 1800);
  }, false);

  /* ---------- 商品卡片 ---------- */
  /* 旧数据里已自带「熱銷/熱門/爆款」这类角标，就别再叠一个同样意思的徽章 */
  var HOT_WORDS = /熱銷|熱門|爆款|人氣/;

  function hotBadge(p) {
    var h = p.hot || 0;
    if (isEN()) {
      if (enOf(p).g) return '';                      // 英文标签本身已说明
      if (h >= 80) return '<span class="hot-badge hb-1">' + T('熱銷') + '</span>';
      if (h >= 68) return '<span class="hot-badge hb-2">' + T('人氣') + '</span>';
      return '';
    }
    if (p.tag && HOT_WORDS.test(p.tag)) return '';
    if (h >= 80) return '<span class="hot-badge hb-1">' + T('熱銷') + '</span>';
    if (h >= 68) return '<span class="hot-badge hb-2">' + T('人氣') + '</span>';
    return '';
  }

  function card(p) {
    var tag = ptag(p);
    var meta = isEN() ? (enOf(p).m || '') : '';
    return '<a class="card" href="product.html?id=' + p.id + '">' +
      '<div class="thumb">' + (tag ? '<span class="tag">' + tag + '</span>' : '') +
      imgTag(thumbOf(p.images && p.images[0] ? p.images[0] : 'assets/img/placeholder.svg'), pname(p)) +
      '</div>' +
      '<div class="info"><div class="nm">' + pname(p) + '</div>' +
      (meta ? '<div class="meta">' + meta + '</div>' : '') +
      '<div class="prow">' + priceHTML(p.price_base) + hotBadge(p) + '</div>' +
      '<span class="more">' + T('查看詳情 >') + '</span></div>' +
      '</a>';
  }

  /* ---------- 排序：推荐序 + 同类打散 ----------
     list 已按热度降序。同一分类连续出现超过 maxRun 个就往后换一款，
     免得首页整屏都是同一种器型，看起来像只有一个品类。 */
  function diversify(list, maxRun) {
    var out = [], pool = list.slice();
    while (pool.length) {
      var runCat = null, runLen = 0;
      if (out.length) {
        runCat = out[out.length - 1].cat;
        for (var i = out.length - 1; i >= 0 && out[i].cat === runCat; i--) runLen++;
      }
      var pick = 0;
      if (runLen >= maxRun) {
        for (var j = 0; j < pool.length; j++) {
          if (pool[j].cat !== runCat) { pick = j; break; }
        }
      }
      out.push(pool.splice(pick, 1)[0]);
    }
    return out;
  }

  function byHot(a, b) { return (b.hot || 0) - (a.hot || 0); }

  function setCount(n) {
    var box = document.querySelector('.toolbar .cnt');
    if (isEN()) {
      if (box) box.innerHTML = '<b id="count">' + n + '</b> items';
      return;
    }
    var b = document.getElementById('count');
    if (b) b.textContent = n;
  }

  /* ---------- 列表页 ---------- */
  function renderList() {
    var wrap = document.getElementById('grid');
    if (!wrap) return;
    var cat = document.getElementById('cat');
    var q = document.getElementById('q');
    var sort = document.getElementById('sort');

    function apply() {
      var c = cat ? cat.value : 'all';
      var kw = (q && q.value || '').trim();
      var list = window.PRODUCTS.slice();
      if (c && c !== 'all') list = list.filter(function (p) { return p.cat === c; });
      if (kw) {
        var base = list;
        var toks = norm(kw).split(/[\s,，、\/]+/).filter(Boolean);
        var hit = base.filter(function (p) {
          var k = keyOf(p);
          for (var i = 0; i < toks.length; i++) if (k.indexOf(toks[i]) < 0) return false;
          return true;
        });
        // 严格匹配不到时，放宽成「每个字都出现」再试一次
        if (!hit.length) {
          var cs = norm(kw).replace(/[\s,，、\/]+/g, '').split('');
          if (cs.length > 1) {
            hit = base.filter(function (p) {
              var k = keyOf(p);
              for (var i = 0; i < cs.length; i++) if (k.indexOf(cs[i]) < 0) return false;
              return true;
            });
          }
        }
        list = hit;
        if (!list.length) {
          wrap.innerHTML = '<div class="empty">' + (isEN()
            ? 'Nothing found for “' + kw + '”. Try a shorter keyword (e.g. han sword, katana, pattern steel) or message us and ask.'
            : '找不到「' + kw + '」，換個短一點的關鍵字試試（例如「漢劍」「唐刀」「花紋鋼」），或直接加我們問現貨。') + '</div>';
          setCount(0);
          return;
        }
      }
      var mode = sort ? sort.value : '';
      if (mode === 'asc') list.sort(function (a, b) { return a.price_base - b.price_base; });
      else if (mode === 'desc') list.sort(function (a, b) { return b.price_base - a.price_base; });
      else if (mode === 'hot') list.sort(byHot);
      else {
        list.sort(byHot);
        // 浏览时才打散品类；搜索是用户明确在找某样东西，严格按热度排即可
        if (!kw) list = diversify(list, 2);
      }
      wrap.innerHTML = list.length ? list.map(card).join('') : '<div class="empty">' + T('暫無符合的商品') + '</div>';
      setCount(list.length);
      applyLang(wrap);
    }

    if (cat) {
      window.CATEGORIES.forEach(function (c) {
        var o = document.createElement('option');
        o.value = c.id;
        o.textContent = isEN() ? ((window.LQ_EN_CAT || {})[c.id] || c.name) : c.name;
        cat.appendChild(o);
      });
      // 支持 index.html?cat=xxx 直接进入分类
      var qc = (location.search.match(/[?&]cat=([^&]+)/) || [])[1];
      if (qc) cat.value = qc;
      cat.addEventListener('change', apply);
    }
    if (q) q.addEventListener('input', apply);
    if (sort) sort.addEventListener('change', apply);
    apply();
  }

  /* ---------- 详情页 ---------- */
  function renderDetail() {
    var wrap = document.getElementById('detail');
    if (!wrap) return;
    var id = (location.search.match(/[?&]id=([^&]+)/) || [])[1];
    var p = window.PRODUCTS.filter(function (x) { return x.id === id; })[0] || window.PRODUCTS[0];
    var nm = pname(p);
    document.title = nm + ' - ' + (isEN() ? (window.LQ_EN['龍泉劍舖'] || '') : (C.BRAND || ''));

    var imgs = (p.images && p.images.length ? p.images : ['assets/img/placeholder.svg']);
    var gallery = imgs.map(function (s) { return '<div class="g-item">' + imgTag(s, nm, false) + '</div>'; }).join('');
    var nav = imgs.length > 1 ? '<button class="g-nav prev" type="button" aria-label="' + T('上一張') + '">&#8249;</button><button class="g-nav next" type="button" aria-label="' + T('下一張') + '">&#8250;</button>' : '';
    var dots = imgs.length > 1 ? '<div class="dots">' + imgs.map(function (_, i) { return '<span class="' + (i === 0 ? 'on' : '') + '"></span>'; }).join('') + '</div>' : '';

    var specs = pspecs(p).map(function (r) {
      return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>';
    }).join('');

    var detailImgs = (p.detail_imgs || []).map(function (s) { return imgTag(s, nm); }).join('');

    var policy = (isEN() && window.LQ_EN_POLICY ? window.LQ_EN_POLICY : (C.POLICY || []))
      .map(function (t) { return '<li>' + t + '</li>'; }).join('');

    var orig = isEN()
      ? '<div class="d-orig"><span>' + (p.tag ? ptag(p) + ' · ' : '') + 'Item ' + p.id + '</span>' +
        '<span class="d-orig-zh" data-noconv>' + p.name + '</span></div>'
      : '';

    wrap.innerHTML =
      '<div class="d-top">' +
      '<div class="d-gal"><div class="g-main"><div class="g-track">' + gallery + '</div>' + nav + '</div>' + dots + '</div>' +
      '<div class="d-info">' +
      '<h1>' + nm + '</h1>' +
      orig +
      priceHTML(p.price_base, 'big') +
      '<p class="d-desc">' + pdesc(p) + '</p>' +
      contactHTML(p, 'big-cta') +
      '<ul class="policy">' + policy + '</ul>' +
      '<div class="d-note">' + T('價格已按你所在地區自動換算成當地貨幣，為暫定參考價。下單前請先加我們確認庫存與最終報價。') + '</div>' +
      '</div></div>' +
      (specs ? '<div class="d-sec"><h2>' + T('商品規格') + '</h2><table class="spec">' + specs + '</table></div>' : '') +
      (detailImgs
        ? '<div class="d-sec"><h2>' + T('商品詳情') + '</h2><div class="d-imgs">' + detailImgs + '</div></div>'
        : '<div class="d-sec shot-sec"><h2>' + T('這款的實拍細節') + '</h2>' +
          '<p>' + T('刃口有沒有砂眼、裝具是純銅還是合金、鞘口的魚皮紋理、握把纏得緊不緊——這些照片我們都存著，一張張發給你看，看清楚了再決定。') + '</p>' +
          '<p class="shot-tip">' + T('也可以指定角度現拍：想讓刀刃對著光轉一圈、想看護手背面、想比對兩款的厚薄，跟我們說就行。出貨前拍給你看，不滿意直接不出。') + '</p>' +
          '</div>') +
      '<div class="d-sec cta-sec"><h2>' + T('想問價格 / 看實拍影片？') + '</h2>' +
      '<p>' + T('直接加我們最快，告訴我型號就能報當地貨幣價、安排出貨。') + '</p>' +
      contactHTML(p, 'big-cta') + '</div>';

    // 图集切换：手指左右滑动 / 鼠标拖动 / 点小圆点 / 左右箭头
    var main = wrap.querySelector('.g-main');
    var track = wrap.querySelector('.g-track');
    var items = wrap.querySelectorAll('.g-item');
    var dts = wrap.querySelectorAll('.dots span');
    var n = items.length, idx = 0;

    function go(i, instant) {
      if (i < 0) i = 0;
      if (i > n - 1) i = n - 1;
      idx = i;
      if (instant) track.style.transition = 'none';
      else track.style.transition = '';
      track.style.transform = 'translate3d(' + (-i * 100) + '%,0,0)';
      [].forEach.call(dts, function (d, k) { d.classList.toggle('on', k === i); });
      if (instant) { void track.offsetHeight; track.style.transition = ''; }
    }
    if (n > 1) {
      [].forEach.call(dts, function (d, i) { d.addEventListener('click', function () { go(i); }); });
      var pv = wrap.querySelector('.g-nav.prev'), nx = wrap.querySelector('.g-nav.next');
      if (pv) pv.addEventListener('click', function () { go(idx - 1); });
      if (nx) nx.addEventListener('click', function () { go(idx + 1); });

      var dragging = false, axis = null, startX = 0, startY = 0, dx = 0, w = 1;
      function down(e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        dragging = true; axis = null; dx = 0;
        startX = e.clientX; startY = e.clientY;
        w = main.clientWidth || 1;
        track.classList.add('dragging');
        try { main.setPointerCapture(e.pointerId); } catch (err) { }
      }
      function move(e) {
        if (!dragging) return;
        var mx = e.clientX - startX, my = e.clientY - startY;
        if (axis === null) {
          if (Math.abs(mx) < 6 && Math.abs(my) < 6) return;
          axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
          if (axis === 'y') { dragging = false; track.classList.remove('dragging'); go(idx); return; }
        }
        dx = mx;
        var damp = ((idx === 0 && mx > 0) || (idx === n - 1 && mx < 0)) ? 0.32 : 1;
        track.style.transform = 'translate3d(' + (-idx * 100 + (mx / w) * 100 * damp) + '%,0,0)';
        if (e.cancelable) e.preventDefault();
      }
      function up() {
        if (!dragging) return;
        dragging = false;
        track.classList.remove('dragging');
        var th = Math.min(60, w * 0.16);
        if (dx <= -th) go(idx + 1);
        else if (dx >= th) go(idx - 1);
        else go(idx);
        dx = 0;
      }
      main.addEventListener('pointerdown', down);
      main.addEventListener('pointermove', move);
      main.addEventListener('pointerup', up);
      main.addEventListener('pointercancel', up);
      main.addEventListener('pointerleave', up);
      main.addEventListener('dragstart', function (e) { e.preventDefault(); });
    }
    go(0, true);
    applyLang(wrap);
  }

  /* ---------- 启动 ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    window.__CUR__ = getCur();
    var lang = getLang();
    document.documentElement.setAttribute('lang', lang === 'en' ? 'en' : (lang === 'hans' ? 'zh-Hans' : 'zh-Hant'));
    if (lang === 'en') document.body.classList.add('lang-en');

    // 顶部品牌
    var bs = document.querySelectorAll('.brand-name');
    [].forEach.call(bs, function (e) { e.textContent = (isEN() ? (window.LQ_EN['龍泉劍舖'] || '') : (C.BRAND || '')); });
    var ss = document.querySelectorAll('.brand-slogan');
    [].forEach.call(ss, function (e) { e.textContent = (isEN() ? (window.LQ_EN['手工鍛打 · 十八般兵器'] || '') : (C.SLOGAN || '')); });
    var ct = document.querySelectorAll('.contact-val');
    [].forEach.call(ct, function (e) {
      var k = e.getAttribute('data-k');
      if (C.CONTACT && C.CONTACT[k]) e.textContent = C.CONTACT[k];
    });

    if (isEN()) {
      var t = window.LQ_EN['龍泉劍舖'] + ' · ' + window.LQ_EN['手工鍛打 · 收藏級刀劍'];
      if (document.getElementById('grid')) document.title = t;
    }

    curSwitcher();
    langSwitcher();
    renderList();
    renderDetail();
    floatBar();
    applyLang(document.body);   // 静态文案（首屏/页脚/政策）也跟着切

    // 中英切换后回到原来的滚动位置
    try {
      var y = sessionStorage.getItem('lq_y');
      if (y) { sessionStorage.removeItem('lq_y'); window.scrollTo(0, Number(y) || 0); }
    } catch (e) { }

    ipDetect();
  });
})();
