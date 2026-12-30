/* =====================================================================
 * 프로그램 연동 — 15개 프로그램에서 생긴 기록을 사업장 × 월로 읽어 리포트 칸을 채움
 *   읽는 순서: ① 통합 로그인 공유 서버(각 프로그램의 *_list 함수 — 그 사람 권한 안에서만) ② 이 기기에 저장된 같은 주소의 자료 ③ 예시 자료
 *   특히: 고객 불만처리(stcr) · 법률 대응(stlr) · 성과 관리(stpm) · 안전보건 관리(stsh) · 통합 출입관리(stac)
 *   원칙: 읽기만 함(원본 프로그램 자료는 고치지 않음) · 다른 프로그램의 「예시 자료」는 제외 · 급여 · 단가 · 손익은 읽지 않음
 * Designed & Developed by Rat Rae Choi
 * ===================================================================== */
const PURL = 'https://sadness500-boop.github.io/';
const LINKS = {
  stcr: { n: '고객 불만처리', ic: '📣', c: '#C0392B', url: PURL + 'S-Tec-Complaint-Response-System/', sec: 'vox', get: '접수된 불만 · 요청 → ⑥ 요청 · 민원 처리', key: 1 },
  stlr: { n: '법률 대응 시스템', ic: '⚖', c: '#7A1E12', url: PURL + 'S-Tec-Legal-Response-System/', sec: 'law', get: '사안 발생 여부 · 건수만(검토 내용은 가져오지 않음) → 내부 검토본 · 공개 전 점검', key: 1 },
  stpm: { n: '성과 관리 시스템', ic: '📈', c: '#17552F', url: PURL + 'S-Tec-Performance-Management-System/', sec: 'work', get: '일일 실적 · 주요 작업 · 전후 사진 · 고객 평가 → ③ 업무 수행', key: 1 },
  stsh: { n: '안전보건 관리 시스템', ic: '⛑', c: '#C2410C', url: PURL + 'S-Tec-Safety-and-Health-Management-System/', sec: 'safe', get: 'TBM · 점검 · 교육 · 위험성평가 · 사고 → ④ 안전보건 · ⑤ 사건 · 사고', key: 1 },
  stac: { n: '통합 출입관리 시스템', ic: '🚧', c: '#0C2350', url: PURL + 'S-Tec-Integrated-Access-Control-System/', sec: 'gate', get: '방문자 · 차량 처리 건수(이름 · 번호판 제외) → 출입 관리', key: 1 },
  ams: { n: '근태관리', ic: '🗓', c: '#0B1F8A', url: PURL + 'Attendance-Management-Software/', sec: 'staff', get: '출근율 · 결원 · 대체근무 → ② 인력 운영' },
  roster: { n: '인원명부(통합관리)', ic: '👥', c: '#2F6FD0', url: PURL + 'S-Tec-Operations-and-Sales-Integrated-Management-System/', sec: 'staff', get: '사업장 인원 · 입사 · 퇴사 → ② 인력 운영' }
};
/* 나머지 프로그램과의 관계(설정 화면 안내표) */
const LINKS_ETC = [
  ['🗺', '사업장 현황 지도', '사업장 이름 · 주소 · 계약 업종 · 인원을 같은 목록으로 씀'], ['🏢', '통합관리 시스템(메인)', '회사·조직표 · 기준정보 · 로그인 · 관리범위 · 인원명부를 그대로 씀'],
  ['📘', '업무표준화 · 매뉴얼', '성과관리 업무 항목(업종별 표준)과 같은 이름을 씀'], ['📑', '제안서 제작시스템', '「📚 보관함」의 12개월 실적을 제안서 보관함으로 보냄'],
  ['🧭', '일일 점검 경로', '점검 기록을 사업장별로 모으는 공용 자료가 아직 없어, 리포트의 업무 수행 칸에 직접 추가'],
  ['🗃', '데이터 추출 프로그램', '고객사 요청자료 정리용 — 자동 연동 없음'],
  ['🔒', '용역인력 견적 · 업무량 산정 · 단기견적 · 손익관리', '단가 · 급여 · 손익은 고객사에 공개하지 않는 자료라 일부러 연결하지 않음']];

