// 공통 도구: 서버 호출, 날짜·숫자 표시
(function () {
  'use strict';
  var C = window.SA_CONFIG || {};
  var demo = !C.url || !C.anonKey;
  async function rpc(fn, args) {
    if (demo) return window.SA_DEMO(fn, args || {});
    var h = { 'Content-Type': 'application/json', apikey: C.anonKey };
    if (C.anonKey.indexOf('eyJ') === 0) h.Authorization = 'Bearer ' + C.anonKey;
    try {
      var r = await fetch(C.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(args || {}) });
      if (!r.ok) return { ok: false, code: 'server' };
      return await r.json();
    } catch (e) { return { ok: false, code: 'network' }; }
  }
  var MSG = {
    network: '인터넷 연결을 확인하고 다시 눌러 주세요.', server: '잠시 후 다시 해 주세요.',
    bad_name: '이름을 한글 2글자 이상으로 적어 주세요.', bad_phone: '휴대폰 번호를 다시 확인해 주세요.',
    bad_pin: '숫자 4개를 눌러 주세요.', weak_pin: '너무 쉬운 번호예요. 다른 숫자 4개로 정해 주세요.',
    need_consent: '두 가지 모두 동의해 주셔야 시작할 수 있어요.', phone_exists: '이미 등록된 번호예요. "전에 등록했어요"로 들어와 주세요.',
    login_failed: '번호가 맞지 않아요. 다시 확인해 주세요.', locked: '여러 번 틀려서 잠시 잠겼어요. 10분 뒤에 다시 해 주세요.',
    locked_admin: '잠긴 상태예요. 담당자에게 말씀해 주세요.', login_required: '다시 로그인해 주세요.'
  };
  var tz = 'Asia/Seoul';
  function fmt(o) { return new Intl.DateTimeFormat('ko-KR', Object.assign({ timeZone: tz }, o)); }
  var fDate = fmt({ month: 'long', day: 'numeric', weekday: 'short' }), fTime = fmt({ hour: 'numeric', minute: '2-digit' }),
    fDay = new Intl.DateTimeFormat('ko-KR', { timeZone: 'UTC', month: 'long', day: 'numeric', weekday: 'short' });
  function store(area) {
    return {
      get: function (k) { try { return window[area].getItem(k); } catch (e) { return null; } },
      set: function (k, v) { try { v == null ? window[area].removeItem(k) : window[area].setItem(k, v); } catch (e) {} }
    };
  }
  window.SA = {
    demo: demo, rpc: rpc, operator: C.operator || '운영사',
    local: store('localStorage'), session: store('sessionStorage'),
    msg: function (c) { return MSG[c] || '잠시 후 다시 해 주세요.'; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    date: function (iso) { return fDate.format(new Date(iso)); },
    time: function (iso) { return fTime.format(new Date(iso)); },
    day: function (d) { return fDay.format(new Date(d + 'T00:00:00Z')); },
    addDays: function (d, n) { var x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); },
    weekday: function (d) { return (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7; },   // 월=0
    diff: function (a, b) { return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5); },
    dur: function (s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
      return h ? h + '시간' + (m ? ' ' + m + '분' : '') : m ? m + '분' + (x ? ' ' + x + '초' : '') : x + '초'; },
    kcal: function (k) { return (k / 10).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); },
    status: { c: '끝까지 마침', i: '중간에 멈춤', e: '기기 멈춤' },
    fish: '<svg viewBox="0 0 48 32" aria-hidden="true"><path fill="currentColor" d="M2 16C9 5 24 2 35 12l10-7c-2 7-2 15 0 22l-10-7C24 30 9 27 2 16z"/><circle cx="13" cy="14" r="2.6" fill="var(--eye,#fffcf5)"/></svg>'
  };
})();
