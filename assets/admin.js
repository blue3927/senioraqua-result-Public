// 관리자 웹. 화면: 대시보드 / 이용자 / 운동 기록 / 확인 필요 / 설정(본사만)
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, esc = SA.esc, main = $('main'), dlg = $('dlg');
  var token = SA.session.get('sa_admin'), me = null, facs = [], S = { page: 'dash', fac: null, days: 30, metric: 'people', q: '', from: null, to: null };
  $('demo').hidden = !SA.demo;
  var BR = SA.fish + '<span>시니어 아쿠아<br>관리자</span>'; $('brand').innerHTML = BR;
  var MSG = { login_failed: '아이디나 비밀번호가 맞지 않습니다.', locked: '여러 번 틀려 10분 동안 잠겼습니다.', locked_admin: '계정이 잠겼습니다. 본사 관리자에게 문의해 주세요.', weak_password: '비밀번호는 10자 이상, 이전과 다르게 정해 주세요.', bad_name: '이름을 확인해 주세요.', exists: '이미 등록된 이름입니다.', bad_device: '기기 번호는 영문, 숫자, 줄표(-)만 쓸 수 있습니다.', bad_secret: '기기 비밀키가 맞지 않습니다. device_secret.txt 내용을 그대로 붙여 넣어 주세요.', need_facility: '시설을 골라 주세요.', bad_login: '아이디는 영문 소문자와 숫자로 4자 이상 적어 주세요.', self: '지금 쓰는 본인 계정은 본사 권한을 빼거나 멈출 수 없습니다.', taken: '이 이용자 번호는 이미 다른 회원에게 연결돼 있습니다.', forbidden: '본사 관리자만 할 수 있습니다.', not_found: '찾을 수 없습니다. 목록을 새로 고쳐 주세요.', bad_range: '기간을 확인해 주세요. 1년까지 볼 수 있습니다.', network: '인터넷 연결을 확인해 주세요.' };
  var msg = function (c) { return MSG[c] || '처리하지 못했습니다. 잠시 후 다시 해 주세요.'; };
  function toast(t) { var e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 2800); }
  async function call(fn, a) { var r = await SA.rpc(fn, Object.assign({ p_token: token }, a)); if (r.code === 'login_required') { out(); throw r; } return r; }
  function on(root, sel, fn, ev) { root.querySelectorAll(sel).forEach(function (e) { e.addEventListener(ev || 'click', function (v) { fn(e, v); }); }); }
  function opt(list, v, first) { return (first ? '<option value="">' + first + '</option>' : '') + list.map(function (f) { return '<option value="' + esc(f.id) + '"' + (String(f.id) === String(v) ? ' selected' : '') + '>' + esc(f.name) + '</option>'; }).join(''); }
  function out() { token = null; me = null; SA.session.set('sa_admin', null); if (dlg.open) dlg.close(); $('app').hidden = true; login(); }

  // ---- 로그인 ----
  function login() {
    $('login').innerHTML = '<div class="enter"><div class="brand">' + BR + '</div><h1>관리자 로그인</h1><form><label for="lid">아이디</label><input class="in" id="lid" autocomplete="username" autocapitalize="none"><label for="lpw">비밀번호</label><input class="in" id="lpw" type="password" autocomplete="current-password"><div class="err" role="alert" hidden></div><button class="btn main">로그인</button></form>' + (SA.demo ? '<button class="btn" data-d="hq">본사 관리자로 둘러보기</button><button class="btn" data-d="haetsal">시설 관리자로 둘러보기</button>' : '') + '</div>';
    var go = async function (id, pw) { var r = await SA.rpc('sa_admin_login', { p_login: id, p_password: pw }); if (!r.ok) { var e = $('login').querySelector('.err'); e.textContent = msg(r.code); e.hidden = false; return; } token = r.token; SA.session.set('sa_admin', token); $('login').innerHTML = ''; r.must_change ? password(true, pw) : boot(); };
    $('login').querySelector('form').addEventListener('submit', async function (e) { e.preventDefault(); var b = e.target.querySelector('button'); b.disabled = true; await go($('lid').value, $('lpw').value); b.disabled = false; });
    on($('login'), '[data-d]', function (b) { go(b.dataset.d, ''); });
    if (!SA.demo) $('lid').focus();
  }
  function password(first, old) {
    modal('<h2>비밀번호 바꾸기</h2>' + (first ? '<p class="soft">처음 받은 비밀번호는 바꿔야 쓸 수 있습니다.</p>' : '<label for="o">지금 비밀번호</label><input class="in" id="o" type="password" autocomplete="current-password">') + '<label for="n">새 비밀번호 (10자 이상)</label><input class="in" id="n" type="password" autocomplete="new-password"><label for="n2">새 비밀번호 한 번 더</label><input class="in" id="n2" type="password" autocomplete="new-password">', '바꾸기', async function () {
      if ($('n').value !== $('n2').value) return '새 비밀번호 두 개가 서로 다릅니다.';
      var r = await call('sa_admin_change_password', { p_old: first ? old : $('o').value, p_new: $('n').value }); if (!r.ok) return msg(r.code); toast('비밀번호를 바꿨습니다.'); if (first) boot();
    }, first ? { cancel: function () { out(); } } : null);
  }
  // 입력 창: ok()가 문자열을 돌려주면 오류로 보여 주고 창을 열어 둔다
  function modal(body, label, ok, o) {
    o = o || {}; dlg.innerHTML = '<form>' + body + '<div class="err" role="alert" hidden></div><div class="row">' + (o.only ? '' : '<button type="button" class="btn" data-x>취소</button>') + '<button class="btn ' + (o.red ? 'red' : 'main') + '">' + label + '</button></div></form>';
    var close = function () { dlg.close(); if (o.cancel) o.cancel(); };
    on(dlg, '[data-x]', close); dlg.oncancel = function (e) { if (o.cancel || o.only) e.preventDefault(); if (o.cancel) close(); };
    dlg.querySelector('form').addEventListener('submit', async function (e) { e.preventDefault(); var b = e.target.querySelector('.row .btn:last-child'); b.disabled = true; var m; try { m = ok && await ok(); } catch (x) { return; } b.disabled = false; if (typeof m === 'string') { var d = dlg.querySelector('.err'); d.textContent = m; d.hidden = false; } else if (!(m && m.stay)) dlg.close(); });
    if (!dlg.open) dlg.showModal();
  }

  // ---- 틀 ----
  async function boot() { try { var d = await call('sa_admin_dashboard', { p_facility: S.fac, p_days: S.days }); if (!d.ok) return out(); me = d.me; facs = d.facilities; $('app').hidden = false; S.to = d.today; S.from = SA.addDays(d.today, -29); S.page = 'dash'; nav(d.pending); dash(d); } catch (e) {} }
  function nav(pending) {
    if (pending != null) nav.p = pending;
    var L = [['dash', '대시보드'], ['members', '이용자'], ['records', '운동 기록'], ['denials', '확인 필요']]; if (me.role === 'hq') L.push(['setup', '설정']);
    $('nav').innerHTML = L.map(function (x) { return '<button data-p="' + x[0] + '"' + (S.page === x[0] ? ' aria-current="page"' : '') + '>' + x[1] + (x[0] === 'denials' && nav.p ? '<span class="cnt">' + nav.p + '</span>' : '') + '</button>'; }).join('');
    on($('nav'), 'button', function (b) { go(b.dataset.p); });
    $('me').innerHTML = '<b>' + esc(me.name) + '</b>' + (me.role === 'hq' ? '본사 관리자' : esc(me.facility)) + '<br><button class="link" id="pw">비밀번호 변경</button> · <button class="link" id="lo">로그아웃</button>';
    $('pw').onclick = function () { password(false); }; $('lo').onclick = async function () { await SA.rpc('sa_logout', { p_token: token }); out(); };
  }
  var P = {};
  function go(p) { S.page = p; nav(); scrollTo(0, 0); P[p]().catch(function () {}); }
  function facSel() { return me.role === 'hq' ? '<select id="fac" aria-label="시설">' + opt(facs, S.fac, '전체 시설') + '</select>' : ''; }
  function bindFac() { if ($('fac')) $('fac').onchange = function () { S.fac = this.value ? +this.value : null; P[S.page](); }; }
  function bad(r) { main.innerHTML = '<div class="box"><p>' + msg(r.code) + '</p></div>'; }

  // ---- 대시보드 ----
  var MET = { people: ['운동한 사람', '명'], seconds: ['운동 시간', '분'], cycles: ['사이클', '회'] };
  P.dash = async function () { var d = await call('sa_admin_dashboard', { p_facility: S.fac, p_days: S.days }); if (S.page !== 'dash') return; if (!d.ok) return bad(d); facs = d.facilities; nav(d.pending); dash(d); };
  function num(s) { return SA.dur(s).replace(/(시간|분|초)/g, '<small>$1</small>'); }
  function delta(a, b, f) { if (!b) return '지난 기간 기록 없음'; var x = a - b; return '지난 기간보다 ' + (x === 0 ? '변화 없음' : f(Math.abs(x)) + (x > 0 ? ' 늘었어요' : ' 줄었어요')); }
  function dash(d) {
    var k = d.kpi, n = function (x) { return x + '명'; };
    main.innerHTML = '<div class="top"><div><h1>대시보드</h1><p class="soft">' + SA.day(d.today) + ' 기준, 앱에 저장된 기록</p></div><div class="tools">' + facSel() + '<div class="seg" role="group" aria-label="기간">' + [7, 30, 90].map(function (x) { return '<button data-d="' + x + '" aria-pressed="' + (x === S.days) + '">' + x + '일</button>'; }).join('') + '</div></div></div>'
      + (d.pending ? '<div class="alert"><span>본인 확인을 기다리는 기록이 ' + d.pending + '건 있습니다.</span><button class="btn" data-go="denials">확인하러 가기</button></div>' : '')
      + '<div class="kpi"><div class="hero"><p class="soft">오늘 운동한 사람</p><strong>' + k.today_people + '<small>명</small></strong><p>' + k.today_cycles + '사이클 · 등록 이용자 ' + k.members + '명</p></div>'
      + '<div><p class="soft">최근 ' + d.days + '일 운동한 사람</p><strong>' + k.active + '<small>명</small></strong><p class="soft">' + delta(k.active, k.active_prev, n) + '</p></div>'
      + '<div><p class="soft">최근 ' + d.days + '일 운동 시간</p><strong>' + num(k.seconds) + '</strong><p class="soft">' + delta(k.seconds, k.seconds_prev, function (s) { return SA.dur(Math.round(s / 60) * 60); }) + '</p></div>'
      + '<div><p class="soft">끝까지 마친 사이클</p><strong>' + (k.cycles ? Math.round(k.done / k.cycles * 100) + '<small>%</small>' : '-') + '</strong><p class="soft">' + k.cycles + '회 중 ' + k.done + '회</p></div></div>'
      + '<div class="grid"><section class="box"><div class="head"><h2>날짜별 ' + MET[S.metric][0] + ' <span class="soft">(' + MET[S.metric][1] + ')</span></h2><div class="seg" role="group" aria-label="볼 항목">' + Object.keys(MET).map(function (m) { return '<button data-m="' + m + '" aria-pressed="' + (m === S.metric) + '">' + MET[m][0] + '</button>'; }).join('') + '</div></div><div class="chart" id="ch"></div>'
      + '<details><summary>표로 보기</summary><div class="scroll"><table><thead><tr><th>날짜<th class="n">사람<th class="n">사이클<th class="n">운동 시간</thead><tbody>' + d.series.slice().reverse().map(function (x) { return '<tr><td>' + SA.day(x.day) + '<td class="n">' + x.people + '명<td class="n">' + x.cycles + '회<td class="n">' + SA.dur(x.seconds); }).join('') + '</tbody></table></div></details></section>'
      + '<section class="box"><div class="head"><h2>7일 넘게 쉬는 이용자</h2><span class="soft">' + d.quiet_count + '명</span></div>' + (d.quiet.length ? '<ul class="q">' + d.quiet.map(function (q) { return '<li><button data-id="' + esc(q.id) + '"><span><b>' + esc(q.name) + '</b> <span class="soft">' + esc(q.facility || '시설 미정') + '</span></span><span class="tag q">' + (q.last_day ? SA.diff(q.last_day, d.today) + '일째' : '기록 없음') + '</span></button>'; }).join('') + '</ul>' : '<p class="empty">모두 꾸준히 운동하고 있습니다.</p>') + '</section></div>'
      + (d.by_facility && d.by_facility.length ? '<section class="box" style="margin-top:18px"><div class="head"><h2>시설별 운동 시간</h2><span class="soft">최근 ' + d.days + '일</span></div><div class="hb">' + d.by_facility.map(function (f) { var mx = d.by_facility[0].seconds || 1; return '<button data-f="' + f.id + '"><div><span><b>' + esc(f.name) + '</b> <span class="soft">이용자 ' + f.members + '명 중 ' + f.active + '명 운동</span></span><b>' + SA.dur(f.seconds) + '</b></div><i style="width:' + f.seconds / mx * 100 + '%"></i></button>'; }).join('') + '</div></section>' : '');
    bindFac();
    on(main, '[data-d]', function (b) { S.days = +b.dataset.d; P.dash(); }); on(main, '[data-m]', function (b) { S.metric = b.dataset.m; dash(d); }); on(main, '[data-go]', function (b) { go(b.dataset.go); });
    on(main, '[data-id]', function (b) { member(b.dataset.id); }); on(main, '[data-f]', function (b) { S.fac = +b.dataset.f; P.dash(); scrollTo(0, 0); });
    bars($('ch'), d.series.map(function (x) { return { day: x.day, v: S.metric === 'seconds' ? x.seconds / 60 : x[S.metric], t: S.metric === 'seconds' ? SA.dur(x.seconds) : x[S.metric] + MET[S.metric][1] }; }));
  }
  function nice(m) { var p = Math.pow(10, Math.floor(Math.log10(m))), x = [1, 2, 2.5, 5, 10].map(function (k) { return k * p; }); return x.find(function (v) { return v >= m; }); }
  var cur = null; addEventListener('resize', function () { if (cur && document.contains(cur[0])) bars(cur[0], cur[1]); });
  function bars(el, D) {
    cur = [el, D]; if (!el.clientWidth) return; var W = el.clientWidth, H = 240, L = 40, B = 28, T = 26, mx = Math.max.apply(0, D.map(function (d) { return d.v; }));
    var top = mx ? nice(Math.max(mx, 4) / 4) * 4 : 4, x = function (i) { return L + (W - L) * i / D.length; }, w = (W - L) / D.length, y = function (v) { return T + (H - T - B) * (1 - v / top); }, bw = Math.min(24, Math.max(2, w - 2)), every = Math.ceil(D.length / Math.max(2, Math.floor((W - L) / 64))), s = '';
    for (var g = 0; g <= 4; g++) { var v = top / 4 * g; s += '<line x1="' + L + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--rule)"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v * 10) / 10 + '</text>'; }
    var big = D.findIndex(function (d) { return d.v === mx; });
    D.forEach(function (d, i) { var h = H - B - y(d.v), a = x(i) + (w - bw) / 2, r = Math.min(4, h, bw / 2), last = D.length - 1 - i;
      s += '<g tabindex="0" data-i="' + i + '" role="img" aria-label="' + SA.day(d.day) + ' ' + d.t + '"><rect class="hit" x="' + x(i) + '" y="' + T + '" width="' + w + '" height="' + (H - T - B) + '"/>' + (h > 0 ? '<path fill="var(--honey)" d="M' + a + ' ' + (H - B) + 'V' + (y(d.v) + r) + 'q0-' + r + ' ' + r + '-' + r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (H - B) + 'z"/>' : '') + '</g>';
      if (i === big && mx) s += '<text class="val" x="' + Math.min(W - 30, Math.max(L + 24, a + bw / 2)) + '" y="' + (y(d.v) - 7) + '" text-anchor="middle">' + d.t + '</text>';
      if (last % every === 0) s += '<text x="' + Math.min(W - 16, a + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + +d.day.slice(5, 7) + '/' + +d.day.slice(8) + '</text>'; });
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg><div class="tip" hidden></div>'; var tip = el.querySelector('.tip');
    var show = function (g) { var i = +g.dataset.i; tip.textContent = SA.day(D[i].day) + '  ' + D[i].t; tip.hidden = false; var c = x(i) + w / 2, half = tip.offsetWidth / 2; tip.style.left = Math.min(W - half, Math.max(half, c)) + 'px'; };
    on(el, 'g', show, 'pointerenter'); on(el, 'g', show, 'focus'); on(el, 'g', show, 'click'); el.onpointerleave = function () { tip.hidden = true; };
  }

  // ---- 이용자 ----
  P.members = async function () {
    if (S.page !== 'members') return;
    main.innerHTML = '<div class="top"><div><h1>이용자</h1><p class="soft" id="cn"></p></div><div class="tools">' + facSel() + '<input class="in" id="q" type="search" placeholder="이름이나 전화번호" aria-label="이용자 찾기" value="' + esc(S.q) + '"></div></div><div class="box"><div class="scroll" id="tb"></div></div>';
    bindFac(); var n = 0, load = async function () {
      var my = ++n, r = await call('sa_admin_members', { p_facility: S.fac, p_q: S.q }); if (my !== n || !$('tb')) return; if (!r.ok) return bad(r);
      $('cn').textContent = r.members.length + '명';
      $('tb').innerHTML = r.members.length ? '<table><thead><tr><th>이름<th class="hide">전화번호<th class="hide">시설<th>마지막 운동<th class="n">최근 7일<th class="n">최근 30일</thead><tbody>' + r.members.map(function (m) { var g = m.last_day ? SA.diff(m.last_day, r.today) : null; return '<tr class="go" data-id="' + esc(m.id) + '"><td><button>' + esc(m.name) + '</button><td class="hide">' + esc(m.phone) + '<td class="hide">' + esc(m.facility || '시설 미정') + '<td>' + (g === null ? '<span class="tag q">기록 없음</span>' : g === 0 ? '<span class="tag c">오늘</span>' : g < 7 ? g + '일 전' : '<span class="tag q">' + g + '일 전</span>') + '<td class="n">' + m.week_days + '일<td class="n">' + SA.dur(m.month_seconds); }).join('') + '</tbody></table>' : '<p class="empty">' + (S.q ? '찾는 이용자가 없습니다.' : '아직 등록한 이용자가 없습니다. 어르신이 앱에서 등록하고 첫 기록을 저장하면 나타납니다.') + '</p>';
      on($('tb'), 'tr.go', function (t) { member(t.dataset.id); });
    }, tm; $('q').oninput = function () { S.q = this.value; clearTimeout(tm); tm = setTimeout(function () { load().catch(function () {}); }, 250); };
    await load();
  };
  async function member(id) {
    var m; try { m = await call('sa_admin_member', { p_id: id }); } catch (e) { return; } if (!m.ok) return toast(msg(m.code));
    S.page = 'members'; nav(); scrollTo(0, 0);
    var R = m.records, sum = function (l) { return l.reduce(function (s, r) { return s + r.seconds; }, 0); }, from = SA.addDays(m.today, -29), m30 = R.filter(function (r) { return r.day >= from; }), days = function (l) { return new Set(l.map(function (r) { return r.day; })).size; }, D = [];
    for (var i = 0; i < 30; i++) { var d = SA.addDays(from, i), v = sum(m30.filter(function (r) { return r.day === d; })); D.push({ day: d, v: v / 60, t: SA.dur(v) }); }
    var done = m30.filter(function (r) { return r.status === 'c'; }).length;
    main.innerHTML = '<div class="top"><div><button class="link" id="bk">← 이용자 목록</button><h1>' + esc(m.name) + '</h1></div><div class="tools"><button class="btn" id="ed">정보 고치기</button><button class="btn" id="pn">숫자 4개 새로 주기</button></div></div>'
      + '<div class="kpi" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))"><div><p class="soft">최근 30일 운동한 날</p><strong>' + days(m30) + '<small>일</small></strong></div><div><p class="soft">최근 30일 운동 시간</p><strong>' + num(sum(m30)) + '</strong></div><div><p class="soft">끝까지 마친 사이클</p><strong>' + (m30.length ? Math.round(done / m30.length * 100) + '<small>%</small>' : '-') + '</strong></div><div><p class="soft">마지막 운동</p><strong>' + (R[0] ? SA.day(R[0].day).replace(/ \(.*/, '') : '-') + '</strong></div></div>'
      + '<div class="grid"><section class="box"><div class="head"><h2>날짜별 운동 시간 <span class="soft">(분, 최근 30일)</span></h2></div><div class="chart" id="ch"></div></section><section class="box"><div class="head"><h2>등록 정보</h2></div><dl class="dl"><dt>전화번호<dd>' + esc(m.phone.replace(/^(\d{3})(\d+)(\d{4})$/, '$1-$2-$3')) + '<dt>시설<dd>' + esc(m.facility || '시설 미정') + '<dt>등록일<dd>' + SA.date(m.created_at) + '<dt>메모<dd>' + (esc(m.memo) || '<span class="soft">없음</span>') + '<dt>연결 기기<dd>' + (m.links.length ? m.links.map(function (l, i) { return esc(l.label || l.device) + ' <button class="link" data-u="' + i + '">연결 끊기</button>'; }).join('<br>') : '<span class="soft">첫 기록을 저장하면 연결됩니다</span>') + (m.locked ? '<dt>로그인<dd><span class="tag q">잠김</span> 숫자를 새로 주면 풀립니다' : '') + '</dl></section></div>'
      + '<section class="box" style="margin-top:18px"><div class="head"><h2>운동 기록</h2><span class="soft">' + R.length + '건</span></div>' + recTable(R.slice(0, 200), false) + (R.length > 200 ? '<p class="soft">최근 200건만 보입니다. 전체는 "운동 기록"에서 내려받을 수 있습니다.</p>' : '') + '</section><div class="row"><button class="btn red" id="rm">이용자 삭제</button></div>';
    bars($('ch'), D); $('bk').onclick = function () { go('members'); };
    $('ed').onclick = function () { modal('<h2>정보 고치기</h2><label for="n">이름 (게임기에서 고르는 이름과 같게)</label><input class="in" id="n" value="' + esc(m.name) + '">' + (me.role === 'hq' ? '<label for="f">시설</label><select id="f">' + opt(facs, m.facility_id, '시설 미정') + '</select>' : '') + '<label for="t">메모</label><textarea class="in" id="t" maxlength="500">' + esc(m.memo) + '</textarea>', '저장', async function () { var r = await call('sa_admin_member_save', { p_id: id, p_name: $('n').value, p_memo: $('t').value, p_facility: $('f') && $('f').value ? +$('f').value : null }); if (!r.ok) return msg(r.code); toast('저장했습니다.'); member(id); }); };
    $('pn').onclick = function () { modal('<h2>숫자 4개를 새로 줄까요?</h2><p>' + esc(m.name) + ' 님이 쓰던 숫자는 더 이상 쓸 수 없고, 휴대폰에서 다시 로그인해야 합니다. 본인이 맞는지 확인한 뒤 진행해 주세요.</p>', '새 숫자 만들기', async function () { var r = await call('sa_admin_reset_pin', { p_id: id }); if (!r.ok) return msg(r.code); modal('<h2>새 숫자</h2><p>' + esc(m.name) + ' 님께 알려 드리세요. 이 창을 닫으면 다시 볼 수 없습니다.</p><div class="pin">' + esc(r.pin) + '</div>', '확인', null, { only: true }); return { stay: true }; }); };
    $('rm').onclick = function () { modal('<h2>' + esc(m.name) + ' 님을 삭제할까요?</h2><p>등록 정보와 운동 기록 ' + R.length + '건이 모두 지워지고 되돌릴 수 없습니다.</p><label for="cf">확인을 위해 이름을 적어 주세요</label><input class="in" id="cf" autocomplete="off">', '모두 삭제', async function () { if ($('cf').value.trim() !== m.name) return '이름이 다릅니다.'; var r = await call('sa_admin_member_delete', { p_id: id }); if (!r.ok) return msg(r.code); toast('삭제했습니다.'); go('members'); }, { red: true }); };
    on(main, '[data-u]', function (b) { var l = m.links[+b.dataset.u]; modal('<h2>기기 연결을 끊을까요?</h2><p>저장된 기록은 그대로 남습니다. 다음에 QR을 찍을 때 본인 확인을 다시 합니다.</p>', '연결 끊기', async function () { var r = await call('sa_admin_unlink', { p_id: id, p_device: l.device, p_ucode: l.ucode }); if (!r.ok) return msg(r.code); member(id); }); });
  }
  function recTable(R, who) {
    if (!R.length) return '<p class="empty">이 기간에 저장된 기록이 없습니다.</p>';
    return '<div class="scroll"><table><thead><tr><th>날짜와 시각' + (who ? '<th>이름<th class="hide">시설' : '') + '<th class="n">운동 시간<th class="n">추정 칼로리<th class="n">물고기<th>결과<th class="hide">기기</thead><tbody>' + R.map(function (r) { return '<tr><td>' + SA.day(r.day) + ' ' + SA.time(r.at) + (who ? '<td><button class="link" data-id="' + esc(r.member_id) + '">' + esc(r.name) + '</button><td class="hide">' + esc(r.facility || '시설 미정') : '') + '<td class="n">' + SA.dur(r.seconds) + '<td class="n">' + SA.kcal(r.kcal10) + ' kcal<td class="n">' + r.fish + '마리<td><span class="tag ' + r.status + '">' + SA.status[r.status] + '</span><td class="hide">' + esc(r.device); }).join('') + '</tbody></table></div>';
  }

  // ---- 운동 기록 ----
  P.records = async function () {
    main.innerHTML = '<div class="top"><div><h1>운동 기록</h1><p class="soft" id="cn"></p></div><div class="tools">' + facSel() + '<input class="in" type="date" id="a" aria-label="시작 날짜" value="' + S.from + '"><span>~</span><input class="in" type="date" id="b" aria-label="끝 날짜" value="' + S.to + '">' + (SA.demo ? '' : '<button class="btn" id="csv">엑셀용으로 내려받기</button>') + '</div></div><div class="box" id="tb"></div>';
    bindFac(); $('a').onchange = $('b').onchange = function () { S.from = $('a').value; S.to = $('b').value; P.records(); };
    var r = await call('sa_admin_records', { p_facility: S.fac, p_from: S.from || null, p_to: S.to || null }); if (!$('tb') || S.page !== 'records') return; if (!r.ok) { $('tb').innerHTML = '<p class="empty">' + msg(r.code) + '</p>'; return; }
    var R = r.records, page = 100, t = R.reduce(function (s, x) { return s + x.seconds; }, 0);
    $('cn').textContent = R.length.toLocaleString() + '건 · 모두 ' + SA.dur(t) + (R.length >= r.limit ? ' (최근 ' + r.limit + '건까지만 보입니다. 기간을 줄여 주세요)' : '');
    var draw = function () { $('tb').innerHTML = recTable(R.slice(0, page), true) + (R.length > page ? '<div class="row"><button class="btn" id="mo">더 보기 (' + (R.length - page) + '건 남음)</button></div>' : ''); on($('tb'), '[data-id]', function (b) { member(b.dataset.id); }); if ($('mo')) $('mo').onclick = function () { page += 200; draw(); }; }; draw();
    if ($('csv')) $('csv').onclick = function () {
      var q = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      var L = [['날짜', '시각', '이름', '시설', '기기', '운동 시간(초)', '추정 칼로리(kcal)', '잡은 물고기', '결과']].concat(R.map(function (x) { return [x.day, SA.time(x.at), x.name, x.facility, x.device, x.seconds, x.kcal10 / 10, x.fish, SA.status[x.status]]; }));
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + L.map(function (l) { return l.map(q).join(','); }).join('\r\n')], { type: 'text/csv' })); a.download = '운동기록_' + S.from + '_' + S.to + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    };
  };

  // ---- 확인 필요 ----
  var WHY = { name: ['이름이 다름', '앱에 적은 이름과 게임기에서 고른 이름이 다릅니다.'], second: ['번호가 다름', '이 회원은 같은 게임기에서 이미 다른 이용자 번호를 쓰고 있습니다. 이름이 같은 다른 분일 수 있습니다.'], taken: ['남의 QR', '이미 다른 회원에게 연결된 QR입니다.'] };
  P.denials = async function () {
    var r = await call('sa_admin_denials', { p_facility: S.fac }); if (S.page !== 'denials') return; if (!r.ok) return bad(r); nav(r.items.filter(function (x) { return x.reason !== 'taken'; }).length);
    main.innerHTML = '<div class="top"><div><h1>확인 필요</h1><p class="soft">앱에서 "다른 사람의 정보입니다."가 나온 경우입니다. 본인이 맞으면 연결해 주세요.</p></div><div class="tools">' + facSel() + '</div></div><div class="box">' + (r.items.length ? '<div class="scroll"><table><thead><tr><th>찍은 회원<th>이유<th>운동한 때<th class="hide">기기<th></thead><tbody>' + r.items.map(function (x) { return '<tr><td><b>' + esc(x.name) + '</b> <span class="soft">끝 ' + esc(x.phone4) + '</span><td style="white-space:normal;min-width:190px"><span class="tag ' + (x.reason === 'taken' ? '' : 'i') + '">' + WHY[x.reason][0] + '</span><br><span class="soft">' + WHY[x.reason][1] + '</span><td>' + SA.date(x.ended_at) + '<br>' + SA.time(x.ended_at) + '<td class="hide">' + esc(x.device) + '<td class="n">' + (x.reason === 'taken' ? '' : '<button class="btn main" data-y="' + x.id + '">본인 맞음</button> ') + '<button class="btn" data-n="' + x.id + '">' + (x.reason === 'taken' ? '목록에서 지우기' : '본인 아님') + '</button>'; }).join('') + '</tbody></table></div>' : '<p class="empty">확인할 기록이 없습니다.</p>') + '</div>';
    bindFac(); var send = async function (id, y) { var q = await call('sa_admin_resolve', { p_id: +id, p_approve: y }); if (!q.ok) return msg(q.code); toast(y ? '연결하고 기록 ' + q.saved + '건을 저장했습니다.' : '목록에서 지웠습니다.'); P.denials(); };
    on(main, '[data-y]', function (b) { var x = r.items.find(function (i) { return i.id === +b.dataset.y; }); modal('<h2>' + esc(x.name) + ' 님 본인이 맞나요?</h2><p>게임기에서 그 이름을 고르고 운동한 분이 맞는지 직접 확인해 주세요. 연결하면 막혔던 기록이 저장되고, 앞으로 이 번호의 기록도 이 회원에게 저장됩니다.</p>', '본인 맞음, 연결', function () { return send(x.id, true); }); });
    on(main, '[data-n]', function (b) { send(b.dataset.n, false).then(function (e) { if (e) toast(e); }).catch(function () {}); });
  };

  // ---- 설정(본사) ----
  P.setup = async function () {
    var r = await call('sa_admin_setup'); if (S.page !== 'setup') return; if (!r.ok) return bad(r); facs = r.facilities;
    var st = function (a) { return a ? '<span class="tag c">사용 중</span>' : '<span class="tag">멈춤</span>'; };
    main.innerHTML = '<div class="top"><div><h1>설정</h1><p class="soft">시설을 먼저 만들고, 기기와 시설 관리자를 연결해 주세요.</p></div></div>'
      + sec('시설', 'f', '시설 추가', '<th>이름<th>', r.facilities.map(function (f, i) { return '<td>' + esc(f.name) + ed('f', i); }))
      + sec('게임기', 'd', '게임기 추가', '<th>기기 번호<th>이름<th>시설<th>상태<th>', r.devices.map(function (d, i) { return '<td>' + esc(d.id) + '<td>' + esc(d.label) + '<td>' + esc(d.facility) + '<td>' + st(d.active) + ed('d', i); }))
      + sec('관리자 계정', 'a', '관리자 추가', '<th>아이디<th>이름<th>권한<th>상태<th>', r.admins.map(function (a, i) { return '<td>' + esc(a.login_id) + (a.me ? ' <span class="soft">(나)</span>' : '') + '<td>' + esc(a.name) + '<td>' + (a.role === 'hq' ? '본사' : esc(a.facility)) + '<td>' + (a.locked ? '<span class="tag q">잠김</span>' : st(a.active)) + ed('a', i); }));
    function ed(k, i) { return '<td class="n"><button class="link" data-e="' + k + i + '">고치기</button>'; }
    function sec(t, k, add, h, rows) { return '<section class="box"><div class="head"><h2>' + t + '</h2><button class="btn" data-e="' + k + '">' + add + '</button></div>' + (rows.length ? '<div class="scroll"><table><thead><tr>' + h + '</thead><tbody>' + rows.map(function (x) { return '<tr>' + x; }).join('') + '</tbody></table></div>' : '<p class="empty">아직 없습니다.</p>') + '</section>'; }
    var save = async function (fn, a) { var q = await call(fn, a); if (!q.ok) return msg(q.code); toast('저장했습니다.'); P.setup(); };
    var ck = function (x) { return '<label class="ck"><input type="checkbox" id="ac"' + (!x || x.active ? ' checked' : '') + '>사용 중</label>'; };
    on(main, '[data-e]', function (b) {
      var k = b.dataset.e[0], x = { f: r.facilities, d: r.devices, a: r.admins }[k][b.dataset.e.slice(1)]; if (b.dataset.e.length === 1) x = null;
      if (k === 'f') return modal('<h2>시설 ' + (x ? '고치기' : '추가') + '</h2><label for="n">시설 이름</label><input class="in" id="n" value="' + esc(x && x.name) + '">', '저장', function () { return save('sa_admin_facility_save', { p_id: x ? x.id : null, p_name: $('n').value }); });
      if (k === 'd') return modal('<h2>게임기 ' + (x ? '고치기' : '추가') + '</h2><label for="i">기기 번호</label><input class="in" id="i" placeholder="SF-REHAB-0001" value="' + esc(x && x.id) + '"' + (x ? ' readonly' : '') + '><label for="n">부르는 이름</label><input class="in" id="n" placeholder="1층 운동실" value="' + esc(x && x.label) + '"><label for="f">시설</label><select id="f">' + opt(facs, x && x.facility_id, '골라 주세요') + '</select><label for="s">기기 비밀키' + (x ? ' (바꿀 때만)' : '') + '</label><input class="in" id="s" type="password" autocomplete="off" placeholder="device_secret.txt 내용">' + ck(x), '저장', function () { return save('sa_admin_device_save', { p_id: $('i').value.trim(), p_label: $('n').value, p_facility: $('f').value ? +$('f').value : null, p_secret: $('s').value, p_active: $('ac').checked }); });
      modal('<h2>관리자 ' + (x ? '고치기' : '추가') + '</h2><label for="i">아이디</label><input class="in" id="i" autocapitalize="none" autocomplete="off" value="' + esc(x && x.login_id) + '"><label for="n">이름</label><input class="in" id="n" value="' + esc(x && x.name) + '"><label for="r">권한</label><select id="r"><option value="facility">시설 관리자 (자기 시설만)</option><option value="hq"' + (x && x.role === 'hq' ? ' selected' : '') + '>본사 관리자 (전체)</option></select><div id="fw"><label for="f">시설</label><select id="f">' + opt(facs, x && x.facility_id, '골라 주세요') + '</select></div><label for="p">' + (x ? '새 비밀번호 (바꿀 때만)' : '첫 비밀번호 (10자 이상, 첫 로그인 때 바꾸게 됩니다)') + '</label><input class="in" id="p" type="password" autocomplete="new-password">' + ck(x), '저장', function () { return save('sa_admin_account_save', { p_id: x ? x.id : null, p_login: $('i').value.trim().toLowerCase(), p_name: $('n').value, p_role: $('r').value, p_facility: $('f').value ? +$('f').value : null, p_password: $('p').value, p_active: $('ac').checked }); });
      var sync = function () { $('fw').hidden = $('r').value === 'hq'; }; $('r').onchange = sync; sync();
    });
  };
  token ? boot() : login();
})();