const nmEq = (a, b) => { a = nameKey(a); b = nameKey(b); return !!a && a === b; };
/* 다른 프로그램 기록의 사업장 → 이 프로그램 사업장 키(번호와 이름이 모두 맞을 때 우선, 아니면 이름으로) */
const RSV = new Map();
function resolveSite(key, name) {
  const ck = key + '|' + name; if (RSV.has(ck)) return RSV.get(ck);
  let out = ''; const s = SITE[key];
  if (s && (!name || nmEq(s.name, name) || nameKey(name).includes(nameKey(s.name)) || nameKey(s.name).includes(nameKey(name)))) out = key;
  else if (name) { const h = SITE_LIST.find(x => nmEq(x.name, name)); if (h) out = h.key; else { const n = nameKey(name), c = SITE_LIST.filter(x => { const k = nameKey(x.name); return k.length >= 4 && n.length >= 4 && (k.startsWith(n) || n.startsWith(k)); }); if (c.length === 1) out = c[0].key; } }
  RSV.set(ck, out); return out;
}
const lsJson = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
function mergeRows(a, b) { const m = new Map(); a.concat(b).forEach(x => { if (!x || !x.id) return; const c = m.get(x.id); if (!c || (c.at || '') < (x.at || '')) m.set(x.id, x); }); return [...m.values()]; }
const anyDate = t => { const m = /(20\d\d)\D{1,3}(\d{1,2})\D{1,3}(\d{1,2})/.exec(String(t || '')); return m ? `${m[1]}-${pad(m[2])}-${pad(m[3])}` : ''; };

