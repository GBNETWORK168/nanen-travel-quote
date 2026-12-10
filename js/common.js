/* 旅平險三方案報價 — 共用函式（計算、格式化、分享連結編解碼、方案卡片渲染）
 * 純前端、無需建置。index.html 與 editor.html 共用。
 */
(function (global) {
  'use strict';

  /* ---------- 品牌（客戶頁頁首、總表圖）：系統名稱；不含「內部使用」標記 ---------- */
  var BRAND = {
    slogan: '台南最大心，服務最用心',
    title: '旅平險組合方案試算報價系統'
  };
  function renderBrand(prefix) {
    prefix = prefix || 'brand';
    return '<div class="' + prefix + '-bar">' +
      '<div class="' + prefix + '-text">' +
      '<div class="' + prefix + '-title">' + BRAND.title + '</div></div></div>';
  }

  var LIFE_PRODUCT = 'Go安行旅平險';
  var PROPERTY_PRODUCT = '富邦產險 新快樂旅綜+';
  // 人壽 OH1 各項比例（Go安行 DM）：住院 100%、門診每日 3%、急診每日 6%（再乘以地區調整比例）
  var LIFE_OH1_RATIO = { hospital: 1, outpatient: 0.03, er: 0.06 };
  // 產險 新快樂旅綜+：門診 = 住院保額 2%、急診 = 5%
  var PROP_RATIO = { outpatient: 0.02, er: 0.05 };
  var REGION_OPTIONS = [
    { pct: 100, label: '其他地區（100%）' },
    { pct: 200, label: '日本、歐洲、紐澳、南韓（200%）' },
    { pct: 350, label: '美國、加拿大（350%）' }
  ];

  /** 目的地關鍵字比對（中文子字串；英文忽略大小寫） */
  function textHasKeyword(dest, list) {
    var t = String(dest || '').trim();
    if (!t) return false;
    var low = t.toLowerCase();
    for (var i = 0; i < list.length; i++) {
      var k = list[i];
      if (!k) continue;
      if (/[a-z]/i.test(k)) {
        if (low.indexOf(k.toLowerCase()) >= 0) return true;
      } else if (t.indexOf(k) >= 0) return true;
    }
    return false;
  }

  // Go安行 DM 註3：美加 350%；日本／歐洲／紐澳／南韓 200%（含城市與非申根歐洲：英國／愛爾蘭／賽普勒斯）
  var REGION_350 = [
    '美國', '美国', 'usa', 'u.s.a', 'u.s.', 'united states', 'america',
    '加拿大', 'canada', '美加',
    '夏威夷', 'hawaii', '關島', '关岛', 'guam', '阿拉斯加', 'alaska',
    '紐約', '纽约', 'new york', '洛杉磯', '洛杉矶', 'los angeles',
    '舊金山', '旧金山', 'san francisco', '拉斯維加斯', '拉斯维加斯', 'las vegas',
    '西雅圖', '西雅图', 'seattle', '芝加哥', 'chicago', '波士頓', '波士顿', 'boston',
    '邁阿密', '迈阿密', 'miami', '奧蘭多', '奥兰多', 'orlando',
    '華盛頓', '华盛顿', 'washington dc', 'washington, d.c',
    '聖地牙哥', '圣地亚哥', 'san diego', '休士頓', '休斯顿', 'houston', '達拉斯', 'dallas',
    '溫哥華', '温哥华', 'vancouver', '多倫多', 'toronto', '蒙特婁', '蒙特利尔', 'montreal', 'ottawa', '渥太華', '渥太华'
  ];
  var REGION_200 = [
    // 泛稱
    '日本', 'japan', '歐洲', '欧洲', 'europe', '歐陸', '申根', 'schengen', '北歐', '北欧', 'nordic', 'scandinavia',
    '紐澳', '大洋洲', 'oceania',
    // 日本城市
    '東京', '东京', 'tokyo', '大阪', 'osaka', '京都', 'kyoto', '北海道', 'hokkaido',
    '沖繩', '冲绳', 'okinawa', '名古屋', 'nagoya', '福岡', '福冈', 'fukuoka',
    '札幌', 'sapporo', '神戶', '神戸', 'kobe', '橫濱', '横滨', 'yokohama', '奈良', 'nara',
    // 南韓
    '韓國', '韩国', '南韓', '南韩', 'korea', '首爾', '首尔', 'seoul', '釜山', 'busan', '濟州', '济州', 'jeju',
    // 紐澳
    '紐西蘭', '新西兰', 'new zealand', '澳洲', '澳大利亞', '澳大利亚', 'australia',
    '奧克蘭', '奥克兰', 'auckland', '基督城', 'christchurch', '惠靈頓', '惠灵顿', 'wellington',
    '雪梨', '悉尼', 'sydney', '墨爾本', '墨尔本', 'melbourne', '布里斯本', 'brisbane',
    '柏斯', 'perth', '黃金海岸', 'gold coast', '坎培拉', 'canberra',
    // 歐洲國家（申根＋非申根英國／愛爾蘭／賽普勒斯 — DM「歐洲」皆 200%）
    '法國', '法国', '法蘭西', 'france',
    '德國', '德国', 'germany', 'deutschland',
    '義大利', '意大利', 'italy', 'italia',
    '西班牙', 'spain', 'espana', 'españa',
    '葡萄牙', 'portugal',
    '荷蘭', '荷兰', 'netherlands', 'holland',
    '比利時', '比利时', 'belgium',
    '盧森堡', '卢森堡', 'luxembourg',
    '瑞士', 'switzerland', 'swiss',
    '奧地利', '奥地利', 'austria',
    '捷克', 'czech',
    '匈牙利', 'hungary',
    '波蘭', '波兰', 'poland',
    '斯洛伐克', 'slovakia',
    '斯洛維尼亞', '斯洛文尼亞', 'slovenia',
    '克羅埃西亞', '克羅地亞', '克罗地亚', 'croatia',
    '希臘', '希腊', 'greece',
    '丹麥', '丹麦', 'denmark',
    '瑞典', 'sweden',
    '挪威', 'norway',
    '芬蘭', '芬兰', 'finland',
    '冰島', '冰岛', 'iceland',
    '愛沙尼亞', '爱沙尼亚', 'estonia',
    '拉脫維亞', '拉脱维亚', 'latvia',
    '立陶宛', 'lithuania',
    '馬爾他', '马耳他', 'malta',
    '列支敦斯登', '列支敦士登', 'liechtenstein',
    '保加利亞', '保加利亚', 'bulgaria',
    '羅馬尼亞', '罗马尼亚', 'romania',
    '安道爾', '安道尔', 'andorra',
    '摩納哥', '摩纳哥', 'monaco',
    '聖馬利諾', '圣马力诺', 'san marino',
    '教廷', '梵蒂岡', '梵蒂冈', 'vatican', 'holy see',
    '英國', '英国', '英格蘭', '英格兰', '蘇格蘭', '苏格兰', '威爾士', '威爾斯',
    'uk', 'u.k.', 'united kingdom', 'england', 'scotland', 'wales', 'britain', 'british',
    '愛爾蘭', '爱尔兰', 'ireland',
    '賽普勒斯', '塞浦路斯', 'cyprus',
    // 歐洲熱門城市
    '巴黎', 'paris', '羅馬', '罗马', 'rome', '米蘭', '米兰', 'milan',
    '威尼斯', 'venice', '佛羅倫斯', '佛罗伦萨', 'florence', 'firenze',
    '巴塞隆納', '巴塞罗那', 'barcelona', '馬德里', '马德里', 'madrid',
    '阿姆斯特丹', 'amsterdam', '布拉格', 'prague',
    '維也納', '维也纳', 'vienna', '慕尼黑', 'munich', 'münchen',
    '柏林', 'berlin', '蘇黎世', '苏黎世', 'zurich', 'zürich',
    '日內瓦', '日内瓦', 'geneva', '布達佩斯', '布达佩斯', 'budapest',
    '里斯本', 'lisbon', '雅典', 'athens',
    '斯德哥爾摩', '斯德哥尔摩', 'stockholm', '奧斯陸', '奥斯陆', 'oslo',
    '赫爾辛基', 'helsinki', '哥本哈根', 'copenhagen',
    '布魯塞爾', '布鲁塞尔', 'brussels', '法蘭克福', '法兰克福', 'frankfurt',
    '漢堡', 'hamburg', '科隆', 'cologne', 'köln', '尼斯', 'nice', '里昂', 'lyon',
    '塞維亞', '塞维利亚', 'seville', '瓦倫西亞', 'valencia', '波爾圖', 'porto',
    '札格雷布', '萨格勒布', 'zagreb', '盧布爾雅那', 'ljubljana',
    '塔林', 'tallinn', '里加', 'riga', '維爾紐斯', 'vilnius',
    '倫敦', '伦敦', 'london', '都柏林', 'dublin', '愛丁堡', '爱丁堡', 'edinburgh',
    '曼徹斯特', '曼彻斯特', 'manchester', '雷克雅維克', '雷克雅未克', 'reykjavik',
    '尼古西亞', '尼科西亞', 'nicosia'
  ];

  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/,/g, ''));
    return isFinite(n) ? n : 0;
  }
  function isSet(v) { return v !== null && v !== undefined && v !== ''; }
  function comma(n) { return Math.round(n).toLocaleString('en-US'); }

  /** 金額格式：≥10萬且整萬 → 「X萬」，其餘 → 「X,XXX元」 */
  function fmtYuan(y) {
    y = Math.round(num(y));
    if (y >= 100000 && y % 10000 === 0) return comma(y / 10000) + '萬';
    return comma(y) + '元';
  }
  /** 括號內簡式（不帶「元」） */
  function fmtShort(y) {
    y = Math.round(num(y));
    if (y >= 100000 && y % 10000 === 0) return comma(y / 10000) + '萬';
    return comma(y);
  }

  /** 人壽 OH1 住院／門診／急診地區限額比例（DM 註3） */
  function guessRegionPct(dest) {
    if (textHasKeyword(dest, REGION_350)) return 350;
    if (textHasKeyword(dest, REGION_200)) return 200;
    return 100;
  }

  /* ---------- 年齡（足歲）→ GPTA 年齡帶／人壽 AT1 上限（Go安行 DM：(Q)AT1保險金額與年齡限制） ---------- */
  // 66 歲以上保費與 18～65 相同（陳銘旭確認 2026-10-06），僅 AT1 上限不同
  var AGE_BANDS = [
    { band: 'under15', min: 0, max: 14, label: '未滿15足歲', at1Max: 0, child: true, lifeRates: 'u15' },
    { band: '15-17', min: 15, max: 17, label: '15足歲～17歲', at1Max: 600, lifeRates: 'adult' },
    { band: '18-65', min: 18, max: 65, label: '18～65歲', at1Max: 2000, lifeRates: 'adult' },
    { band: '66-70', min: 66, max: 70, label: '66～70歲', at1Max: 1000, lifeRates: 'adult' },
    { band: '71-75', min: 71, max: 75, label: '71～75歲', at1Max: 500, lifeRates: 'adult' },
    { band: '76-80', min: 76, max: 80, label: '76～80歲', at1Max: 300, lifeRates: 'adult' },
    { band: '81-100', min: 81, max: 100, label: '81～100歲', at1Max: 100, lifeRates: 'adult' }
  ];
  var CHILD_MRC_WAN = 60;          // 未滿15足歲 國外套裝：(Q)MRC 定額 60萬（兒童主約・傷害醫療每一事故最高）
  var CHILD_OH1_OPTIONS = [60, 120]; // 未滿15足歲 OH1：60萬（國外旅遊適用）或 120萬（醫療加值）
  /** 年齡（足歲）→ {set, valid, age, band, label, at1Max, child, lifeRates, error} */
  function ageInfo(age) {
    if (age === null || age === undefined || String(age).trim() === '') {
      return { set: false, valid: false, error: '請先輸入被保險人年齡（足歲），才能產生報價' };
    }
    var n = Number(age);
    if (!isFinite(n) || n < 0 || Math.floor(n) !== n) {
      return { set: true, valid: false, error: '年齡請輸入 0～100 的整數（足歲）' };
    }
    if (n > 100) return { set: true, valid: false, error: '年齡超過 100 歲，人壽（Go安行最高 100 歲）無法投保，請確認年齡' };
    for (var i = 0; i < AGE_BANDS.length; i++) {
      var b = AGE_BANDS[i];
      if (n >= b.min && n <= b.max) {
        return { set: true, valid: true, age: n, band: b.band, label: b.label, at1Max: b.at1Max, child: !!b.child, lifeRates: b.lifeRates };
      }
    }
    return { set: true, valid: false, error: '年齡無效' };
  }
  /** 是否未滿15足歲（優先看 age；舊稿無 age 時才看 ageBand） */
  function isChildQuote(q) {
    var a = ageInfo(q && q.age);
    if (a.valid) return a.child;
    return !!(q && q.ageBand === 'under15');
  }
  function childOh1Wan(life) {
    return Number(life && life.childOh1Wan) === 120 ? 120 : 60;
  }

  /** 人壽旅遊地區：亞洲14國才可附 OAA。
   *  目的地文字判斷為非亞洲14國時一律 other（舊資料殘留 asia14 也一樣）；否則用報價上的 lifeRegion，再不然猜目的地。 */
  function lifeRegionOf(quote) {
    if (global.LIFE_RATES && LIFE_RATES.resolveLifeRegion) return LIFE_RATES.resolveLifeRegion(quote);
    if (quote && (quote.lifeRegion === 'asia14' || quote.lifeRegion === 'other')) return quote.lifeRegion;
    if (global.LIFE_RATES && LIFE_RATES.guessLifeRegion) return LIFE_RATES.guessLifeRegion(quote && quote.destination);
    return quote && quote.lifeRegion ? quote.lifeRegion : '';
  }
  /** 實際是否含 OAA：非亞洲14國一律不含，不論資料裡的勾選。 */
  function effectiveOaa(quote, life) {
    if (!(life && life.oaa)) return false;
    return lifeRegionOf(quote) !== 'other';
  }

  /** 計算單一方案所有顯示用數值（單位：元） */
  function computePlan(plan, quote) {
    var life = plan.life || {};
    var prop = plan.property || {};
    var region = num(quote.lifeRegionPct || 100) / 100;
    var child = isChildQuote(quote);
    var L = { enabled: !!life.enabled, child: false, mrc: 0 };
    if (L.enabled && child) {
      // 未滿15足歲：無 AT1、無 MR；主約 MRC 60萬（傷害醫療）＋OH1 60/120萬；OAA 僅亞洲14國可投保
      L.child = true;
      L.at1 = 0; L.mr = 0;
      L.mrc = CHILD_MRC_WAN * 10000;
      L.oh1 = childOh1Wan(life) * 10000;
      L.hospital = isSet(life.hospitalYuan) ? num(life.hospitalYuan) : L.oh1 * LIFE_OH1_RATIO.hospital * region;
      L.outpatient = isSet(life.outpatientYuan) ? num(life.outpatientYuan) : L.oh1 * LIFE_OH1_RATIO.outpatient * region;
      L.er = isSet(life.erYuan) ? num(life.erYuan) : L.oh1 * LIFE_OH1_RATIO.er * region;
      L.oaa = effectiveOaa(quote, life);
      L.premium = num(life.premium);
    } else if (L.enabled) {
      L.at1 = num(life.at1Wan) * 10000;
      L.oh1 = (isSet(life.oh1Wan) ? num(life.oh1Wan) : num(life.at1Wan) * 0.1) * 10000;
      L.mr = (isSet(life.mrWan) ? num(life.mrWan) : num(life.at1Wan) * 0.1) * 10000;
      L.hospital = isSet(life.hospitalYuan) ? num(life.hospitalYuan) : L.oh1 * LIFE_OH1_RATIO.hospital * region;
      L.outpatient = isSet(life.outpatientYuan) ? num(life.outpatientYuan) : L.oh1 * LIFE_OH1_RATIO.outpatient * region;
      L.er = isSet(life.erYuan) ? num(life.erYuan) : L.oh1 * LIFE_OH1_RATIO.er * region;
      L.oaa = effectiveOaa(quote, life);
      L.premium = num(life.premium);
    } else {
      L.at1 = L.oh1 = L.mr = L.hospital = L.outpatient = L.er = L.premium = 0; L.oaa = false;
    }
    // 舊分享連結：存的人壽保費若剛好是「含 OAA 表價」，但本地區／本方案不含 OAA → 顯示扣掉 OAA 天數費用後的金額
    // （只在存值＝含 OAA 表價時才扣；已扣過或手填的其他金額不動，也不改寫原資料）
    if (L.enabled && isSet(life.premium) && global.LIFE_RATES && LIFE_RATES.lookupLifePremium) {
      try {
        var lk = LIFE_RATES.lookupLifePremium(quote, plan);
        if (lk && lk.found && lk.oaa === false && lk.oaaFee > 0 && num(life.premium) === lk.premium + lk.oaaFee) {
          L.premium = lk.premium;
          L.oaaStripped = lk.oaaFee;
        }
      } catch (e) {}
    }
    var P = { enabled: prop.enabled !== false };
    // 產險 DM：「※針對未滿15足歲之被保險人，本保險契約無提供意外死亡之喪葬費用保險金。」兒童方案身故及失能為「-」
    P.death = child ? 0 : num(prop.deathWan) * 10000;
    P.hospital = num(prop.hospitalWan) * 10000;
    P.outpatient = isSet(prop.outpatientYuan) ? num(prop.outpatientYuan) : P.hospital * PROP_RATIO.outpatient;
    P.er = isSet(prop.erYuan) ? num(prop.erYuan) : P.hospital * PROP_RATIO.er;
    P.accidentMedical = num(prop.accidentMedicalWan) * 10000;
    P.premium = num(prop.premium);
    if (!P.enabled) { P.death = P.hospital = P.outpatient = P.er = P.accidentMedical = P.premium = 0; }
    return {
      life: L, prop: P, child: child,
      lifePremiumMissing: L.enabled && !isSet(life.premium),
      lifeOverCap: L.enabled && !child && (function () { var a = ageInfo(quote.age); return a.valid && num(life.at1Wan) > a.at1Max; })(),
      death: L.at1 + P.death,
      hospital: L.hospital + P.hospital,
      outpatient: L.outpatient + P.outpatient,
      er: L.er + P.er,
      accidentMedical: L.mr + L.mrc + P.accidentMedical,
      premium: L.premium + P.premium
    };
  }

  /* ---------- 日期（只用年月日，避免時區／UTC 字串解析造成少算一天） ---------- */
  var WD = ['日', '一', '二', '三', '四', '五', '六'];
  /** 解析 YYYY-MM-DD → {y,m,d}；不使用 new Date('YYYY-MM-DD')（那會當 UTC 午夜） */
  function parseDateParts(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return { y: y, m: mo, d: d };
  }
  /** 供顯示用的本地 Date（僅取年月日欄位） */
  function parseDate(s) {
    var p = parseDateParts(s);
    if (!p) return null;
    return new Date(p.y, p.m - 1, p.d);
  }
  function fmtDate(s, mode) {
    var p = parseDateParts(s);
    if (!p) return s || '';
    var dt = new Date(p.y, p.m - 1, p.d);
    var y = mode === 'ad' ? p.y : p.y - 1911;
    return y + '/' + p.m + '/' + p.d + '（' + WD[dt.getDay()] + '）';
  }
  /**
   * 投保／旅遊天數：滿24小時算一天（出發→回程日期時間，回程時間＝出發時間；同日算 1 天）。
   * 例：10/13～10/19 = 6；10/13～10/20 = 7；同一天 = 1。
   * 用 Date.UTC(y,m-1,d) 做日差，不受瀏覽器時區／DST 影響。
   */
  function daysInclusive(a, b, q) {
    var p1 = parseDateParts(a), p2 = parseDateParts(b);
    if (!p1 || !p2) return null;
    var t1 = Date.UTC(p1.y, p1.m - 1, p1.d);
    var t2 = Date.UTC(p2.y, p2.m - 1, p2.d);
    if (t2 < t1) return null;
    // 滿24小時算一天：出發日期時間 → 回程日期時間（回程時間＝出發時間）；有餘數無條件進位；同日最少 1 天
    var tm = tripTime(q || {}), mins = tm ? (+tm.slice(0, 2)) * 60 + (+tm.slice(3)) : 0;
    var ms = (t2 + mins * 60000) - (t1 + mins * 60000);
    return Math.max(1, Math.ceil(ms / 86400000));
  }

  /* ---------- 分享連結編解碼（JSON → deflate → base64url，放在 #q=） ---------- */
  function b64urlFromBytes(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function bytesFromB64url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function stripForShare(q) {
    var c = JSON.parse(JSON.stringify(q));
    delete c._sampleSource;
    return c;
  }
  function encodeQuote(q) {
    var json = JSON.stringify(stripForShare(q));
    var bytes = new TextEncoder().encode(json);
    if (global.pako) return 'q=' + b64urlFromBytes(global.pako.deflateRaw(bytes, { level: 9 }));
    return 'j=' + b64urlFromBytes(bytes);
  }
  function decodeHash(hash) {
    hash = String(hash || '').replace(/^#/, '');
    var params = {};
    hash.split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i > 0) params[kv.slice(0, i)] = kv.slice(i + 1);
    });
    var bytes;
    if (params.q) {
      if (!global.pako) throw new Error('缺少解壓縮元件（js/vendor/pako.min.js）');
      bytes = global.pako.inflateRaw(bytesFromB64url(params.q));
    } else if (params.j) {
      bytes = bytesFromB64url(params.j);
    } else {
      return null;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function shareUrl(q, base) {
    // 以目前頁面所在資料夾為基準（線上編輯器 → 線上 index.html），不寫死網域
    var u = new URL(base || 'index.html', location.href);
    u.search = ''; u.hash = '';
    return u.href + '#' + encodeQuote(q);
  }

  /* ---------- 渲染 ---------- */
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /** 保額來源（只列有投保的一方）：（人壽 X＋產險 Y）／（人壽 X）／（產險 Y） */
  function covSource(lifeOn, lifeTxt, propOn, propTxt) {
    var parts = [];
    if (lifeOn) parts.push('人壽 ' + lifeTxt);
    if (propOn) parts.push('產險 ' + propTxt);
    return parts.join('＋');
  }
  function bracket(lifeOn, lifeTxt, propTxt, propOn) {
    var s = covSource(lifeOn, lifeTxt, propOn !== false, propTxt);
    return s ? '（' + s + '）' : '';
  }
  /** 保費列文字（卡片／總表圖／編輯器共用）：只列有投保的一方，不寫「不投保」 */
  function premiumParts(c) {
    var lifeOn = !!c.life.enabled, propOn = !!c.prop.enabled;
    var lifeTxt = !lifeOn ? ''
      : (c.lifePremiumMissing ? (c.lifeOverCap ? 'AT1 超過年齡上限' : '需另行試算') : comma(c.life.premium));
    var propTxt = propOn ? comma(c.prop.premium) : '';
    return { life: lifeTxt, prop: propTxt, total: comma(c.premium), missing: !!c.lifePremiumMissing,
      lifeOn: lifeOn, propOn: propOn,
      lifeNum: !lifeOn || c.lifePremiumMissing ? null : c.life.premium, propNum: propOn ? c.prop.premium : null };
  }
  /**
   * 保費列顯示（卡片／總表／編輯預覽共用）。
   * 單邊 →「產 1,234 元」／「壽 1,234 元」；雙邊 →「壽 X ＋ 產 Y ＝ Z 元」。
   * opts: { html:bool, lifeBadge:str, propBadge:str, totalTag:str, missingNote:str }
   *   totalTag 預設 'span.prem-total'（html）或 'b'；missingNote 預設「（人壽保費另計）」
   */
  function premiumFormula(pp, opts) {
    opts = opts || {};
    var html = !!opts.html;
    var lb = opts.lifeBadge || '', pb = opts.propBadge || '';
    function wrap(t) { return html ? ('<b>' + t + '</b>') : t; }
    var bits = [];
    if (pp.lifeOn) bits.push(lb + '壽 ' + wrap(pp.life));
    if (pp.propOn) bits.push(pb + '產 ' + wrap(pp.prop));
    var body = bits.join(' ＋ ');
    if (!body) return '';
    if (pp.missing) {
      return body + (pp.lifeOn ? (opts.missingNote || (html ? '（人壽保費另計）' : '（人壽另計）')) : '');
    }
    // 單邊：直接顯示保費，不重複「＝ 總額」
    if (bits.length === 1) return body + ' 元';
    var tot = html
      ? (opts.totalTag === 'b' ? ('<b>' + pp.total + '</b>') : ('<span class="prem-total">' + pp.total + '</span>'))
      : pp.total;
    return body + ' ＝ ' + tot + ' 元';
  }
  /** 方案一側都不投保 → 錯誤訊息（擋總表圖） */
  function planNothingInsured(plan) {
    return !(plan.life && plan.life.enabled) && plan.property && plan.property.enabled === false;
  }
  /**
   * 排版用斷行：文字切成不可拆的片段（<span class="nw">），只允許在「，、；＋/」之後或「（」之前換行，
   * 避免「行李延誤（6小時」｜「以上）」、「保期」｜「內限2次」這種從詞中間斷開。回傳已跳脫的 HTML。
   */
  function niceText(s) {
    s = String(s === null || s === undefined ? '' : s);
    if (!s) return '';
    var parts = [], buf = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if ((ch === '（' || ch === '(') && buf && !/[\s　]$/.test(buf)) { parts.push(buf); buf = ''; }
      buf += ch;
      if ('，、；＋/／'.indexOf(ch) >= 0) { parts.push(buf); buf = ''; }
    }
    if (buf) parts.push(buf);
    return parts.map(function (p) { return '<span class="nw">' + esc(p) + '</span>'; }).join('<wbr>');
  }
  function row(label, total, br, sub) {
    return '<div class="cov-row"><div class="cov-label">' + niceText(label) +
      (sub ? '<span class="cov-sub">' + niceText(sub) + '</span>' : '') + '</div>' +
      '<div class="cov-val"><strong>' + esc(total) + '</strong></div><div class="cov-br">' + niceText(br) + '</div></div>';
  }
  function itemList(items) {
    if (!items || !items.length) return '<p class="empty">（未列項目）</p>';
    return '<ul class="items">' + items.map(function (it) {
      var amt = niceText(it.amount);
      return '<li><span class="it-name">' + niceText(it.name) + '</span><span class="it-amt">' + (amt || '—') + '</span></li>';
    }).join('') + '</ul>';
  }

  function renderPlanCard(plan, quote, idx) {
    var c = computePlan(plan, quote);
    var L = c.life, P = c.prop, on = L.enabled, pOn = P.enabled;
    var h = '';
    h += '<article class="plan-card' + (plan.recommended ? ' is-reco' : '') + '" id="plan-' + (idx + 1) + '">';
    if (quote.sample) h += '<div class="card-sample">範例</div>';
    h += '<header class="plan-head"><div class="plan-title"><span class="plan-no">' + esc(plan.name || ('方案' + (idx + 1))) + '</span>' +
      (plan.recommended ? '<span class="reco-badge">推薦</span>' : '') + '</div>' +
      '<div class="plan-tagline">' + esc(displayTagline(plan, quote)) + '</div></header>';

    if (c.child) {
      // 未滿15足歲：人壽無 AT1、產險兒童方案無身故失能 → 主框改顯示兒童主約
      h += '<section class="death-box child"><div class="death-label">' + (on ? '人壽兒童主約 MRC（傷害醫療）' : '意外身故・失能 保額') + '</div>' +
        '<div class="death-val">' + (on ? esc(fmtYuan(L.mrc)) : '—') + '</div>' +
        '<div class="death-br">' + esc(on
          ? '兒童傷害醫療旅行平安保險（未滿15足歲不提供 AT1 意外身故）'
          : '未滿15足歲：產險兒童方案無意外身故・失能保障') + '</div></section>';
    } else {
      h += '<section class="death-box"><div class="death-label">意外身故・失能 保額</div>' +
        '<div class="death-val">' + esc(fmtYuan(c.death)) + '</div>' +
        '<div class="death-br">' + esc(covSource(on, fmtShort(L.at1), pOn, fmtShort(P.death))) + '</div></section>';
    }

    h += '<section class="cov"><h3 class="sec-title">醫療保障</h3>';
    // 合計為 0 的列（該項兩邊都沒有保障）不顯示
    if (c.hospital) h += row('海外突發疾病 住院', fmtYuan(c.hospital), bracket(on, fmtShort(L.hospital), fmtShort(P.hospital), pOn),
      on ? (L.child ? '人壽突發疾病 OH1 ' + fmtShort(L.oh1) + '・保期內最高' : '人壽保期內最高') : '');
    if (c.outpatient) h += row('海外突發疾病 門診', fmtYuan(c.outpatient), bracket(on, '每日最高 ' + fmtShort(L.outpatient), fmtShort(P.outpatient), pOn));
    if (c.er) h += row('海外突發疾病 急診', fmtYuan(c.er), bracket(on, '每日最高 ' + fmtShort(L.er), fmtShort(P.er), pOn));
    if (c.accidentMedical) h += row('意外醫療', fmtYuan(c.accidentMedical), bracket(on, L.child ? 'MRC ' + fmtShort(L.mrc) : fmtShort(L.mr), fmtShort(P.accidentMedical), pOn),
      on ? (L.child ? '人壽兒童傷害醫療 MRC・每一事故最高' : '人壽每一事故最高') : '');
    if (on && L.oaa) h += '<div class="oaa-chip">✈ 人壽另含 OAA 海外醫療專機運送（實物給付）</div>';
    h += '</section>';

    if (pOn) {
      h += '<section class="inconv"><h3 class="sec-title">' + esc(inconvenienceTitle(plan, quote)) + '（產險）</h3>' + itemList(sortInconvenience(plan.inconvenience)) + '</section>';
      h += '<section class="others"><h3 class="sec-title">其他產險保障</h3>' + itemList(plan.others) + '</section>';
    }

    var pp = premiumParts(c);
    h += '<footer class="premium"><div class="prem-label">保費</div>' +
      '<div class="prem-formula">' + premiumFormula(pp, { html: true }) + '</div></footer>';
    h += '</article>';
    return h;
  }

  function cardPropNote(quote) {
    var parts = [];
    (quote.plans || []).forEach(function (p, i) {
      if (p.property && p.property.enabled === false) return;
      var pre = resolveCardPreset(p.property || {}, quote);
      if (!pre) return;
      parts.push({ name: p.name || ('方案' + (i + 1)), txt: '富邦產險 新快樂旅平卡（專案）' + pre.plan + ' 組合' + pre.combo });
    });
    var uniq = parts.map(function (x) { return x.txt; }).filter(function (t, i, a) { return a.indexOf(t) === i; });
    if (uniq.length <= 1) return '產險＝' + (uniq[0] || '富邦產險 新快樂旅平卡（專案）');
    return '產險＝' + parts.map(function (x) { return x.txt + '（' + x.name + '）'; }).join('、');
  }
  function cardAddonNoteItems(quote) {
    var ad = cardAddonQuote(quote, quote.days);
    return ad.items.map(function (x) {
      return x.name + ' ' + comma(x.premium) + ' 元（' + (x.coverage || []).map(function (c) { return c.name + ' ' + c.amount; }).join('、') + '）';
    });
  }
  function schengenBadge(quote) { return isCardQuote(quote) ? '申根／計劃三' : '申根／計畫二'; }
  /* ---------- 不便險分級（基本／高額）與排序（2026-12-10 銘旭）----------
   * 分級：依該方案產險（preset）的意外身故失能保額；< 500 萬（200／300／100／兒童）＝基本不便險，≥ 500 萬＝高額不便險。
   * 排序：比對資料中「基本級」（產險 < 500 萬的成人方案）與「高額級」（產險 ≥ 500 萬的方案）的不便險額度，
   *       有差異的項目排前面、差異大的最上面（差異＝各金額數字的最大相對差）；相同的項目維持原本相對順序。 */
  var INCONV_HIGH_MIN_WAN = 500;
  function inconvPresetSets() {
    var a = (global.PROPERTY_PRESETS && global.PROPERTY_PRESETS.plans) || [];
    var b = (global.XKL_CARD_PRESETS && global.XKL_CARD_PRESETS.plans) || [];
    return a.concat(b);
  }
  function inconvenienceTier(plan, quote) {
    var prop = (plan && plan.property) || {};
    if (prop.enabled === false) return '';
    var pre = resolvePropertyPreset(prop, quote);
    var wan = pre ? num(pre.deathWan) : 0;
    if (!wan && !(pre && pre.child) && !isChildQuote(quote)) wan = num(prop.deathWan);
    return wan >= INCONV_HIGH_MIN_WAN ? 'high' : 'basic';
  }
  function inconvenienceTitle(plan, quote) {
    var t = inconvenienceTier(plan, quote);
    return t === 'high' ? '高額不便險' : (t === 'basic' ? '基本不便險' : '不便險');
  }
  var _inconvDiffCache = null;
  function inconvAmounts(s) {
    var out = [], re = /(\d[\d,]*(?:\.\d+)?)\s*(萬|千)?/g, m;
    s = String(s || '');
    while ((m = re.exec(s))) {
      var n = Number(m[1].replace(/,/g, ''));
      if (m[2] === '萬') n *= 10000; else if (m[2] === '千') n *= 1000;
      out.push(n);
    }
    return out;
  }
  function inconvKey(name) { return String(name || '').replace(/[\s　]/g, ''); }
  /** 代表方案：基本級＝產險 300 萬（無則 < 500 萬中最大者）；高額級＝產險 500 萬（門檻本身） */
  function inconvRepPreset(wantHigh) {
    var list = inconvPresetSets().filter(function (p) { return !p.child && num(p.deathWan) > 0 && (p.inconvenience || []).length; });
    var exact = list.filter(function (p) { return num(p.deathWan) === (wantHigh ? 500 : 300); });
    if (exact.length) {
      var pg = exact.filter(function (p) { return /^P1-G/.test(p.code || ''); });
      return pg[0] || exact[0];
    }
    var side = list.filter(function (p) { return wantHigh ? num(p.deathWan) >= INCONV_HIGH_MIN_WAN : num(p.deathWan) < INCONV_HIGH_MIN_WAN; });
    side.sort(function (x, y) { return wantHigh ? num(x.deathWan) - num(y.deathWan) : num(y.deathWan) - num(x.deathWan); });
    return side[0] || null;
  }
  function inconvDiffScores() {
    if (_inconvDiffCache) return _inconvDiffCache;
    var scores = {}, order = {};
    var bp = inconvRepPreset(false), hp = inconvRepPreset(true);
    if (bp && hp) {
      var hmap = {};
      (hp.inconvenience || []).forEach(function (it) { hmap[inconvKey(it.name)] = String(it.amount || ''); });
      (bp.inconvenience || []).forEach(function (it, i) {
        var k = inconvKey(it.name);
        order[k] = i;
        var b = String(it.amount || ''), h = hmap[k];
        if (h === undefined) return;
        if (b.replace(/\s/g, '') === h.replace(/\s/g, '')) { scores[k] = 0; return; }
        var bn = inconvAmounts(b), hn = inconvAmounts(h), n = Math.min(bn.length, hn.length), rel = 0;
        for (var j = 0; j < n; j++) {
          var mx = Math.max(bn[j], hn[j]);
          if (mx > 0) rel = Math.max(rel, Math.abs(bn[j] - hn[j]) / mx);
        }
        scores[k] = rel || 0.001;
      });
    }
    _inconvDiffCache = { scores: scores, order: order };
    return _inconvDiffCache;
  }
  /** 有差異的項目排前面（差異大在上），相同項目維持原本相對順序；兩級卡片共用同一排序 */
  function sortInconvenience(items) {
    if (!items || items.length < 2) return items || [];
    var d = inconvDiffScores();
    return items.map(function (it, i) {
      var k = inconvKey(it.name);
      return { it: it, i: i, s: d.scores[k] || 0, o: d.order[k] !== undefined ? d.order[k] : 1000 + i };
    }).sort(function (a, b) { return (b.s - a.s) || (a.o - b.o) || (a.i - b.i); })
      .map(function (x) { return x.it; });
  }

  /* ---------- 副標自動組合（2026-12-10 銘旭）----------
   * 1. 人壽、產險都投保 → 「雙實支」；只有一邊 → 「基本保障」。
   * 2. 「醫療額度」＝意外醫療合計（人壽 MR／MRC＋產險傷害醫療）＋海外突發疾病住院合計（人壽 OH1＋產險住院）。
   *    三案中最高者加「醫療額度高」；並列最高都加；三案相同都不加。只比較有投保的方案。
   * 3. 產險有投保 → 結尾接「基本不便險」／「高額不便險」（依產險保額）。
   * 雙實支的寫法沿用原本：有「醫療額度高」時寫「雙實支＋醫療額度高」，否則寫「雙實支保障」。
   * 手動覆寫：編輯頁改過「副標」→ plan.taglineManual = true，改用手動值（空白＝回到自動）；
   *           舊資料沒有旗標時，副標若是原本依位置寫死的字樣（或空白）視為自動，其餘視為手動。 */
  var LEGACY_AUTO_TAGS = ['基本保障＋不便險', '雙實支保障＋不便險', '雙實支＋醫療額度高＋不便險',
    '雙實支＋不便險', '基本保障', '雙實支保障', '雙實支＋醫療額度高'];
  function isManualTagline(plan) {
    if (!plan) return false;
    if (plan.taglineManual === true) return String(plan.tagline || '').trim() !== '';
    if (plan.taglineManual === false) return false;
    var t = String(plan.tagline || '').replace(/\s/g, '').replace(/＋/g, '＋');
    if (!t) return false;
    var norm = t.replace(/(?:基本|高額)不便險/g, '不便險');
    return LEGACY_AUTO_TAGS.indexOf(norm) < 0;
  }
  function medicalScore(plan, quote) {
    var c = computePlan(plan, quote);
    return (c.accidentMedical || 0) + (c.hospital || 0);
  }
  function planInsured(plan) {
    var l = !!(plan && plan.life && plan.life.enabled);
    var p = !(plan && plan.property && plan.property.enabled === false);
    return l || p;
  }
  function autoTagline(plan, quote) {
    var lifeOn = !!(plan && plan.life && plan.life.enabled);
    var propOn = !(plan && plan.property && plan.property.enabled === false);
    var parts = [];
    var dual = lifeOn && propOn;
    var high = false;
    var plans = ((quote && quote.plans) || []).filter(planInsured);
    if (plans.length > 1 && planInsured(plan)) {
      var scores = plans.map(function (p) { return medicalScore(p, quote); });
      var mx = Math.max.apply(null, scores), mn = Math.min.apply(null, scores);
      high = mx > mn && medicalScore(plan, quote) === mx;
    }
    if (dual) parts.push(high ? '雙實支' : '雙實支保障');
    else parts.push('基本保障');
    if (high) parts.push('醫療額度高');
    if (propOn) parts.push(inconvenienceTitle(plan, quote));
    return parts.join('＋');
  }
  /** 產險不投保 → 手動副標去掉「不便險」字樣（資料保留，重新投保即恢復） */
  function displayTagline(plan, quote) {
    if (!isManualTagline(plan)) return autoTagline(plan, quote);
    var t = String((plan && plan.tagline) || '');
    if (!(plan && plan.property && plan.property.enabled === false)) {
      var lab = inconvenienceTitle(plan, quote);
      if (lab !== '不便險') t = t.replace(/(?:基本|高額)?不便險/g, lab);
      return t;
    }
    t = t.replace(/\s*[＋+、,，／\/&＆]\s*(?:基本|高額)?不便險(?:[（(][^）)]*[）)])?/g, '').replace(/(?:基本|高額)?不便險(?:[（(][^）)]*[）)])?\s*[＋+、,，／\/&＆]\s*/g, '').replace(/(?:基本|高額)?不便險/g, '').trim();
    return t;
  }
  function renderNotes(quote) {
    var notes = [];
    var anyLife = (quote.plans || []).some(function (p) { return p.life && p.life.enabled; });
    var anyProp = (quote.plans || []).some(function (p) { return !(p.property && p.property.enabled === false); });
    var cardQ = isCardQuote(quote);
    var propNote = cardQ ? cardPropNote(quote) : '產險＝' + PROPERTY_PRODUCT + (quote.schengen ? '【計畫二・醫療加值／申根適用，海外突發疾病住院 150萬】' : '【計畫一・國外旅遊適用】');
    notes.push((anyLife ? '人壽＝' + LIFE_PRODUCT + (anyProp ? '；' : '') : '') + (anyProp ? propNote : '') + '。');
    if (cardQ && anyProp) {
      notes.push('產險保費來源：' + CARD_SOURCE + '；保障內容依富邦產險新快樂旅平卡 DM（115.04）國外商品組合。');
      var adn = cardAddonNoteItems(quote);
      if (adn.length) notes.push('產險加價購（已含於產險保費）：' + adn.join('；') + '。');
    }
    if (quote.schengen && cardQ) {
      notes.push('申根行程：產險已套用新快樂旅平卡計劃三；申根地區需出發前7個工作天投保以開立英文憑證，請隨身攜帶申根地區醫療旅遊保險英文投保憑證。');
    } else if (quote.schengen) {
      notes.push('申根行程：產險已套用計畫二；請隨身攜帶申根地區醫療旅遊保險英文投保憑證。');
    }
    var childQ = isChildQuote(quote);
    if (childQ) {
      if (anyLife) {
        var lifePlans = (quote.plans || []).filter(function (p) { return p.life && p.life.enabled; });
        var oaaN = lifePlans.filter(function (p) { return effectiveOaa(quote, p.life); }).length;
        var oaaTxt = oaaN === 0 ? '另含海外突發疾病 OH1' : (oaaN === lifePlans.length ? '另含海外突發疾病 OH1 及 OAA' : '另含海外突發疾病 OH1；OAA 僅部分方案有投保');
        notes.push('未滿15足歲：人壽主約為兒童傷害醫療旅行平安保險 MRC 60萬（傷害醫療每一事故最高），不提供 AT1 意外身故；' + oaaTxt + '。');
      }
      if (anyProp) notes.push(cardQ ? '產險：未滿15足歲適用新快樂旅平卡兒童組合（無身故及失能保障）。' : '產險：未滿15足歲適用新快樂旅綜+ 兒童方案；依 DM「針對未滿15足歲之被保險人，本保險契約無提供意外死亡之喪葬費用保險金」。');
    }
    if (anyLife) {
      var pct = num(quote.lifeRegionPct || 100);
      notes.push((childQ ? '人壽海外突發疾病（OH1）依所選保額' : '人壽海外突發疾病（OH1）與意外醫療（MR）各為 AT1 保額之 10%') +
        (pct !== 100 ? '；人壽住院／門診／急診限額已含 ' + esc(quote.destination || '') + ' ' + pct + '% 地區調整' : '') +
        '；人壽門診、急診為每日最高。');
    }
    if (anyProp) notes.push('產險門診為住院額度 2%、急診為 5%（保期內最高）。');
    (quote.extraNotes || []).forEach(function (n) { if (n) notes.push(n); });
    notes.push('本頁為保障內容與保費試算摘要，實際以保單條款、投保規定及核保結果為準。');
    return '<ul class="notes">' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
  }

  /** 出發時間（24h，HH:MM；回程時間＝出發時間）；舊連結無時間 → '' */
  function tripTime(q) {
    var h = q && q.startHour, m = q && q.startMin;
    if (h === undefined || h === null || h === '') return '';
    h = String(h).padStart(2, '0'); m = (m === undefined || m === null || m === '') ? '00' : String(m).padStart(2, '0');
    return /^([01]\d|2[0-3])$/.test(h) && /^(00|30)$/.test(m) ? h + ':' + m : '';
  }
  function tripDates(quote, mode) {
    if (!(quote.startDate || quote.endDate)) return '';
    var t = tripTime(quote), ts = t ? ' ' + t : '';
    return fmtDate(quote.startDate, mode) + (quote.startDate ? ts : '') + ' ～ ' + fmtDate(quote.endDate, mode) + (quote.endDate ? ts : '');
  }
  function renderHeader(quote) {
    var mode = quote.dateFormat === 'ad' ? 'ad' : 'roc';
    var dates = '';
    dates = tripDates(quote, mode);
    var kicker = '旅平險 三方案報價' + (quote.schengen ? '　<span class="hero-schengen">' + schengenBadge(quote) + '</span>' : '');
    return renderBrand('brand') + '<div class="hero-kicker">' + kicker + '</div>' +
      '<h1 class="hero-title"><span class="dest">' + esc(quote.destination || '—') + '</span><span class="days">' +
      esc(quote.days || '—') + '<small> 天</small></span></h1>' +
      (dates ? '<div class="hero-dates">' + esc(dates) + '</div>' : '');
  }

  function renderFooter(quote) {
    var a = quote.agent || {};
    return '<div class="sig-people"><span>' + esc(a.title || '業務經理') + ' <b>' + esc(a.name || '陳銘旭') + '</b></span></div>';
  }

  function renderQuote(quote, root) {
    var plans = quote.plans || [];
    var html = '';
    if (quote.sample) html += '<div class="sample-banner" role="note">⚠ 範例資料・非正式報價（僅供版面示意）</div>';
    html += '<header class="hero">' + renderHeader(quote) + '</header>';
    html += '<nav class="plan-nav">' + plans.map(function (p, i) {
      return '<a href="#plan-' + (i + 1) + '" data-target="plan-' + (i + 1) + '">' + esc(p.name || ('方案' + (i + 1))) + '</a>';
    }).join('') + '</nav>';
    html += '<main class="plans">' + plans.map(function (p, i) { return renderPlanCard(p, quote, i); }).join('') + '</main>';
    html += '<section class="notes-wrap">' + renderNotes(quote) + '</section>';
    html += '<footer class="site-footer">' + renderFooter(quote) + '</footer>';
    root.innerHTML = html;
    // 方案導覽：用 scrollIntoView，避免改動 #q= 分享資料
    Array.prototype.forEach.call(root.querySelectorAll('.plan-nav a'), function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var t = root.querySelector('#' + a.getAttribute('data-target'));
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function titleFor(q) {
    return (q.sample ? '【範例】' : '') + (q.destination || '') + ' ' + (q.days || '') + '天 旅平險三方案';
  }


  /* ---------- 新快樂旅平卡專案（quote.propertyProduct === 'card'） ---------- */
  var CARD_SOURCE = '115年新快樂旅平卡專案費率表（含法定傳染病）';
  function isCardQuote(q) { return !!(q && q.propertyProduct === 'card'); }
  function cardPresets() { return (global.XKL_CARD_PRESETS && global.XKL_CARD_PRESETS.plans) || []; }
  function cardPresetByCombo(combo) {
    var list = cardPresets();
    for (var i = 0; i < list.length; i++) if (String(list[i].combo) === String(combo)) return list[i];
    return null;
  }
  /** 預設組合：計劃二（申根→計劃三）中涵蓋年齡者，依 tier 由便宜往上（tier 0＝最便宜） */
  function cardDefaultCombo(quote, tier) {
    var sch = !!(quote && quote.schengen);
    var a = ageInfo(quote && quote.age);
    var cands = cardPresets().filter(function (p) {
      if (p.schengen !== sch) return false;
      if (!a.valid) return !p.child;
      return a.age >= p.ageMin && a.age <= p.ageMax;
    });
    if (!cands.length) return null;
    cands.sort(function (x, y) { return num(x.premiumByDays['7']) - num(y.premiumByDays['7']); });
    var t = Math.max(0, Math.min(num(tier) || 0, cands.length - 1));
    return cands[t];
  }
  function resolveCardPreset(prop, quote) {
    if (!prop) return null;
    if (prop.cardCombo) return cardPresetByCombo(prop.cardCombo);
    return cardDefaultCombo(quote, prop.cardTier);
  }
  /** 加價購（特定活動／海外租車）：依天數查表、檢查年齡；回傳 {items, total, blockedTip} */
  function cardAddonQuote(quote, days) {
    var defs = (global.XKL_CARD_PRESETS && global.XKL_CARD_PRESETS.addons) || {};
    var sel = (quote && quote.cardAddons) || {};
    var a = ageInfo(quote && quote.age), d = num(days);
    var out = { items: [], total: 0, blockedTip: '' };
    ['activity', 'carRental'].forEach(function (k) {
      if (!sel[k] || !defs[k]) return;
      var def = defs[k];
      if (a.valid && (a.age < def.ageMin || a.age > def.ageMax)) {
        out.blockedTip = out.blockedTip || ('加價購「' + def.shortLabel + '」投保年齡為 ' + def.ageLabel + '，' + a.age + ' 歲不可投保；請取消勾選');
        return;
      }
      var pr = def.premiumByDays[String(d)];
      if (pr === undefined) { out.blockedTip = out.blockedTip || ('加價購「' + def.shortLabel + '」' + d + ' 天無費率'); return; }
      out.items.push({ key: k, name: def.shortLabel, label: def.label, premium: pr, coverage: def.coverage });
      out.total += pr;
    });
    return out;
  }

  /** 產險預設方案解析：保額優先對「計畫一・一般」(P1-G*)；進階方案（計畫二／租車／兒童）以 planCode 為準 */
  function findPropertyPreset(prop) {
    var list = (global.PROPERTY_PRESETS && global.PROPERTY_PRESETS.plans) || [];
    if (!prop) return null;
    if (prop.planCode) {
      for (var i = 0; i < list.length; i++) if (list[i].code === prop.planCode) return list[i];
    }
    var death = num(prop.deathWan), hosp = num(prop.hospitalWan), acc = num(prop.accidentMedicalWan);
    var hits = list.filter(function (x) {
      return num(x.deathWan) === death
        && (hosp === 0 || num(x.hospitalWan) === hosp)
        && (acc === 0 || num(x.accidentMedicalWan) === acc);
    });
    if (hits.length === 1) return hits[0];
    var byDeath = list.filter(function (x) { return num(x.deathWan) === death && x.code.indexOf('P1-G') === 0; });
    if (byDeath.length === 1) return byDeath[0];
    return null;
  }
  function resolvePropertyPreset(prop, quote) {
    if (isCardQuote(quote)) return resolveCardPreset(prop, quote);
    var list = (global.PROPERTY_PRESETS && global.PROPERTY_PRESETS.plans) || [];
    if (!prop) return null;
    var schengen = !!(quote && quote.schengen);
    var code = prop.planCode || '';
    // 未滿15足歲 → 只能投保兒童方案（DM 投保年齡「未滿15足歲」）：計畫一 P1-CHILD／申根 P2-CHILD（可進階手選 P2-CHILD 醫療加值）
    if (quote && isChildQuote(quote)) {
      var cc = (code === 'P2-CHILD' || schengen) ? 'P2-CHILD' : 'P1-CHILD';
      for (var ci = 0; ci < list.length; ci++) if (list[ci].code === cc) return list[ci];
      return null;
    }
    if (/CHILD/.test(code)) code = ''; // 15足歲以上不可用兒童方案 → 改依保額
    // 進階手選租車 → 尊守 planCode（申根模式下仍可用）
    if (code && /-R\d/.test(code)) {
      for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    }
    // 主路徑：保額優先（避免舊 planCode 把使用者剛改的保額蓋回去）
    var death = num(prop.deathWan);
    if (death > 0) {
      var want = (schengen ? 'P2-G' : 'P1-G') + death;
      for (var j = 0; j < list.length; j++) if (list[j].code === want) return list[j];
    }
    // 無有效保額時，才回落既有與模式一致的 planCode
    if (code && !schengen && /^P1-G/.test(code)) {
      for (var a = 0; a < list.length; a++) if (list[a].code === code) return list[a];
    }
    if (code && schengen && /^P2-G/.test(code)) {
      for (var b = 0; b < list.length; b++) if (list[b].code === code) return list[b];
    }
    var f = findPropertyPreset(prop);
    return (f && f.child) ? null : f;
  }
  /** 產險方案是否符合 DM 投保年齡（ageMin～ageMax）；無年齡時視為未知（不擋） */
  function propertyAgeCheck(preset, quote) {
    var a = ageInfo(quote && quote.age);
    if (!preset || !a.valid) return { ok: true, unknown: !a.valid };
    var min = preset.ageMin, max = preset.ageMax;
    if (min == null || max == null) return { ok: true };
    if (a.age >= min && a.age <= max) return { ok: true };
    return { ok: false, tip: preset.label + ' 投保年齡為「' + preset.ageLabel + '」（DM），' + a.age + ' 歲不可投保' };
  }
  /** 產險保費來源（依天數）：2～10 天 DM 費率表；11～30 天展業平台試算（見 presets.js meta.premiumSources） */
  function propertyPremiumSource(days, quote) {
    if (isCardQuote(quote)) return CARD_SOURCE;
    var meta = (global.PROPERTY_PRESETS && global.PROPERTY_PRESETS.meta) || {};
    var list = meta.premiumSources || [];
    var d = num(days);
    for (var i = 0; i < list.length; i++) {
      if (d >= list[i].from && d <= list[i].to) return list[i].label;
    }
    return 'DM';
  }
  /**
   * 產險保費查表：僅 presets.js 有列的天數，絕不內插；保額／方案變更時一併帶保障項目。
   * 一般／租車 2～30 天（2～10 天 DM、11～30 天展業平台試算 2026-10-08）；兒童方案僅 2～10 天。
   */
  function lookupPropertyPremium(prop, days, quote) {
    var d = num(days);
    var preset = resolvePropertyPreset(prop, quote);
    var card = isCardQuote(quote);
    if (!preset && card) {
      return { found: false, outOfRange: false, ageBlocked: true, tip: '新快樂旅平卡專案無涵蓋此年齡之組合（計劃二／三：未滿15、15～85歲）', preset: null };
    }
    if (!preset) {
      var sch = quote && quote.schengen;
      return { found: false, outOfRange: false, tip: sch
        ? '申根／計畫二尚無此產險保額（DM 有 200／300／500／1000／1500 萬，突發疾病住院皆 150萬）'
        : '尚無對應產險方案（請填保額 200／300／500／1000，或勾選申根／用進階下拉）', preset: null };
    }
    var ac = propertyAgeCheck(preset, quote);
    if (!ac.ok) return { found: false, outOfRange: false, ageBlocked: true, tip: ac.tip + '；請改選符合年齡的保額', preset: preset };
    var table = preset.premiumByDays || {};
    var keys = Object.keys(table).map(Number).filter(isFinite).sort(function (a, b) { return a - b; });
    var minD = keys[0], maxD = keys[keys.length - 1];
    if (!isFinite(d) || d <= 0) {
      return { found: false, outOfRange: false, tip: '請先填投保天數', preset: preset };
    }
    if (d < minD || d > maxD || table[String(d)] === undefined) {
      return {
        found: false,
        outOfRange: true,
        tip: card
          ? '新快樂旅平卡專案費率表僅有 ' + minD + '～' + maxD + ' 天（1 天及超過 30 天無費率），目前 ' + d + ' 天無資料，請洽產險（0809-019-888）試算後手填（禁止推估）'
          : preset.child
          ? '兒童方案（未滿15足歲）保費僅有 ' + minD + '～' + maxD + ' 天，目前 ' + d + ' 天無資料（展業平台試算未含兒童方案 11～30 天），請向產險試算後手填（禁止推估）'
          : '新快樂旅綜+ 自動保費僅有 ' + minD + '～' + maxD + ' 天（2～10 天 DM、11～30 天展業平台試算），目前 ' + d + ' 天無資料，請向產險試算後手填（禁止推估）',
        preset: preset,
        dayMin: minD,
        dayMax: maxD
      };
    }
    var prem = table[String(d)];
    var srcLabel = propertyPremiumSource(d, quote);
    if (card) {
      var ad = cardAddonQuote(quote, d);
      if (ad.blockedTip) return { found: false, outOfRange: false, ageBlocked: true, tip: ad.blockedTip, preset: preset };
      var tot = prem + ad.total;
      return {
        found: true, premium: tot, basePremium: prem, addons: ad.items, source: srcLabel,
        tip: '自動：' + comma(tot) + ' 元（' + preset.label + ' ' + comma(prem) + ' 元' +
          ad.items.map(function (x) { return '＋' + x.name + ' ' + comma(x.premium) + ' 元'; }).join('') + '／' + d + '天／' + srcLabel + '）',
        preset: preset, dayMin: minD, dayMax: maxD
      };
    }
    return {
      found: true,
      premium: prem,
      source: srcLabel,
      tip: '自動：' + comma(prem) + ' 元（' + preset.label + '／' + d + '天／' + srcLabel + '）',
      preset: preset,
      dayMin: minD,
      dayMax: maxD
    };
  }


  /**
   * 依目的地字串判斷是否申根行程（子字串比對；含繁中／常見異體／英文／城市／泛稱）。
   * 成員以歐盟官網為準（2025-01 保加利亞、羅馬尼亞已全面加入；賽普勒斯／愛爾蘭／英國非申根）。
   * 富邦 DM 另列安道爾／摩納哥／聖馬利諾／教廷等，一併視為申根行程。
   */
  function detectSchengen(dest) {
    var t = String(dest || '').trim();
    if (!t) return false;
    var low = t.toLowerCase();
    // 明確非申根（若整段只有這些、或未同時出現申根關鍵字）— 先蒐集命中
    var non = [
      '愛爾蘭', '爱尔兰', 'ireland', 'dublin', '都柏林',
      '英國', '英国', '英格蘭', '英格兰', '蘇格蘭', '苏格兰', '威爾士', '威爾斯',
      'uk', 'u.k.', 'united kingdom', 'england', 'scotland', 'wales', 'london', '倫敦', '伦敦',
      '賽普勒斯', '塞浦路斯', 'cyprus', '尼古西亞', '尼科西亞'
    ];
    var sch = [
      // 泛稱
      '申根', 'schengen', '歐洲', '欧洲', 'europe', '歐陸', 'eu ',
      // 國家（繁中＋異體＋英文）
      '法國', '法国', '法蘭西', 'france',
      '德國', '德国', 'germany', 'deutschland',
      '義大利', '意大利', 'italy', 'italia',
      '西班牙', 'spain', 'espana', 'españa',
      '葡萄牙', 'portugal',
      '荷蘭', '荷兰', 'netherlands', 'holland',
      '比利時', '比利时', 'belgium',
      '盧森堡', '卢森堡', 'luxembourg',
      '瑞士', 'switzerland', 'swiss',
      '奧地利', '奥地利', 'austria',
      '捷克', 'czech',
      '匈牙利', 'hungary',
      '波蘭', '波兰', 'poland',
      '斯洛伐克', 'slovakia',
      '斯洛維尼亞', '斯洛文尼亞', 'slovenia',
      '克羅埃西亞', '克羅地亞', '克罗地亚', 'croatia',
      '希臘', '希腊', 'greece',
      '丹麥', '丹麦', 'denmark',
      '瑞典', 'sweden',
      '挪威', 'norway',
      '芬蘭', '芬兰', 'finland',
      '冰島', '冰岛', 'iceland',
      '愛沙尼亞', '爱沙尼亚', 'estonia',
      '拉脫維亞', '拉脱维亚', 'latvia',
      '立陶宛', 'lithuania',
      '馬爾他', '马耳他', 'malta',
      '列支敦斯登', '列支敦士登', 'liechtenstein',
      '保加利亞', '保加利亚', 'bulgaria',
      '羅馬尼亞', '罗马尼亚', 'romania',
      // 微型國家／DM 常列
      '安道爾', '安道尔', 'andorra',
      '摩納哥', '摩纳哥', 'monaco',
      '聖馬利諾', '圣马力诺', 'san marino',
      '教廷', '梵蒂岡', '梵蒂冈', 'vatican', 'holy see',
      // 城市／熱門地
      '巴黎', 'paris',
      '羅馬', '罗马', 'rome',
      '米蘭', '米兰', 'milan',
      '威尼斯', 'venice',
      '佛羅倫斯', '佛罗伦萨', 'florence', 'firenze',
      '巴塞隆納', '巴塞罗那', 'barcelona',
      '馬德里', '马德里', 'madrid',
      '阿姆斯特丹', 'amsterdam',
      '布拉格', 'prague',
      '維也納', '维也纳', 'vienna',
      '慕尼黑', 'munich', 'münchen',
      '柏林', 'berlin',
      '蘇黎世', '苏黎世', 'zurich', 'zürich',
      '日內瓦', '日内瓦', 'geneva',
      '布達佩斯', '布达佩斯', 'budapest',
      '里斯本', 'lisbon',
      '雅典', 'athens',
      '斯德哥爾摩', '斯德哥尔摩', 'stockholm',
      '奧斯陸', '奥斯陆', 'oslo',
      '赫爾辛基', 'helsinki',
      '哥本哈根', 'copenhagen',
      '布魯塞爾', '布鲁塞尔', 'brussels',
      '法蘭克福', '法兰克福', 'frankfurt',
      '漢堡', 'hamburg',
      '科隆', 'cologne', 'köln',
      '尼斯', 'nice',
      '里昂', 'lyon',
      '塞維亞', '塞维利亚', 'seville',
      '瓦倫西亞', 'valencia',
      '波爾圖', 'porto',
      '札格雷布', '萨格勒布', 'zagreb',
      '盧布爾雅那', 'ljubljana',
      '塔林', 'tallinn',
      '里加', 'riga',
      '維爾紐斯', 'vilnius'
    ];
    function hit(list) {
      for (var i = 0; i < list.length; i++) {
        var k = list[i];
        if (!k) continue;
        if (/[a-z]/i.test(k)) {
          if (low.indexOf(k.toLowerCase()) >= 0) return true;
        } else if (t.indexOf(k) >= 0) return true;
      }
      return false;
    }
    var hasSch = hit(sch);
    if (!hasSch) return false;
    // 若同時只有非申根字樣、沒有真正申根國（理論上 hasSch 已排除），仍回 true
    // 特殊：目的地「僅」為非申根時 hasSch 應為 false；「法國＋英國」→ true
    return true;
  }

  /**
   * 台灣國內地點偵測（國內旅遊不適用海外旅平險）。
   * 只比對完整地名（不比對單字「台」），英文用單字邊界（避免 Matsu 誤中日本 Matsumoto／Matsuyama）。
   * 先排除已知外國同名詞：東京「台東區」、舊金山「金門大橋／金門公園」。
   * 回傳命中的關鍵字（字串），沒命中回傳 ''。
   */
  var DOMESTIC_WARNING = '⚠ 台灣／金門／馬祖／澎湖等屬國內旅遊，不適用海外旅平險，請輸入正確的出國目的地國家';
  var DOMESTIC_ZH = [
    // 國名
    '台灣', '臺灣', '台湾', '臺湾', '中華民國', '中华民国',
    // 離島
    '金門', '金门', '馬祖', '马祖', '澎湖', '綠島', '绿岛', '蘭嶼', '兰屿', '小琉球',
    '連江', '连江', '東引', '东引', '南竿', '北竿',
    // 縣市（繁＋簡）
    '台北', '臺北', '新北', '桃園', '桃园', '台中', '臺中', '台南', '臺南', '高雄', '基隆',
    '新竹', '苗栗', '彰化', '南投', '雲林', '云林', '嘉義', '嘉义', '屏東', '屏东',
    '宜蘭', '宜兰', '花蓮', '花莲', '台東', '臺東', '台东'
  ];
  var DOMESTIC_EN = /\b(taiwan|taipei|new taipei|kaohsiung|taichung|tainan|taoyuan|keelung|hsinchu|miaoli|changhua|nantou|yunlin|chiayi|pingtung|yilan|hualien|taitung|kinmen|matsu|penghu|lienchiang)\b/i;
  // 外國同名詞：先移除再比對
  var DOMESTIC_EXCLUDE = [
    '台東區', '台东区', '台東区', '臺東區',           // 東京都台東區（淺草／上野）
    '金門大橋', '金门大桥', '金門大桥', '金門橋', '金门桥', '金門公園', '金门公园' // 舊金山 Golden Gate
  ];
  function detectDomestic(dest) {
    var t = String(dest || '').trim();
    if (!t) return '';
    for (var e = 0; e < DOMESTIC_EXCLUDE.length; e++) t = t.split(DOMESTIC_EXCLUDE[e]).join(' ');
    t = t.replace(/golden\s+gate/ig, ' ');
    for (var i = 0; i < DOMESTIC_ZH.length; i++) if (t.indexOf(DOMESTIC_ZH[i]) >= 0) return DOMESTIC_ZH[i];
    var m = DOMESTIC_EN.exec(t);
    return m ? m[1] : '';
  }

  global.TQ = {
    LIFE_PRODUCT: LIFE_PRODUCT, PROPERTY_PRODUCT: PROPERTY_PRODUCT,
    LIFE_OH1_RATIO: LIFE_OH1_RATIO, PROP_RATIO: PROP_RATIO, REGION_OPTIONS: REGION_OPTIONS,
    num: num, isSet: isSet, comma: comma, fmtYuan: fmtYuan, fmtShort: fmtShort,
    guessRegionPct: guessRegionPct, computePlan: computePlan,
    fmtDate: fmtDate, tripTime: tripTime, tripDates: tripDates, daysInclusive: daysInclusive, parseDateParts: parseDateParts,
    encodeQuote: encodeQuote, decodeHash: decodeHash, shareUrl: shareUrl,
    findPropertyPreset: findPropertyPreset, resolvePropertyPreset: resolvePropertyPreset, lookupPropertyPremium: lookupPropertyPremium, propertyPremiumSource: propertyPremiumSource,
    detectSchengen: detectSchengen,
    detectDomestic: detectDomestic, DOMESTIC_WARNING: DOMESTIC_WARNING,
    AGE_BANDS: AGE_BANDS, ageInfo: ageInfo, isChildQuote: isChildQuote, childOh1Wan: childOh1Wan,
    lifeRegionOf: lifeRegionOf, effectiveOaa: effectiveOaa,
    CHILD_MRC_WAN: CHILD_MRC_WAN, CHILD_OH1_OPTIONS: CHILD_OH1_OPTIONS, propertyAgeCheck: propertyAgeCheck,
    isCardQuote: isCardQuote, renderNotes: renderNotes, displayTagline: displayTagline, inconvenienceTier: inconvenienceTier, inconvenienceTitle: inconvenienceTitle, sortInconvenience: sortInconvenience, inconvDiffScores: inconvDiffScores, autoTagline: autoTagline, isManualTagline: isManualTagline, medicalScore: medicalScore, schengenBadge: schengenBadge, cardPresets: cardPresets, cardPresetByCombo: cardPresetByCombo, cardDefaultCombo: cardDefaultCombo,
    cardAddonQuote: cardAddonQuote, CARD_SOURCE: CARD_SOURCE,
    BRAND: BRAND, renderBrand: renderBrand,
    renderQuote: renderQuote, renderPlanCard: renderPlanCard, premiumParts: premiumParts, premiumFormula: premiumFormula, covSource: covSource, planNothingInsured: planNothingInsured, titleFor: titleFor, esc: esc, niceText: niceText
  };
})(window);
