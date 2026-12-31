// 체험판 전용 모의 서버. config.js 에 서버 주소를 넣으면 쓰이지 않는다. 이름·숫자는 모두 지어낸 예시다.
(function () {
  'use strict';
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var iso = function (d) { return d.toISOString(); }, now = Date.now(), DAY = 864e5;
  var kday = function (x) { return new Date(new Date(x).getTime() + 9 * 36e5).toISOString().slice(0, 10); };
  var today = kday(now);
  var fac = [{ id: 1, name: '햇살노인복지관' }, { id: 2, name: '푸른언덕요양원' }, { id: 3, name: '은빛데이케어센터' }];
  var dev = [{ id: 'SF-REHAB-0001', label: '1층 운동실', facility_id: 1, active: true }, { id: 'SF-REHAB-0002', label: '재활실', facility_id: 2, active: true }, { id: 'SF-REHAB-0003', label: '프로그램실', facility_id: 3, active: true }];
  var names = ['김영수', '이순자', '박철민', '최명희', '정운동', '한길동', '오말순', '강복남', '윤정숙', '임상호', '서춘자', '조병철', '신옥례', '홍기태', '문갑순', '배영자', '양동식', '권점례'];
  var mem = [], rec = [], sid = 0;
  function addRec(m, t, f) { var st = f && f.st || (rnd() < .86 ? 'c' : 'i'), s = f && f.s || Math.round(st === 'c' ? 260 + rnd() * 260 : 40 + rnd() * 120);
    var r = { id: 's' + (++sid), m: m, at: iso(new Date(t)), seconds: s, kcal10: Math.round(s * .35), fish: st === 'c' ? 15 : 2 + Math.floor(rnd() * 7), status: st }; rec.push(r); return r; }
  names.forEach(function (n, i) {
    var f = i < 8 ? 1 : i < 14 ? 2 : 3, freq = [.62, .5, .35, .7, .25, .45][i % 6], quiet = i === 6 || i === 12 || i === 15 ? 9 + i : 0;
    var m = { id: 'm' + i, name: n, phone: '010' + String(20000000 + i * 3714531).slice(0, 8), facility_id: f, memo: i === 1 ? '왼쪽 어깨가 불편하셔서 저항 끔으로 운동' : '', created_at: iso(new Date(now - 75 * DAY)), pin: '2580' };
    mem.push(m);
    for (var d = 70; d >= quiet; d--) { var t0 = new Date(kday(now - d * DAY) + 'T' + (10 + i % 5) + ':0' + i % 10 + ':00+09:00').getTime();
      var sun = new Date(kday(now - d * DAY) + 'T00:00:00Z').getUTCDay() === 0;
      if (t0 < now && !sun && rnd() < freq * (1.15 - d / 140)) { var c = 1 + Math.floor(rnd() * 3); while (c--) addRec(m, t0 + c * 9e5); } }
  });
  var den = [{ id: 1, reason: 'name', name: '이순자', phone4: mem[1].phone.slice(-4), device: '1층 운동실', facility_id: 1, m: mem[1], created_at: iso(new Date(now - 5e6)), ended_at: iso(new Date(now - 5.2e6)) },
    { id: 2, reason: 'taken', name: '한길동', phone4: mem[5].phone.slice(-4), device: '1층 운동실', facility_id: 1, m: mem[5], created_at: iso(new Date(now - 9e7)), ended_at: iso(new Date(now - 9.1e7)) }];
  var adm = [{ id: 'a1', login_id: 'hq', name: '본사 담당', role: 'hq', facility_id: null, active: true }, { id: 'a2', login_id: 'haetsal', name: '햇살 담당', role: 'facility', facility_id: 1, active: true }];
  var me = null, admin = null, linked = false, last = null;
  var fn = function (id) { var f = fac.find(function (x) { return x.id === +id; }); return f ? f.name : null; };
  var bad = function (c) { return { ok: false, code: c }; }, ok = function (o) { return Object.assign({ ok: true }, o); };
  var sum = function (a, k) { return a.reduce(function (s, x) { return s + x[k]; }, 0); }, uniq = function (a) { return new Set(a).size; };
  var norm = function (n) { return String(n || '').replace(/\s/g, ''); }, dig = function (n) { return String(n || '').replace(/\D/g, ''); };
  var of = function (m) { return rec.filter(function (r) { return r.m === m; }).sort(function (a, b) { return b.at < a.at ? -1 : 1; }); };
  var out = function (r) { return { id: r.id, at: r.at, day: kday(r.at), seconds: r.seconds, kcal10: r.kcal10, fish: r.fish, status: r.status, device: dev[(r.m.facility_id || 1) - 1].label }; };
  var F = {
    sa_signup: function (a) { var n = norm(a.p_name), p = dig(a.p_phone);
      if (!/^[가-힣A-Za-z]{2,20}$/.test(n)) return bad('bad_name'); if (!/^01[016789]\d{7,8}$/.test(p)) return bad('bad_phone');
      if (!/^\d{4}$/.test(a.p_pin)) return bad('bad_pin'); if (/^(\d)\1{3}$/.test(a.p_pin) || a.p_pin === '1234' || a.p_pin === p.slice(-4)) return bad('weak_pin');
      if (!a.p_consent) return bad('need_consent'); if (mem.some(function (m) { return m.phone === p; })) return bad('phone_exists');
      me = { id: 'm' + mem.length, name: n, phone: p, pin: a.p_pin, facility_id: null, memo: '', created_at: iso(new Date()) }; mem.push(me); linked = false; return ok({ token: 'demo', name: n }); },
    sa_login: function (a) { var m = mem.find(function (x) { return x.phone === dig(a.p_phone) && x.pin === a.p_pin; }); if (!m) return bad('login_failed'); me = m; linked = true; return ok({ token: 'demo', name: m.name }); },
    sa_logout: function () { me = null; return ok(); },
    sa_change_pin: function (a) { if (!me) return bad('login_required'); if (a.p_old !== me.pin) return bad('login_failed'); if (!/^\d{4}$/.test(a.p_new)) return bad('bad_pin'); me.pin = a.p_new; return ok(); },
    sa_me: function () { if (!me) return bad('login_required'); var r = of(me); return ok({ name: me.name, today: today, facility: fn(me.facility_id), total: { count: r.length, seconds: sum(r, 'seconds'), fish: sum(r, 'fish'), days: uniq(r.map(function (x) { return kday(x.at); })) }, records: r.map(out) }); },
    sa_claim: function (a) { if (!me) return bad('login_required'); if (a.p_qr === 'demo:other') return bad('other'); if (a.p_qr === 'demo:again' && last) return ok({ already: true, cycles: 1, seconds: last.seconds, kcal10: last.kcal10, fish: last.fish, at: last.at, done: last.status === 'c' ? 1 : 0 });
      if (a.p_qr !== 'demo:mine') return bad(/^[12]\./.test(a.p_qr) ? 'legacy' : 'invalid');
      if (!linked && !a.p_confirm) return Object.assign(bad('confirm'), { at: iso(new Date()), name: me.name, device: '1층 운동실' });
      linked = true; me.facility_id = me.facility_id || 1; last = addRec(me, Date.now()); return ok({ saved: 1, already: false, cycles: 1, seconds: last.seconds, kcal10: last.kcal10, fish: last.fish, at: last.at, done: last.status === 'c' ? 1 : 0 }); },
    sa_admin_login: function (a) { admin = adm.find(function (x) { return x.login_id === a.p_login; }); return admin ? ok({ token: 'demo', must_change: false }) : bad('login_failed'); },
    sa_admin_change_password: function () { return ok(); },
    sa_admin_dashboard: function (a) { var f = scope(a), n = a.p_days || 30, M = mem.filter(function (m) { return !f || m.facility_id === f; }), t0 = Date.parse(today);
      var R = rec.filter(function (r) { return M.indexOf(r.m) >= 0; }).map(function (r) { return { r: r, m: r.m, seconds: r.seconds, status: r.status, day: kday(r.at), ago: Math.round((t0 - Date.parse(kday(r.at))) / DAY) }; });
      var cur = R.filter(function (x) { return x.ago < n; }), prev = R.filter(function (x) { return x.ago >= n && x.ago < 2 * n; }), td = R.filter(function (x) { return x.ago === 0; }), P = function (l) { return uniq(l.map(function (x) { return x.m; })); };
      var series = []; for (var i = n - 1; i >= 0; i--) { var l = R.filter(function (x) { return x.ago === i; }); series.push({ day: new Date(t0 - i * DAY).toISOString().slice(0, 10), people: P(l), cycles: l.length, seconds: sum(l, 'seconds') }); }
      var q = M.map(function (m) { var l = R.filter(function (x) { return x.m === m; }); var g = l.length ? Math.min.apply(0, l.map(function (x) { return x.ago; })) : 999; return { id: m.id, name: m.name, g: g, last_day: l.length ? new Date(t0 - g * DAY).toISOString().slice(0, 10) : null, facility: fn(m.facility_id) }; }).filter(function (x) { return x.g >= 7; }).sort(function (x, y) { return y.g - x.g; });
      return ok({ today: today, days: n, me: { name: admin.name, role: admin.role, facility: fn(admin.facility_id) }, facilities: admin.role === 'hq' ? fac : fac.filter(function (x) { return x.id === admin.facility_id; }),
        kpi: { members: M.length, today_people: P(td), today_cycles: td.length, active: P(cur), active_prev: P(prev), seconds: sum(cur, 'seconds'), seconds_prev: sum(prev, 'seconds'), cycles: cur.length, done: cur.filter(function (x) { return x.status === 'c'; }).length },
        series: series, quiet: q.slice(0, 8), quiet_count: q.length, pending: dens(f).filter(function (d) { return d.reason !== 'taken'; }).length,
        by_facility: admin.role === 'hq' && !f ? fac.map(function (x) { var l = cur.filter(function (y) { return y.m.facility_id === x.id; }); return { id: x.id, name: x.name, members: mem.filter(function (m) { return m.facility_id === x.id; }).length, active: P(l), seconds: sum(l, 'seconds') }; }).sort(function (x, y) { return y.seconds - x.seconds; }) : null }); },
    sa_admin_members: function (a) { var f = scope(a), q = norm(a.p_q).replace(/-/g, ''); return ok({ today: today, members: mem.filter(function (m) { return (!f || m.facility_id === f) && (!q || m.name.indexOf(q) >= 0 || m.phone.indexOf(q) >= 0); }).map(function (m) { var l = of(m), ago = function (r) { return Math.round((Date.parse(today) - Date.parse(kday(r.at))) / DAY); };
      return { id: m.id, name: m.name, phone: m.phone.slice(0, 3) + '-****-' + m.phone.slice(-4), facility: fn(m.facility_id), last_at: l[0] && l[0].at, last_day: l[0] ? kday(l[0].at) : null, week_days: uniq(l.filter(function (r) { return ago(r) < 7; }).map(function (r) { return kday(r.at); })), month_seconds: sum(l.filter(function (r) { return ago(r) < 30; }), 'seconds'), cycles: l.length }; }).sort(function (x, y) { return (y.last_at || '') < (x.last_at || '') ? -1 : 1; }) }); },
    sa_admin_member: function (a) { var m = mem.find(function (x) { return x.id === a.p_id; }); return m ? ok({ today: today, id: m.id, name: m.name, phone: m.phone, memo: m.memo, facility_id: m.facility_id, facility: fn(m.facility_id), created_at: m.created_at, locked: false, links: m.unl ? [] : [{ device: dev[m.facility_id - 1].id, label: dev[m.facility_id - 1].label, ucode: 'demo', at: m.created_at }], records: of(m).map(out) }) : bad('not_found'); },
    sa_admin_member_save: function (a) { var m = mem.find(function (x) { return x.id === a.p_id; }); if (norm(a.p_name).length < 2) return bad('bad_name'); m.name = norm(a.p_name); m.memo = a.p_memo; if (admin.role === 'hq' && a.p_facility) m.facility_id = +a.p_facility; return ok(); },
    sa_admin_reset_pin: function (a) { var m = mem.find(function (x) { return x.id === a.p_id; }); m.pin = String(3000 + Math.floor(Math.random() * 6000)); return ok({ pin: m.pin }); },
    sa_admin_member_delete: function (a) { var i = mem.findIndex(function (x) { return x.id === a.p_id; }), m = mem[i]; mem.splice(i, 1); rec = rec.filter(function (r) { return r.m !== m; }); den = den.filter(function (d) { return d.m !== m; }); return ok(); },
    sa_admin_unlink: function (a) { mem.find(function (x) { return x.id === a.p_id; }).unl = true; return ok(); },
    sa_admin_records: function (a) { var f = scope(a); return ok({ limit: 5000, records: rec.filter(function (r) { var d = kday(r.at); return mem.indexOf(r.m) >= 0 && (!f || r.m.facility_id === f) && d >= a.p_from && d <= a.p_to; }).sort(function (x, y) { return y.at < x.at ? -1 : 1; }).map(function (r) { return Object.assign(out(r), { member_id: r.m.id, name: r.m.name, facility: fn(r.m.facility_id) }); }) }); },
    sa_admin_denials: function (a) { return ok({ items: dens(scope(a)).map(function (d) { return { id: d.id, reason: d.reason, name: d.name, phone4: d.phone4, device: d.device, facility: fn(d.facility_id), created_at: d.created_at, ended_at: d.ended_at }; }) }); },
    sa_admin_resolve: function (a) { var d = den.find(function (x) { return x.id === a.p_id; }); den = den.filter(function (x) { return x !== d; }); if (a.p_approve) addRec(d.m, Date.parse(d.ended_at)); return ok({ saved: a.p_approve ? 1 : 0 }); },
    sa_admin_setup: function () { return admin.role !== 'hq' ? bad('forbidden') : ok({ facilities: fac, devices: dev.map(function (d) { return Object.assign({ facility: fn(d.facility_id) }, d); }), admins: adm.map(function (x) { return Object.assign({ facility: fn(x.facility_id), me: x === admin }, x); }) }); },
    sa_admin_facility_save: function (a) { var n = String(a.p_name || '').trim(); if (!n) return bad('bad_name'); if (a.p_id) fac.find(function (x) { return x.id === +a.p_id; }).name = n; else fac.push({ id: fac.length + 1, name: n }); return ok(); },
    sa_admin_device_save: function (a) { var d = dev.find(function (x) { return x.id === a.p_id; }); if (!/^[A-Za-z0-9-]{1,24}$/.test(a.p_id)) return bad('bad_device'); if (!d) { if (!a.p_secret) return bad('bad_secret'); dev.push(d = { id: a.p_id }); } d.label = a.p_label; d.facility_id = +a.p_facility; d.active = a.p_active; return ok(); },
    sa_admin_account_save: function (a) { var x = adm.find(function (y) { return y.id === a.p_id; }); if (!/^[a-z0-9._-]{4,30}$/.test(a.p_login) && !x) return bad('bad_login'); if (!x && (a.p_password || '').length < 10) return bad('weak_password'); if (!x) adm.push(x = { id: 'a' + (adm.length + 1) }); x.login_id = a.p_login; x.name = a.p_name; x.role = a.p_role; x.facility_id = a.p_role === 'hq' ? null : +a.p_facility; x.active = a.p_active; return ok(); }
  };
  function scope(a) { return admin.role === 'hq' ? (a.p_facility ? +a.p_facility : null) : admin.facility_id; }
  function dens(f) { return den.filter(function (d) { return !f || d.facility_id === f; }); }
  window.SA_DEMO = function (name, a) { return new Promise(function (r) { setTimeout(function () { r(name.indexOf('sa_admin') === 0 && name !== 'sa_admin_login' && !admin ? bad('login_required') : JSON.parse(JSON.stringify(F[name](a)))); }, 120); }); };
  window.SA_DEMO_USER = { phone: mem[0].phone, pin: '2580' };
})();