const caseHash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
/* 통합 로그인 「내 기록 동기화」(sync_pull) — 다른 기기에서 쓴 성과 · 안전보건 · 출입 · 불만 · 법률 기록을 이 기기에서도 리포트에 씀 (5분 동안 다시 받지 않음) */
let SYNCED = null, SYNCED_AT = 0;
async function syncedAll(force) {
  if (SYNCED && !force && Date.now() - SYNCED_AT < 3e5) return SYNCED;
  const out = {}; if (!sbClient()) return (SYNCED = out);
  try { const all = await rpc('sync_pull'); (all || []).forEach(z => { if (z && z.k && /^(stec_pm_data|stec_sh_data|stec_ac_data|stcr_hist|stlr_hist)$/.test(z.k)) out[z.k] = z.v; }); SYNCED = out; SYNCED_AT = Date.now(); }
  catch (e) { SYNCED = SYNCED || out; }
  return SYNCED;
}
/* 두 저장본을 합침 — 같은 기록은 고친 시각(at)이 늦은 쪽 */
function mergeStore(a, b, keys) {
  a = a && typeof a === 'object' ? a : {}; b = b && typeof b === 'object' ? b : {}; const o = Object.assign({}, b, a);
  keys.forEach(k => { const m = Object.assign({}, b[k] || {}); Object.entries(a[k] || {}).forEach(([id, x]) => { const y = m[id]; if (!y || String((x && x.at) || '') >= String(y.at || '')) m[id] = x; }); o[k] = m; });
  o.usites = [].concat(a.usites || [], (b.usites || []).filter(u => !(a.usites || []).some(v => v.key === u.key)));
  return o;
}
function mergeHist(a, b) { a = Array.isArray(a) ? a : []; b = Array.isArray(b) ? b : []; const seen = new Set(a.map(h => h && h.at)); return a.concat(b.filter(h => h && !seen.has(h.at))); }
/* 월 원본 — 한 번 받아 두고 사업장마다 나눠 씀 */
const RAW = new Map();
async function loadMonth(ym, force) {
  if (!force && RAW.has(ym)) return RAW.get(ym);
  const r = ymRange(ym), src = {}, sb = sbClient(), D = CP.demo || {};
  const srv = async (code, fn, args, map) => { if (!sb) return []; try { const d = await rpc(fn, args); src[code] = src[code] || {}; src[code].srv = true; return (d || []).map(map); } catch (e) { src[code] = src[code] || {}; src[code].err = noFn(e) ? '서버 준비 전' : String(e.message || e).slice(0, 60); return []; } };
  const loc = (code, list) => { src[code] = src[code] || {}; if (list.length) src[code].loc = true; return list; };
  const fix = (x, key, name) => Object.assign({}, x, { _s: resolveSite(key || x.site || '', name || x.siteName || '') });
  const notSample = x => x && !x.sample && !String(x.site || '').startsWith('demo');

  const [pmS, shS, shK, acS, csS] = await Promise.all([
    srv('stpm', 'pm_list', { p_from: r.from, p_to: r.to }, x => Object.assign({}, x.data, { _k: x.kind, _s: resolveSite(x.site_key, x.site_name) })),
    srv('stsh', 'sh_list', { p_from: r.from, p_to: r.to }, x => Object.assign({}, x.data, { _k: x.kind, _s: resolveSite(x.site_key, x.site_name) })),
    srv('stsh', 'sh_kpi_list', { p_ym: ym }, x => Object.assign({ id: x.site_key }, x.data, { _s: resolveSite(x.site_key, x.site_name) })),
    srv('stac', 'ac_list', { p_kind: 'visits', p_from: r.from, p_to: r.to }, x => Object.assign({ id: x.id }, x.data, { _s: resolveSite((x.data || {}).site, (x.data || {}).siteName) })),
    srv('stcr', 'cp_case_list', { p_from: r.from, p_to: r.to }, x => ({ id: x.id, app: x.app, d: x.d, names: (x.data || {}).names || [], content: (x.data || {}).content || '', demand: (x.data || {}).demand || '', portalId: (x.data || {}).portalId || '', _s: resolveSite('b' + x.site_id, x.client) }))
  ]);
  /* 안정화: 이 기기에 없거나 오래된 다른 프로그램 기록은 통합 로그인 「내 기록 동기화」(PC · 휴대폰 · 태블릿 공통)에서 보충 */
  const SY = await syncedAll(force);
  const L = mergeStore(lsJson('stec_pm_data'), SY.stec_pm_data, ['recs', 'iss', 'csat']), H = mergeStore(lsJson('stec_sh_data'), SY.stec_sh_data, ['tbm', 'chk', 'ev', 'op', 'edu', 'co', 'ra']), A = mergeStore(lsJson('stec_ac_data'), SY.stec_ac_data, ['visits']);
  const pmL = loc('stpm', [].concat(Object.values(L.recs || {}).map(x => Object.assign({}, x, { _k: 'rec' })), Object.values(L.iss || {}).map(x => Object.assign({}, x, { _k: 'iss' })), Object.values(L.csat || {}).map(x => Object.assign({}, x, { _k: 'csat' })))
    .filter(x => notSample(x) && inYm(x.d, ym)).map(x => fix(x, x.site, (userSiteName(L, x.site)))));
  const shL = loc('stsh', ['tbm', 'chk', 'ev', 'op', 'edu', 'co', 'ra'].flatMap(k => Object.values(H[k] || {}).map(x => Object.assign({}, x, { _k: k }))).filter(x => notSample(x) && inYm(x.d, ym)).map(x => fix(x, x.site, userSiteName(H, x.site))));
  const acL = loc('stac', Object.values(A.visits || {}).filter(x => notSample(x) && inYm(x.d, ym)).map(x => fix(x, x.site, x.siteName)));
  const hist = (key, app) => mergeHist(lsJson(key), SY[key]).map((h, i) => { const f = h.f || {}; return { id: `${app}_l${i}_${h.at}`, app, d: anyDate(f.recvDate) || anyDate(h.at), names: h.names || [], content: app === 'stcr' ? f.content || '' : '', demand: app === 'stcr' ? f.demand || '' : '', portalId: f.portalId || '', _s: resolveSite(h.siteId ? 'b' + h.siteId : '', h.client) }; }).filter(x => inYm(x.d, ym));
  const crL = loc('stcr', hist('stcr_hist', 'stcr')), lrL = loc('stlr', hist('stlr_hist', 'stlr'));
  src.stlr = Object.assign({}, src.stlr, src.stcr && src.stcr.srv ? { srv: true } : {}, src.stcr && src.stcr.err ? { err: src.stcr.err } : {});
  // 불만 · 법률: 서버와 이 기기에 같은 건이 있으면 한 번만
  const dd = (a, b) => { const k = x => [x._s, x.d, (x.names || []).join()].join('|'), seen = new Set(a.map(k)); return a.concat(b.filter(x => !seen.has(k(x)))); };
  const dem = c => ((D[c] || []).filter(x => inYm(x.d || x.ym, ym)).map(x => Object.assign({ _s: x.site }, x)));
  const R = { ym, at: new Date().toISOString(), src,
    pm: mergeRows(pmS.filter(x => inYm(x.d, ym)), pmL).concat(dem('stpm')), sh: mergeRows(shS.filter(x => inYm(x.d, ym)), shL).concat(dem('stsh')), kpi: shK.concat(dem('shkpi')), ac: mergeRows(acS, acL).concat(dem('stac')),
    cr: dd(csS.filter(x => x.app === 'stcr'), crL).concat(dem('stcr')), lr: dd(csS.filter(x => x.app === 'stlr'), lrL).concat(dem('stlr')), am: amsMonth(ym, src).concat(dem('ams')), ros: null };
  R.ros = await rosterMonth(ym, src);
  [R.cr, R.lr].forEach(a => a.forEach(x => { x.id = `${x.app || 'stcr'}_${caseHash([x._s, x.d, (x.names || []).join()].join('|'))}`; }));   // 서버 · 이 기기 어느 쪽에서 읽어도 같은 번호
  RAW.set(ym, R); return R;
}
function userSiteName(store, key) { const u = (store.usites || []).find(x => x.key === key); return u ? u.name : ''; }

