// 어르신용 앱 화면. 흐름: 처음 화면 → 등록/로그인 → 홈 → QR 저장 → 내 기록
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, esc = SA.esc, main = $('main');
  var token = SA.local.get('sa_token'), pending = null, me = null;
  $('demo').hidden = !SA.demo;
  var QR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2"/></svg>';
  var brand = '<div class="brand">' + SA.fish + '시니어 아쿠아 재활 운동</div>';

  function show(html, nav) {
    main.innerHTML = html; $('nav').hidden = !nav; scrollTo(0, 0);
    document.querySelectorAll('nav button').forEach(function (b) { b.dataset.go === nav ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
    var f = main.querySelector('input'); if (f && f.type !== 'checkbox') f.focus();
  }
  function on(id, fn) { var e = $(id); if (e) e.addEventListener('click', fn); }
  function err(code) { var e = $('err'); e.textContent = SA.msg(code); e.hidden = false; e.scrollIntoView({ block: 'nearest' }); }
  // 폼 하나를 처리한다. 누르는 동안 버튼을 잠가 두 번 눌러도 한 번만 보낸다.
  function form(fn) {
    main.querySelector('form').addEventListener('submit', async function (ev) {
      ev.preventDefault(); var b = ev.target.querySelector('.btn'); $('err').hidden = true; b.disabled = true;
      try { await fn(); } finally { b.disabled = false; }
    });
  }
  function enter(t) { token = t; SA.local.set('sa_token', t); if (pending) { var q = pending; setPending(null); claim(q); } else home(); }
  function setPending(q) { pending = q; SA.session.set('sa_qr', q); }
  function out() { token = null; me = null; SA.local.set('sa_token', null); welcome(); }

  // ---- 들어오기 ----
  function welcome() {
    show(brand + '<h1>' + (pending ? '운동 결과를<br>내 기록에 저장할까요?' : '내 운동 기록을<br>모아 보세요') + '</h1>'
      + '<p class="soft">' + (pending ? '먼저 본인 확인이 필요해요.' : '운동을 마치고 QR을 찍으면 내 기록에 쌓여요.') + '</p>'
      + '<button class="btn" id="new">처음이에요</button><button class="btn line" id="old">전에 등록했어요</button>'
      + (SA.demo ? '<button class="text" id="try">예시 이용자(김영수)로 둘러보기</button>' : ''));
    on('new', function () { signup({}, 1); }); on('old', login);
    on('try', async function () { var u = SA_DEMO_USER, r = await SA.rpc('sa_login', { p_phone: u.phone, p_pin: u.pin }); enter(r.token); });
  }
  function signup(d, step) {
    var S = {
      1: ['이름이 어떻게 되세요?', '<p class="soft">운동 기기에서 고르는 이름과 <b>똑같이</b> 적어 주세요.</p><label class="f" for="v">이름</label><input class="f" id="v" autocomplete="name" maxlength="20" value="' + esc(d.name) + '">'],
      2: ['휴대폰 번호를<br>적어 주세요', '<label class="f" for="v">휴대폰 번호</label><input class="f" id="v" type="tel" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="010" value="' + esc(d.phone) + '">'],
      3: ['비밀번호로 쓸<br>숫자 4개를 정해 주세요', '<p class="soft">다음에 들어올 때 써요. 전화번호 끝 4자리는 쓸 수 없어요.</p><label class="f" for="v">숫자 4개</label><input class="f pin" id="v" type="tel" inputmode="numeric" autocomplete="off" maxlength="4">'],
      4: ['마지막으로<br>동의해 주세요', '<label class="agree"><input type="checkbox" id="c1">개인정보를 모으고 쓰는 데 동의해요 (필수)</label><label class="agree"><input type="checkbox" id="c2">운동 기록을 저장하는 데 동의해요 (필수)</label>'
        + '<details><summary>자세한 내용 보기</summary><ul><li>모으는 곳: ' + esc(SA.operator) + '</li><li>개인정보: 이름, 휴대폰 번호</li><li>운동 기록: 날짜, 운동 시간, 추정 칼로리, 잡은 물고기 수</li><li>쓰는 곳: 본인 확인, 내 운동 기록 보관, 운동 관리</li><li>볼 수 있는 사람: 본인, 이용하는 시설 담당자, 운영사 담당자</li><li>보관 기간: 삭제를 요청할 때까지</li><li>동의하지 않을 수 있어요. 그러면 기록 저장은 할 수 없고, 운동은 그대로 할 수 있어요.</li></ul></details>']
    }[step];
    show('<div class="step">4단계 중 ' + step + '번째</div><h1>' + S[0] + '</h1><form novalidate>' + S[1] + '<div class="err" id="err" role="alert" hidden></div><button class="btn">' + (step === 4 ? '등록하기' : '다음') + '</button></form><button class="text" id="back">뒤로</button>');
    if (step === 2) phoneMask();
    on('back', function () { step === 1 ? welcome() : signup(d, step - 1); });
    form(async function () {
      if (step === 1) { d.name = $('v').value.replace(/\s/g, ''); return /^[가-힣A-Za-z]{2,20}$/.test(d.name) ? signup(d, 2) : err('bad_name'); }
      if (step === 2) { d.phone = $('v').value; return /^01[016789]\d{7,8}$/.test(d.phone.replace(/\D/g, '')) ? signup(d, 3) : err('bad_phone'); }
      if (step === 3) { d.pin = $('v').value; return !/^\d{4}$/.test(d.pin) ? err('bad_pin') : /^(\d)\1{3}$/.test(d.pin) || ['1234', '4321', '0123', d.phone.slice(-4)].indexOf(d.pin) >= 0 ? err('weak_pin') : signup(d, 4); }
      var r = await SA.rpc('sa_signup', { p_name: d.name, p_phone: d.phone, p_pin: d.pin, p_consent: $('c1').checked && $('c2').checked });
      r.ok ? enter(r.token) : err(r.code);
    });
  }
  function phoneMask() { $('v').addEventListener('input', function () { var n = this.value.replace(/\D/g, '').slice(0, 11); this.value = n.length > 7 ? n.slice(0, 3) + '-' + n.slice(3, n.length - 4) + '-' + n.slice(-4) : n.length > 3 ? n.slice(0, 3) + '-' + n.slice(3) : n; }); }
  function login() {
    show('<h1>다시 오셨네요,<br>반가워요</h1><form novalidate><label class="f" for="v">휴대폰 번호</label><input class="f" id="v" type="tel" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="010"><label class="f" for="pin">숫자 4개</label><input class="f pin" id="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="4"><div class="err" id="err" role="alert" hidden></div><button class="btn">들어가기</button></form><p class="soft" style="margin-top:20px">숫자를 잊으셨으면 운동실 담당자에게 말씀해 주세요. 새 번호를 드려요.</p><button class="text" id="back">뒤로</button>');
    phoneMask(); on('back', welcome);
    form(async function () { var r = await SA.rpc('sa_login', { p_phone: $('v').value, p_pin: $('pin').value }); r.ok ? enter(r.token) : err(r.code); });
  }

  // ---- 홈·내 기록 ----
  async function load() { var r = await SA.rpc('sa_me', { p_token: token }); if (r.code === 'login_required') { out(); return false; } if (!r.ok) { fail(r.code, home); return false; } me = r; return true; }
  function fail(code, retry) { show(brand + '<h1>화면을 열지 못했어요</h1><p>' + SA.msg(code) + '</p><button class="btn" id="re">다시 하기</button>'); on('re', retry); }
  function sums(a) { return a.reduce(function (s, r) { s.seconds += r.seconds; s.kcal10 += r.kcal10; s.fish += r.fish; s.n++; return s; }, { seconds: 0, kcal10: 0, fish: 0, n: 0 }); }
  function sumList(s) { var big = SA.dur(s.seconds).replace(/(시간|분|초)/g, '<small>$1</small>'); return '<ul class="sum"><li><span>운동 시간</span><strong>' + big + '</strong></li><li><span>추정 칼로리</span><strong>' + SA.kcal(s.kcal10) + '<small> kcal</small></strong></li><li><span>잡은 물고기</span><strong>' + s.fish + '<small>마리</small></strong></li></ul>'; }
  async function home() {
    if (!await load()) return;
    var t = me.today, mon = SA.addDays(t, -SA.weekday(t)), done = {}; me.records.forEach(function (r) { done[r.day] = 1; });
    var days = '', n = 0; for (var i = 0; i < 7; i++) { var d = SA.addDays(mon, i), y = done[d]; if (y) n++; days += '<div class="' + (d === t ? 'today' : '') + '"><div class="stamp' + (y ? ' on' : '') + '" role="img" aria-label="' + (y ? '운동함' : d > t ? '아직' : '쉼') + '">' + (y ? SA.fish : '') + '</div>' + '월화수목금토일'[i] + '</div>'; }
    var td = me.records.filter(function (r) { return r.day === t; }), last = me.records[0];
    show(brand + '<h1>' + esc(me.name) + ' 님,<br>' + (td.length ? '오늘도 잘하셨어요' : '반가워요') + '</h1>'
      + '<div class="week"><b>' + (n ? '이번 주 ' + n + '일 운동했어요' : '이번 주 첫 도장을 찍어 볼까요?') + '</b><div class="days">' + days + '</div></div>'
      + '<button class="btn" id="qr">' + QR + 'QR 찍어 저장하기</button>'
      + (td.length ? '<h2>오늘 한 운동</h2>' + sumList(sums(td)) : last ? '<h2>지난번 운동 · ' + SA.day(last.day) + '</h2>' + sumList(sums(me.records.filter(function (r) { return r.day === last.day; }))) : '<p class="note" style="margin-top:20px">운동을 마치면 기기 화면에 QR이 나와요. 위 단추를 누르고 QR을 비추면 저장돼요.</p>'), 'home');
    on('qr', scan);
  }
  var more = 14;
  async function list() {
    if (!await load()) return;
    if (!me.records.length) return show('<h1>내 기록</h1><p class="note">아직 저장한 운동이 없어요. 운동을 마치고 QR을 찍어 주세요.</p><button class="btn" id="qr">' + QR + 'QR 찍어 저장하기</button>', 'list'), on('qr', scan);
    var mon = SA.addDays(me.today, -SA.weekday(me.today)), W = []; for (var i = 7; i >= 0; i--) { var a = SA.addDays(mon, -7 * i), l = me.records.filter(function (r) { return r.day >= a && r.day < SA.addDays(a, 7); }); W.push({ from: a, s: sums(l), days: new Set(l.map(function (r) { return r.day; })).size }); }
    var max = Math.max.apply(0, W.map(function (w) { return w.s.seconds; })) || 1, by = [];
    me.records.forEach(function (r) { var g = by[by.length - 1]; if (!g || g.day !== r.day) by.push(g = { day: r.day, l: [] }); g.l.push(r); });
    show('<h1>내 기록</h1><p class="soft">지금까지 ' + me.total.days + '일, 모두 ' + SA.dur(me.total.seconds) + ' 운동했어요.</p>'
      + '<h2>주마다 운동한 시간</h2><div class="chart"><p class="pick" id="pick"></p><div class="bars">' + W.map(function (w, i) { return '<button data-w="' + i + '" aria-label="' + label(w, i) + ' ' + SA.dur(w.s.seconds) + '"><i style="height:' + (w.s.seconds / max * 100) + '%"></i></button>'; }).join('') + '</div><div class="axis">' + W.map(function (w, i) { return '<span>' + (i === 7 ? '이번' : i % 2 ? +w.from.slice(5, 7) + '/' + +w.from.slice(8) : '') + '</span>'; }).join('') + '</div></div>'
      + '<h2>날짜별 기록</h2><ul class="rec">' + by.slice(0, more).map(function (g) { var s = sums(g.l), st = g.l.some(function (r) { return r.status !== 'c'; }); return '<li><b>' + SA.day(g.day) + '</b>' + (st ? '<span class="tag">중간에 멈춤 있음</span>' : '') + '<div>' + SA.dur(s.seconds) + ' · ' + SA.kcal(s.kcal10) + ' kcal · 물고기 ' + s.fish + '마리</div></li>'; }).join('') + '</ul>'
      + (by.length > more ? '<button class="btn line" id="more">더 보기</button>' : ''), 'list');
    function label(w, i) { return i === 7 ? '이번 주' : SA.day(w.from).replace(/ \(.*/, '') + '부터 한 주'; }
    function pick(i) { $('pick').innerHTML = label(W[i], i) + ' <b>' + SA.dur(W[i].s.seconds) + '</b> · ' + W[i].days + '일'; main.querySelectorAll('.bars button').forEach(function (b, k) { b.setAttribute('aria-pressed', k === i); }); }
    main.querySelectorAll('.bars button').forEach(function (b, i) { b.addEventListener('click', function () { pick(i); }); }); pick(7);
    on('more', function () { more += 30; list(); });
  }
  async function info() {
    if (!me && !await load()) return;
    show('<h1>' + esc(me.name) + ' 님</h1><p class="soft">' + (me.facility ? '이용 시설: ' + esc(me.facility) : '이용 시설은 첫 기록을 저장하면 정해져요.') + '</p>'
      + '<button class="btn line" id="pinb">숫자 4개 바꾸기</button><button class="btn line" id="bye">나가기 (로그아웃)</button>'
      + '<p class="note" style="margin-top:26px">다른 분과 휴대폰을 같이 쓰면, 다 보신 뒤 "나가기"를 눌러 주세요.<br>기록을 지우고 싶으시면 운동실 담당자에게 말씀해 주세요.</p>', 'info');
    on('pinb', changePin); on('bye', async function () { await SA.rpc('sa_logout', { p_token: token }); out(); });
  }
  function changePin() {
    show('<h1>숫자 4개 바꾸기</h1><form novalidate><label class="f" for="o">지금 쓰는 숫자</label><input class="f pin" id="o" type="password" inputmode="numeric" autocomplete="current-password" maxlength="4"><label class="f" for="v">새 숫자</label><input class="f pin" id="v" type="tel" inputmode="numeric" autocomplete="off" maxlength="4"><div class="err" id="err" role="alert" hidden></div><button class="btn">바꾸기</button></form><button class="text" id="back">뒤로</button>', 'info');
    on('back', info);
    form(async function () { var r = await SA.rpc('sa_change_pin', { p_token: token, p_old: $('o').value, p_new: $('v').value }); r.ok ? done('숫자를 바꿨어요', '다음부터 새 숫자로 들어와 주세요.') : r.code === 'login_required' ? out() : err(r.code); });
  }
  function done(h, p) { show('<div class="big"><div class="mark">' + SA.fish + '</div><h1>' + h + '</h1><p>' + p + '</p><button class="btn" id="ok">확인</button></div>'); on('ok', home); }

  // ---- QR 저장 ----
  var NO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7 1.500 0 3 .3 4 1M16 17l5 5M21 17l-5 5"/></svg>';
  async function claim(q, confirm) {
    show('<div class="big"><div class="mark">' + SA.fish + '</div><h1>저장하고 있어요</h1></div>');
    var r = await SA.rpc('sa_claim', { p_token: token, p_qr: q, p_confirm: !!confirm });
    if (r.code === 'login_required') { setPending(q); return out(); }
    if (r.ok) {
      var over = r.cycles > 1 ? '<p class="soft">' + r.cycles + '사이클을 한꺼번에 저장했어요.</p>' : '';
      show('<div class="big"><div class="mark">' + SA.fish + '</div><h1>' + (r.already ? '이미 저장한 기록이에요' : '내 기록에 저장했어요') + '</h1><p class="soft">' + SA.date(r.at) + ' ' + SA.time(r.at) + '</p>' + (r.already ? '' : over) + sumList(r) + (r.already ? '' : '<p><b>정말 잘하셨어요!</b></p>') + '<button class="btn" id="ok">확인</button></div>');
      return on('ok', home);
    }
    if (r.code === 'confirm') {
      show('<div class="big"><h1>방금 ' + esc(r.name) + ' 님이<br>하신 운동이 맞나요?</h1><p class="note">' + esc(r.device) + '<br>' + SA.date(r.at) + ' ' + SA.time(r.at) + '</p><p class="soft">처음 한 번만 여쭤봐요.</p><button class="btn" id="y">네, 제 운동이에요</button><button class="btn line" id="n">아니요</button></div>');
      on('y', function () { claim(q, true); }); return on('n', function () { other(); });
    }
    if (r.code === 'other') return other(true);
    var M = {
      expired: ['시간이 지난 QR이에요', '운동한 뒤 하루가 지나면 저장할 수 없어요. 담당자에게 말씀해 주세요.'],
      legacy: ['예전 방식의 QR이에요', '이 기기는 아직 기록 저장이 준비되지 않았어요. 담당자에게 말씀해 주세요.'],
      device_unknown: ['등록되지 않은 기기예요', '담당자에게 기기 등록을 부탁해 주세요.'],
      invalid: ['QR을 읽지 못했어요', '운동 기기 결과 화면의 QR을 다시 찍어 주세요.']
    }[r.code] || ['저장하지 못했어요', SA.msg(r.code)];
    show('<div class="big"><div class="mark no">' + QR + '</div><h1>' + M[0] + '</h1><p>' + M[1] + '</p><button class="btn" id="a">' + (M[2] || '다시 찍기') + '</button><button class="btn line" id="ok">처음으로</button></div>');
    on('a', function () { r.code === 'network' || r.code === 'server' ? claim(q, confirm) : scan(); }); on('ok', home);
  }
  function other(help) {
    show('<div class="big"><div class="mark no">' + NO + '</div><h1>다른 사람의 정보입니다.</h1><p>본인이 운동한 결과만 저장할 수 있어요.</p>' + (help ? '<p class="note">내 운동이 맞다면 운동실 담당자에게 말씀해 주세요. 확인하고 저장해 드려요.</p>' : '') + '<button class="btn" id="ok">확인</button></div>');
    on('ok', home);
  }

  // ---- 카메라 ----
  var stream = null, timer = 0;
  function stopScan() { clearTimeout(timer); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; $('scan').hidden = true; $('scan').innerHTML = ''; }
  function found(text) {
    var q = String(text).split('#').pop().trim();
    if (!/^[1-4]\.[A-Za-z0-9_-]{22}\./.test(q) && q.indexOf('demo:') !== 0) return false;
    stopScan(); if (navigator.vibrate) navigator.vibrate(80); claim(q); return true;
  }
  async function reader() {
    if ('BarcodeDetector' in window) try { if ((await BarcodeDetector.getSupportedFormats()).indexOf('qr_code') >= 0) { var b = new BarcodeDetector({ formats: ['qr_code'] }); return async function (src) { var r = await b.detect(src); return r[0] && r[0].rawValue; }; } } catch (e) {}
    if (!window.jsQR) await new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'assets/jsQR.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    var c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    return async function (src) { var w = src.videoWidth || src.width, h = src.videoHeight || src.height, k = Math.min(1, 1000 / Math.max(w, h)); if (!w) return null; c.width = w * k; c.height = h * k; x.drawImage(src, 0, 0, c.width, c.height); var r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); return r && r.data; };
  }
  async function scan() {
    var s = $('scan'); s.hidden = false;
    s.innerHTML = '<h1>기기 화면의 QR을<br>네모 안에 비춰 주세요</h1><div class="view" id="view">' + (SA.demo ? '<p>체험판에서는 카메라 대신<br>아래 단추로 해 보세요.</p>' : '<video id="v" playsinline muted></video><i></i>') + '</div><div class="err" id="serr" role="alert" hidden></div>'
      + (SA.demo ? '<button class="btn" id="d1">내가 운동한 QR</button><button class="btn" id="d2">다른 사람의 QR</button>' : '<label class="btn line" for="file" style="cursor:pointer">사진으로 읽기</label><input id="file" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px">') + '<button class="btn line" id="x">닫기</button>';
    on('x', stopScan); $('x').focus();
    if (SA.demo) { on('d1', function () { found('demo:mine'); }); on('d2', function () { found('demo:other'); }); return; }
    var say = function (t) { var e = $('serr'); if (e) { e.textContent = t; e.hidden = false; } }, read;
    try { read = await reader(); } catch (e) { return say('인터넷 연결을 확인하고 다시 해 주세요.'); }
    $('file').addEventListener('change', async function () { try { var b = await createImageBitmap(this.files[0]), t = await read(b); if (!t || !found(t)) say('사진에서 QR을 찾지 못했어요. QR이 크게 나오게 다시 찍어 주세요.'); } catch (e) { say('사진을 읽지 못했어요.'); } this.value = ''; });
    try {
      var st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
      if (s.hidden || !$('v')) return st.getTracks().forEach(function (t) { t.stop(); });
      stream = st; var v = $('v'); v.srcObject = st; await v.play();
      (async function loop() { if (!stream) return; try { var t = await read(v); if (t && found(t)) return; if (t) say('운동 기기의 QR이 아니에요.'); } catch (e) {} timer = setTimeout(loop, 200); })();
    } catch (e) { say('카메라를 켤 수 없어요. 휴대폰 설정에서 카메라를 허용하거나 "사진으로 읽기"를 눌러 주세요.'); }
  }

  // ---- 예전 QR(버전 1·2): 이용자 번호가 없어 저장할 수 없으므로 지금처럼 결과만 보여 준다 ----
  function legacy(q) {
    var p = q.split('.'), I = /^\d{1,9}$/, items;
    if (p[0] === '1' && p.length === 11) items = [[p[6], p[7], p[8], p[9]]]; else if (p[0] === '2' && p.length === 8) items = p[6].split('!').map(function (x) { return x.split('~').slice(1); });
    if (!items || !items.every(function (x) { return I.test(x[0]) && I.test(x[1]) && I.test(x[2]) && /^[cie]$/.test(x[3]); })) return false;
    var at = new Date(+p[3] * 1000).toISOString(), s = { seconds: 0, kcal10: 0, fish: 0 }; items.forEach(function (x) { s.seconds += +x[0]; s.kcal10 += +x[1]; s.fish += +x[2]; });
    show(brand + '<h1>' + (items.every(function (x) { return x[3] === 'c'; }) ? '운동을 마쳤어요' : '여기까지 잘하셨어요') + '</h1><p class="soft">' + SA.date(at) + ' ' + SA.time(at) + '</p>' + sumList(s) + '<p class="note" style="margin-top:20px">이 기기는 아직 내 기록에 저장할 수 없어요. 화면을 캡처해 두시면 보관할 수 있어요.</p><button class="btn line" id="ok">내 기록 보기</button>');
    on('ok', start); return true;
  }

  function start() { token ? (pending ? enter(token) : home()) : welcome(); }
  function fromHash() {
    var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    if (!/^[1-4]\./.test(h)) return false;
    history.replaceState(null, '', location.pathname + location.search);   // 새로 고쳐도 다시 저장하지 않게 주소에서 지운다
    if (/^[12]\./.test(h) && legacy(h)) return true;
    setPending(h); start(); return true;
  }
  document.querySelector('nav').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) ({ home: home, list: list, info: info })[b.dataset.go](); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('scan').hidden) stopScan(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && stream) stopScan(); });
  window.addEventListener('hashchange', fromHash);
  pending = SA.session.get('sa_qr');
  if (!fromHash()) start();
})();