/* 근태관리(이 기기에 열려 있는 근태 자료) — 근무조 순환 + 변경 근태로 계획 근무 · 결원 · 대체근무 집계 */
function amsMonth(ym, src) {
  const S = lsJson('ams_v1_state'); src.ams = {}; if (!S || !Array.isArray(S.emps) || !Array.isArray(S.codes)) return [];
  src.ams.loc = true;
  const code = {}, sym = {}, hol = new Set((S.holidays || []).map(h => h.d)), by = {}; S.codes.forEach(c => code[c.id] = c); (S.symbols || []).forEach(s => sym[s.k] = s.t);
  const DN = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5), md = (a, n) => ((a % n) + n) % n;
  const [y, m] = ym.split('-').map(Number), last = new Date(y, m, 0).getDate(), td = today(), site = {}; (S.sites || []).forEach(s => site[s.id] = s);
  S.emps.forEach(e => {
    const st = site[e.site]; if (!st) return; const o = by[e.site] = by[e.site] || { id: 'ams_' + e.site, _s: resolveSite('', st.name), plan: 0, bad: 0, lv: 0, sub: 0, hc: 0, touched: 0 };
    let a = null; (e.hist || []).slice().sort((p, q) => p.from < q.from ? -1 : 1).forEach(h => { if (h.from <= ym) a = h; }); a = a || (e.hist || [])[0]; const c = a && code[a.code]; let on = false;
    for (let d = 1; d <= last; d++) {
      const ds = `${ym}-${pad(d)}`; if (ds > td || (e.hire && ds < e.hire) || (e.leave && ds > e.leave)) continue; on = true;
      const ov = (e.ov || {})[ds], daily = c && /^-+$/.test(c.seq || ''); let p = '';
      if (c && c.seq && !daily) { p = c.seq[md(DN(ds) - DN(c.anchor) + (a.jo || 0), c.seq.length)]; if (c.hol && hol.has(ds)) p = 'D'; const mm = st.pat && st.pat.on && st.pat.man && st.pat.man[e.id] && st.pat.man[e.id][ds]; if (mm && mm !== '=') p = mm; }
      const work = /^[ABK]$/.test(p); if (work) o.plan++; if (!ov) continue; o.touched++;
      const t = sym[ov.s]; if (work && t === 'unpaid') o.bad++; else if (work && (t === 'paid' || t === 'half' || ov.s === 'D')) o.lv++;
      if ((!work && /^[ABK]$/.test(ov.s || '')) || /대근|대체/.test(ov.m || '')) o.sub++;
    }
    if (on) o.hc++;
  });
  return Object.values(by).filter(o => o._s);
}
/* 👥 인원명부 — 통합관리 콘솔에서 올린 사원명부(관리범위 안 인원만, 주민번호 · 연락처는 서버에도 없음) */
async function rosterMonth(ym, src) {
  src.roster = {};
  if (!window.StecMaster || !StecMaster.roster || !sbClient()) return {};
  try {
    const R = await StecMaster.roster('stcp'); if (!R || !R.ok || !R.rows.length) { src.roster.err = R && R.ok ? '올린 명부 없음' : '받지 못함'; return {}; }
    src.roster.srv = true; ROSTER_NAMES = new Set(R.rows.map(x => x.name).filter(Boolean));
    const rg = ymRange(ym), out = {};
    StecMaster.rosterBySite(R.rows, SITE_LIST, 'name').forEach(g => {
      if (!g.site) return; const live = g.rows.filter(x => (!x.hire || x.hire <= rg.to) && (!x.leave || x.leave >= rg.from) && !(/퇴사/.test(x.status || '') && !x.leave)), k = x => /보안|경비|경호|SE/.test(x.duty + x.job + x.job_kind) ? 'sec' : /미화|청소/.test(x.duty + x.job) ? 'cln' : 'etc';
      out[g.site.key] = { hc: live.filter(x => !x.leave || x.leave > rg.to).length, by: live.reduce((a, x) => { a[k(x)] = (a[k(x)] || 0) + 1; return a; }, {}), hire: live.filter(x => inYm(x.hire, ym)).length, leave: live.filter(x => inYm(x.leave, ym)).length };
    });
    return out;
  } catch (e) { src.roster.err = '받지 못함'; return {}; }
}

/* =====================================================================
 * 사업장 × 월 자료로 정리
 * ===================================================================== */
function collect(key, ym, R) {
  const s = SITE[key] || {}, C = { key, ym, src: {} }, of = a => a.filter(x => x._s === key), has = (c, n) => C.src[c] = { n, on: n > 0, srv: !!(R.src[c] || {}).srv, loc: !!(R.src[c] || {}).loc, err: (R.src[c] || {}).err || '' };
  // 성과 관리 — 실제로 저장한 일일 실적만(자동 산출한 가상 실적은 고객 보고에 쓰지 않음)
  const pm = of(R.pm), rec = pm.filter(x => (x._k || 'rec') === 'rec' && !x.auto), days = new Set(rec.map(x => x.d)), T = {};
  rec.forEach(x => Object.entries(x.q || {}).forEach(([id, q]) => { const t = TASK[id]; if (!t || !+q || t.k === 'amt') return; const o = T[id] = T[id] || { id, job: t.job, n: t.n, u: t.u, act: 0, plan: 0, nn: 0, k: t.k || '' }; o.act += +q; o.nn++; }));
  Object.values(T).forEach(o => { const t = TASK[o.id]; if (o.k) o.act = +(o.act / o.nn).toFixed(1); else if (t.p) o.plan = t.p * new Set(rec.filter(x => x.job === t.job).map(x => x.d)).size; else if (t.pm) o.plan = t.pm; });
  const ORD = { prev: 0, routine: 1, resp: 2, service: 3, improve: 4, edu: 5, quality: 6 };
  C.work = { days: days.size, rows: Object.values(T).sort((a, b) => (b.plan > 0) - (a.plan > 0) || ORD[TASK[a.id].c] - ORD[TASK[b.id].c] || b.act - a.act).map(o => ({ id: o.id, job: o.job, n: o.n, u: o.u, plan: o.plan || '', act: o.act, on: true })), ev: [], ph: [] };
  rec.forEach(x => (x.ev || []).forEach((e, i) => {
    const id = `pm_${x.id}_${i}`; if (['work', 'imp', 'edu', 'praise', 'org'].includes(e.t)) { C.work.ev.push({ id, d: x.d, k: e.t, t: e.title || e.desc || '', on: true }); if (e.ph1 || e.ph2) C.work.ph.push({ id, d: x.d, t: e.title || '', a: e.ph1 || '', b: e.ph2 || '', on: false }); }
  }));
  const cs = pm.filter(x => x._k === 'csat').map(x => { const v = (x.sc || []).map(Number).filter(n => n > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }).filter(x => x != null), sat = inboxOf(key, 'sat').filter(x => (x.data || {}).ym === ym).map(satAvg).filter(x => x != null), all = cs.concat(sat);
  C.work.csat = all.length ? +(all.reduce((a, b) => a + b, 0) / all.length).toFixed(2) : '';
  has('stpm', pm.filter(x => !x.auto).length);
  // 안전보건
  const sh = of(R.sh), n = k => sh.filter(x => x._k === k).length, k = of(R.kpi)[0] || {}, rd = v => v == null ? '' : +(+v).toFixed(1);
  C.safe = { tbm: rd(k.tbm_rate), chk: rd(k.check_rate), act: rd(k.action_rate), edu: rd(k.edu_rate), open: k.open_actions ?? '', tbmN: n('tbm') || k.tbm_count || 0, chkN: n('chk'), eduN: n('edu'), raN: n('ra'), nm: sh.filter(x => x._k === 'ev' && x.type === 'nm').length, co: n('co') };
  has('stsh', sh.length + (k.id || k.shi != null ? 1 : 0));
  // 사건 · 사고 : 안전보건(재해) + 성과관리(사건사고 예방·적발)
  const lr = of(R.lr), near = d => lr.some(x => x.d && Math.abs(dayDiff(x.d, d)) <= 7);
  C.inc = sh.filter(x => x._k === 'ev' && x.type !== 'nm').map(x => ({ id: 'sh_' + x.id, src: 'stsh', d: x.d, g: x.grade || 'B', t: x.title || '', a: (x.act || {}).doneD ? (x.act.result || '조치 완료') : (x.act || {}).plan || '', st: (x.act || {}).doneD ? 'done' : 'prog', on: true, legal: near(x.d) }))
    .concat(rec.flatMap(x => (x.ev || []).map((e, i) => e.t === 'inc' ? { id: `pm_${x.id}_${i}`, src: 'stpm', d: x.d, g: 'C', t: e.title || e.desc || '', a: e.action || '', st: String(e.action || '').trim() ? 'done' : 'prog', on: true, legal: near(x.d) } : null).filter(Boolean))).sort((a, b) => a.d < b.d ? -1 : 1);
  // 요청 · 민원 : 포털 요청 + 고객 불만처리 + 성과관리(민원 · 요청)
  const rq = inboxOf(key, 'req').filter(x => inYm(x.d, ym));
  C.vox = rq.map(x => ({ id: x.id, src: 'portal', d: x.d, t: (x.data || {}).title || '', a: x.reply || '', st: x.st, dd: x.dd || '', on: true }))
    .concat(of(R.cr).filter(x => !x.portalId || !CP.inbox[x.portalId]).map(x => ({ id: x.id, src: 'stcr', d: x.d, t: (x.names || []).join(' · ') || '고객사 의견', a: '', st: 'prog', dd: '', on: true, raw: true, ref: x.content })))
    .concat(pm.filter(x => x._k === 'iss' && ['cmp', 'req'].includes(x.kind)).map(x => ({ id: 'pm_' + x.id, src: 'stpm', d: x.d, t: x.title || '', a: x.action || '', st: x.st === 'open' ? 'new' : x.st, dd: x.doneD || '', on: true }))).sort((a, b) => a.d < b.d ? -1 : 1);
  has('stcr', of(R.cr).length); has('stlr', lr.length); C.law = lr.map(x => ({ d: x.d, n: (x.names || []).length || 1 })); C.safe.law = lr.length || '';
  // 출입 관리 — 숫자만
  const v = of(R.ac), pur = {}; v.forEach(x => { const p = x.purpose || '기타'; pur[p] = (pur[p] || 0) + 1; });
  C.gate = v.length ? { n: v.length, ppl: v.filter(x => x.pid || x.name || x.kind === 'p').length, cars: v.filter(x => x.plate || x.cid || x.kind === 'v').length, cos: new Set(v.map(x => nameKey(x.co)).filter(Boolean)).size, day: +(v.length / Math.max(1, new Set(v.map(x => x.d)).size)).toFixed(1), top: Object.entries(pur).sort((a, b) => b[1] - a[1]).slice(0, 6) } : {};
  has('stac', v.length);
  // 인력 운영
  const am = of(R.am)[0], ro = (R.ros || {})[key] || (s.sample ? ((CP.demo || {}).roster || {})[key] : null);
  C.staff = { to: s.total || '', hc: ro ? ro.hc : am ? am.hc : s.total || '', by: ro ? ro.by : s.hc && (s.hc.sec || s.hc.cln || s.hc.etc) ? s.hc : null, hire: ro ? ro.hire : '', leave: ro ? ro.leave : '' };
  if (am && am.plan) Object.assign(C.staff, { rate: +((am.plan - am.bad) / am.plan * 100).toFixed(1), off: am.bad + am.lv, sub: am.sub });
  has('ams', am && am.plan ? 1 : 0); has('roster', ro ? 1 : 0); if (am) C.src.ams.note = am.touched ? '' : '이 달에 입력한 변경 근태가 없습니다';
  return C;
}
/* 리포트에 채우기 — 손으로 고친 칸(man)은 그대로 두고, 목록은 새로 생긴 것만 더함 */
function fillRep(r, C) {
  const keep = k => r.man && r.man[k]; let n = 0;
  const put = (sec, o) => Object.entries(o || {}).forEach(([k, v]) => { if (v === '' || v == null || keep(`${sec}.${k}`)) return; if (JSON.stringify(r.d[sec][k]) !== JSON.stringify(v)) { r.d[sec][k] = v; n++; } });
  put('staff', C.staff); put('gate', C.gate); put('safe', C.safe); put('work', { days: C.work.days || '', csat: C.work.csat });
  const list = (cur, add, upd) => { const m = new Map((cur || []).map(x => [x.id, x])); add.forEach(x => { const o = m.get(x.id); if (!o) { m.set(x.id, x); n++; } else upd.forEach(k => { if (!(o.man || {})[k] && x[k] !== '' && x[k] != null && JSON.stringify(o[k]) !== JSON.stringify(x[k])) { o[k] = x[k]; n++; } }); }); return [...m.values()]; };
  r.d.work.rows = list(r.d.work.rows, C.work.rows, ['plan', 'act']); r.d.work.ev = list(r.d.work.ev, C.work.ev, ['t']); r.d.work.ph = list(r.d.work.ph, C.work.ph, ['a', 'b']);
  const by = (a, b) => (a.d || '') < (b.d || '') ? -1 : 1; r.d.inc = list(r.d.inc, C.inc, ['a', 'st', 'legal']).sort(by); r.d.vox = list(r.d.vox, C.vox, ['a', 'st', 'dd']).sort(by);
  r.d.lawN = C.law.length; r.src = C.src; r.srcAt = new Date().toISOString();
  autoText(r);
  return n;
}
/* 총평 · 계획은 담당자가 손대기 전까지 숫자가 바뀔 때마다 다시 씀 */
function autoText(r) { if (!(r.man || {}).msg) r.d.msg = autoMsg(r); if (!(r.man || {}).plan) r.d.plan = autoPlan(r); }
/* 총평 · 개선 계획 초안 — 실제로 들어온 숫자로만 */
function autoMsg(r) {
  const d = r.d, s = SITE[r.site] || {}, o = [], A = slaOf(d, r.on), dn = a => a.filter(x => x.st === 'done').length;
  if (A.v == null) return '';
  o.push(`${ymLabel(r.ym)} ${s.name}의 서비스 이행률은 ${pct(+A.v.toFixed(1))}입니다.`);
  const p = []; if (d.staff.rate) p.push(`출근율 ${pct(d.staff.rate)}`); if (A.p.work != null) p.push(`업무 수행률 ${pct(+A.p.work.toFixed(1))}`); if (d.safe.tbmN) p.push(`작업 전 안전회의(TBM) ${nf(d.safe.tbmN)}회`); if (p.length) o.push(p.join(', ') + '를 기록했습니다.');
  o.push(d.inc.length ? `사건 · 사고 ${d.inc.length}건 중 ${dn(d.inc)}건의 조치를 마쳤습니다.` : '이 달에 등록된 사건 · 사고는 없습니다.');
  if (d.vox.length) o.push(`요청 · 민원 ${d.vox.length}건 중 ${dn(d.vox)}건을 처리했습니다.`);
  return o.join(' ');
}
function autoPlan(r) {
  const d = r.d, o = [], open = a => a.filter(x => x.st !== 'done');
  open(d.inc).slice(0, 2).forEach(x => o.push(`진행 중인 조치 마무리: ${x.t}`)); open(d.vox).slice(0, 2).forEach(x => o.push(`처리 중인 요청 마무리: ${x.t}`));
  const low = (d.work.rows || []).filter(x => +x.plan && +x.act / +x.plan < .9).sort((a, b) => a.act / a.plan - b.act / b.plan)[0]; if (low) o.push(`「${low.n}」 수행률을 계획(${nf(low.plan)}${low.u}) 수준으로 올리기`);
  if (+d.safe.open) o.push(`안전 미조치 항목 ${nf(d.safe.open)}건 조치 완료`);
  return o;
}
async function syncRep(r, quiet) {
  if (!quiet) busy(true, '연동 자료를 모으는 중…');
  try { const R = await loadMonth(r.ym, !quiet), C = collect(r.site, r.ym, R), n = fillRep(r, C); return { n, C }; } finally { if (!quiet) busy(false); }
}
/* 포털 요청 → 고객 불만처리 프로그램의 기록으로 접수(그 프로그램에서 열면 내용이 채워져 있음) */
async function sendToStcr(x) {
  const s = SITE[x.site] || {}, d = x.data || {}, row = { at: fmtD(kstNow()), client: s.name || '', names: [`고객사 포털 접수 · ${RQ_CAT[d.cat] || '요청'}`], picked: [], siteId: /^b\d+$/.test(x.site) ? +x.site.slice(1) : null,
    f: { client: s.name || '', site: '', job: (s.jobs || []).map(j => (JOBS[j] || {}).s).join('/'), recvDate: x.d, occur: '', channel: '고객사 포털', raiser: x.who || '고객사 담당자', workers: '', author: whoAmI(), dept: '', content: `${d.title || ''}\n${d.body || ''}`.trim(), demand: '', facts: '', portalId: x.id } };
  let cur = lsJson('stcr_hist') || [];
  if (sbClient() && !s.sample) { const all = await rpc('sync_pull'), c = (all || []).find(z => z.k === 'stcr_hist'); if (c && Array.isArray(c.v)) cur = c.v; }
  if (!cur.some(h => h.f && h.f.portalId === x.id)) cur = [row].concat(cur).slice(0, 20);
  if (sbClient() && !s.sample) await rpc('sync_push', { p_k: 'stcr_hist', p_v: cur, p_device: 'stcp' });
  if (!s.sample) try { localStorage.setItem('stcr_hist', JSON.stringify(cur)); } catch (e) { }
}
/* 12개월 실적 → 제안서 제작시스템 보관함(금액 없는 「직접 입력」 항목) */
async function sendToProposal(key, reps) {
  const s = SITE[key] || {}, f = reps[0], l = reps[reps.length - 1], sum = g => reps.reduce((a, r) => a + (+g(r) || 0), 0), av = reps.map(r => slaOf(r.d, r.on).v).filter(v => v != null);
  const pkg = { id: `stcp_${key}_${f.ym}_${l.ym}`, v: 1, src: 'manual', at: new Date().toISOString(), title: `${s.name} 서비스 실적 ${ymLabel(f.ym)}~${ymLabel(l.ym)}`, client: s.name || '', site: s.name || '', addr: s.addr || '', svc: (s.jobs || []).map(j => (JOBS[j] || {}).s).join(' · '), branch: s.br || '', unit: '월', heads: +l.d.staff.hc || s.total || 0,
    period: { from: ymRange(f.ym).from, to: ymRange(l.ym).to, months: reps.length }, rows: (s.jobs || []).map(j => ({ job: (JOBS[j] || {}).s || j, title: (JOBS[j] || {}).n || '', count: (s.hc || {})[j] || 0, shift: s.shift || '' })),
    notes: [`월간 서비스 리포트 ${reps.length}개월 실적`, av.length ? `평균 서비스 이행률 ${pct(+(av.reduce((a, b) => a + b, 0) / av.length).toFixed(1))}` : '', `사건 · 사고 ${sum(r => r.d.inc.filter(x => x.on !== false).length)}건 · 요청 처리 ${sum(r => r.d.vox.filter(x => x.st === 'done').length)}건 · TBM ${sum(r => r.d.safe.tbmN)}회`].filter(Boolean), needAmt: true, by: whoAmI() };
  let cur = lsJson('stec_proposal_inbox') || [];
  if (sbClient() && !s.sample) { const all = await rpc('sync_pull'), c = (all || []).find(z => z.k === 'stec_proposal_inbox'); if (c && Array.isArray(c.v)) cur = c.v; }
  cur = [pkg].concat(cur.filter(x => x && x.id !== pkg.id)).slice(0, 40);
  if (sbClient() && !s.sample) await rpc('sync_push', { p_k: 'stec_proposal_inbox', p_v: cur, p_device: 'stcp' });
  localStorage.setItem('stec_proposal_inbox', JSON.stringify(cur));
}
