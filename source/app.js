/* =====================================================================
 * S-Tec Client Portal & Monthly Service Report (고객사 포털·월간 서비스 리포트) — 핵심 로직
 *  · 사업장 × 월마다 리포트 1건: 연동 자료 불러오기 → 문구 정리 → 검토 요청 → 승인 → 고객사 공개
 *  · 저장: 이 기기(localStorage) → 로그인 시 여러 기기 동기화(통합 로그인 user_data) → 공유 서버(cp_records)
 *  · 고객사에는 「공개본(pub)」만 나갑니다 — 내부 작성본 · Complaint 대응방안 · 법률 검토 · 금액은 공개본에 들어가지 않음
 * Program & Design by Rat Rae Choi (제작자 서명 — 하드코딩)
 * ===================================================================== */
const CP_KEY = 'stec_cp_data';
let CP = { rep: {}, cfg: {}, inbox: {}, usites: [], def: {}, demo: null, ver: 1 };
try { CP = Object.assign(CP, JSON.parse(localStorage.getItem(CP_KEY) || '{}')); } catch (e) { }
['rep', 'cfg', 'inbox', 'def'].forEach(k => { if (!CP[k] || typeof CP[k] !== 'object') CP[k] = {}; });
if (!Array.isArray(CP.usites)) CP.usites = [];
function saveCP() {                                             // 로그인 시 여러 기기 동기화(auth 모듈이 감쌈)
  try { localStorage.setItem(CP_KEY, JSON.stringify(CP)); }
  catch (e) { toast('이 기기 저장 공간이 부족합니다 — 「⚙ 사업장·설정 › 백업」 후 오래된 리포트 사진을 줄여 주세요', 5000); }
}
function storeBytes() { try { return (localStorage.getItem(CP_KEY) || '').length * 2; } catch (e) { return 0; } }
/* 고객사 접속(포털) — 기본은 꺼짐: 고객사에는 에스텍이 만든 파일로만 전달. 켜려면 「⚙ 사업장·설정」 */
const portalOn = () => !!CP.portal, PORTAL_TABS = ['pv', 'req', 'acc'];
const whoAmI = () => (UI.manager && [UI.manager.title, UI.manager.name].filter(Boolean).join(' ')) || '';

/* ---------- 월 ---------- */
const ymNow = () => today().slice(0, 7);
const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const ymRange = ym => { const [y, m] = ym.split('-').map(Number); return { from: `${ym}-01`, to: `${ym}-${pad(new Date(y, m, 0).getDate())}` }; };
const ymLabel = ym => { const [y, m] = String(ym).split('-').map(Number); return `${y}년 ${m}월`; };
const inYm = (d, ym) => String(d || '').slice(0, 7) === ym;

/* ---------- 리포트 구성 · 상태 ---------- */
const SECS = [
  ['staff', '👥', '인력 운영', '근태관리 · 인원명부'], ['work', '📈', '업무 수행', '성과 관리'], ['gate', '🚧', '출입 관리', '통합 출입관리'],
  ['safe', '⛑', '안전보건 활동', '안전보건 관리'], ['inc', '🚨', '사건 · 사고와 조치', '안전보건 · 성과 관리'], ['vox', '📨', '요청 · 민원 처리', '고객 불만처리 · 포털 요청'], ['plan', '🗓', '다음 달 개선 계획', '직접 작성']];
const SEC = Object.fromEntries(SECS.map(s => [s[0], s]));
const ST = { none: ['미작성', '#9AA3B2'], draft: ['작성 중', '#E8750A'], rev: ['검토 요청', '#7A2E8E'], ok: ['승인', '#2F6FD0'], pub: ['공개', '#1B7A34'] };
const RQ_CAT = { req: '업무 요청', cs: '불편 · 민원', fac: '시설 · 장비', man: '인력 · 근무', safe: '안전', etc: '기타' };
const RQ_ST = { new: ['접수', '#C0392B'], prog: ['처리 중', '#E8750A'], done: ['완료', '#1B7A34'], hold: ['보류', '#667089'] };
const SAT_Q = ['업무 수행의 성실성', '서비스 품질(청결 · 점검 · 응대)', '요청 · 민원 대응 속도', '보고 · 소통', '근무자 태도 · 용모'];
const defOn = () => Object.assign({ staff: true, work: true, gate: true, safe: true, inc: true, vox: true, plan: true, law: false, csat: true, mask: true }, CP.def);
const siteOn = key => Object.assign(defOn(), (CP.cfg[key] || {}).on || {});

const repId = (site, ym) => `rep_${site}_${ym}`;
const getRep = (site, ym) => CP.rep[repId(site, ym)] || null;
function newRep(site, ym) {
  const o = siteOn(site);
  return { id: repId(site, ym), kind: 'rep', site, ym, st: 'draft', rv: 0, on: o, man: {}, d: { staff: {}, work: { rows: [], ph: [], ev: [] }, gate: {}, safe: {}, inc: [], vox: [], plan: [], msg: '' }, memo: '', log: [], by: whoAmI() };
}
function putRep(r, act) {
  if (roBlock(r.site)) return false;
  const now = new Date().toISOString();
  r.at = now; r.log = (r.log || []).concat([{ at: now, by: whoAmI(), act: act || 'edit' }]).slice(-60);
  CP.rep[r.id] = r; saveCP(); queueShare(r.id); return true;
}
/* 내용을 고치면 승인은 다시 받아야 함(공개본은 새로 공개할 때까지 그대로) */
function touchRep(r) { delete r.sent; if (['rev', 'ok', 'pub'].includes(r.st)) { r.st = 'draft'; toast('내용이 바뀌어 「작성 중」으로 돌아갔습니다 — 다시 승인하면 새 판으로 공개됩니다', 3800); return true; } return false; }

/* 접수함(고객사 요청 · 만족도 · 열람 확인) */
function inboxOf(site, kind) { return Object.values(CP.inbox).filter(x => (!site || x.site === site) && (!kind || x.kind === kind)).sort((a, b) => a.d < b.d ? 1 : -1); }
const satAvg = x => { const v = ((x.data || {}).sc || []).map(Number).filter(n => n > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

/* 관리 대상 사업장: 리포트 · 설정 · 접속 권한이 있는 곳 */
function activeKeys() { const st = new Set(); Object.values(CP.rep).forEach(r => st.add(r.site)); Object.entries(CP.cfg).forEach(([k, c]) => { if (c && (c.target || (c.client && c.client.name))) st.add(k); }); return st; }

/* =====================================================================
 * 서비스 이행률(SLA) — 측정된 영역만 가중 평균, 어떤 영역이 빠졌는지 함께 표시
 * ===================================================================== */
const SLA_W = [['rate', '출근율', 25], ['work', '업무 수행률', 30], ['safe', '안전 이행률', 20], ['vox', '요청 처리율', 15], ['inc', '사건 조치율', 10]];
function slaOf(d, on) {
  const p = {};
  if (on.staff && d.staff.rate != null && d.staff.rate !== '') p.rate = +d.staff.rate;
  const rows = (d.work.rows || []).filter(x => x.on !== false && +x.plan > 0);
  if (on.work && rows.length) p.work = rows.reduce((a, x) => a + Math.min(1, (+x.act || 0) / +x.plan), 0) / rows.length * 100;
  const sf = [d.safe.tbm, d.safe.chk].filter(x => x != null && x !== '').map(Number); if (on.safe && sf.length) p.safe = sf.reduce((a, b) => a + b, 0) / sf.length;
  const v = (d.vox || []).filter(x => x.on !== false); if (on.vox && v.length) p.vox = v.filter(x => x.st === 'done').length / v.length * 100;
  const n = (d.inc || []).filter(x => x.on !== false); if (on.inc && n.length) p.inc = n.filter(x => x.st === 'done').length / n.length * 100;
  const use = SLA_W.filter(([k]) => p[k] != null), w = use.reduce((a, x) => a + x[2], 0);
  return { v: w ? use.reduce((a, [k, , q]) => a + Math.min(100, p[k]) * q, 0) / w : null, p, miss: SLA_W.filter(([k]) => p[k] == null).map(x => x[1]) };
}
function slaGrade(v) { return v == null ? ['-', '측정 전', '#9AA3B2'] : v >= 97 ? ['S', '탁월', '#0B1F8A'] : v >= 93 ? ['A', '우수', '#1B7A34'] : v >= 85 ? ['B', '양호', '#2F6FD0'] : v >= 75 ? ['C', '개선 필요', '#E8750A'] : ['D', '집중 관리', '#C0392B']; }

/* =====================================================================
 * 공개본 만들기 — 스위치가 켜진 항목만, 이름 · 연락처는 가리고, 내부 자료는 넣지 않음
 * ===================================================================== */
const RE_PHONE = /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}|0\d{1,2}[-\s.]\d{3,4}[-\s.]\d{4}/g, RE_RRN = /\d{6}[-\s]?[1-4]\d{6}/g;
let ROSTER_NAMES = new Set();                                   // 인원명부 성명(가리기 · 공개 전 점검용, 저장하지 않음)
function maskTxt(t, mask) {
  let s = String(t ?? '').replace(RE_RRN, '(비공개)').replace(RE_PHONE, '(연락처 비공개)');
  if (mask) ROSTER_NAMES.forEach(n => { if (n.length >= 3 && s.includes(n)) s = s.split(n).join(maskName(n)); });
  return s;
}
const okImg = u => /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(u || '') ? u : '';
function pubOf(r) {
  const s = SITE[r.site] || {}, c = CP.cfg[r.site] || {}, on = r.on || {}, d = r.d, M = t => maskTxt(t, on.mask !== false), A = slaOf(d, on), g = slaGrade(A.v), num = v => v == null || v === '' ? null : +v;
  const P = { v: 1, site: { key: r.site, name: s.name || '', org: siteOrgLabel(s), jobs: (s.jobs || []).map(j => (JOBS[j] || {}).n).filter(Boolean), client: (c.client || {}).co || s.name || '' },
    ym: r.ym, label: ymLabel(r.ym), made: today(), by: (c.contact && c.contact.name) ? c.contact : (UI.manager ? { name: UI.manager.name, title: UI.manager.title, org: UI.manager.org, tel: UI.manager.phone } : {}),
    msg: M(d.msg), sla: A.v == null ? null : +A.v.toFixed(1), grade: g.slice(0, 2), parts: SLA_W.map(([k, n, w]) => ({ n, w, v: A.p[k] == null ? null : +A.p[k].toFixed(1) })) };
  if (on.staff) P.staff = { hc: num(d.staff.hc), to: num(d.staff.to), rate: num(d.staff.rate), off: num(d.staff.off), sub: num(d.staff.sub), hire: num(d.staff.hire), leave: num(d.staff.leave), by: d.staff.by || null, note: M(d.staff.note) };
  if (on.work) P.work = { rows: (d.work.rows || []).filter(x => x.on !== false).map(x => ({ j: (JOBS[x.job] || {}).s || '', n: x.n, u: x.u, plan: num(x.plan), act: num(x.act) || 0 })), days: num(d.work.days),
    ev: (d.work.ev || []).filter(x => x.on !== false).map(x => ({ d: x.d, k: x.k, t: M(x.t) })), ph: (d.work.ph || []).filter(x => x.on).slice(0, 6).map(x => ({ d: x.d, t: M(x.t), a: okImg(x.a), b: okImg(x.b) })), qc: on.csat ? num(d.work.csat) : null, note: M(d.work.note) };
  if (on.gate && d.gate.n != null) P.gate = { n: num(d.gate.n), ppl: num(d.gate.ppl), cars: num(d.gate.cars), cos: num(d.gate.cos), top: (d.gate.top || []).slice(0, 6), day: num(d.gate.day), note: M(d.gate.note) };
  if (on.safe) P.safe = { tbm: num(d.safe.tbm), chk: num(d.safe.chk), act: num(d.safe.act), edu: num(d.safe.edu), tbmN: num(d.safe.tbmN), chkN: num(d.safe.chkN), eduN: num(d.safe.eduN), raN: num(d.safe.raN), nm: num(d.safe.nm), co: num(d.safe.co), open: num(d.safe.open), note: M(d.safe.note), law: on.law ? num(d.safe.law) : null };
  if (on.inc) P.inc = (d.inc || []).filter(x => x.on !== false).map(x => ({ d: x.d, g: x.g, t: M(x.t), a: M(x.a), st: x.st === 'done' ? 'done' : 'prog' }));
  if (on.vox) P.vox = (d.vox || []).filter(x => x.on !== false).map(x => ({ d: x.d, t: M(x.t), a: M(x.a), st: x.st || 'new', dd: x.dd || '' }));
  if (on.plan) P.plan = (d.plan || []).map(M).filter(Boolean);
  P.trend = trendOf(r.site, r.ym, 6);
  return P;
}
function trendOf(site, ym, n) {
  const out = []; for (let i = n - 1; i >= 0; i--) { const m = ymAdd(ym, -i), r = getRep(site, m); if (!r || (i > 0 && r.st !== 'pub')) continue; const A = slaOf(r.d, r.on || {}); if (A.v != null) out.push({ ym: m, v: +A.v.toFixed(1), p: Object.fromEntries(Object.entries(A.p).map(([k, x]) => [k, +x.toFixed(1)])) }); } return out;
}

/* =====================================================================
 * 공개 전 점검 — 고객사에 나가면 안 되는 내용이 문구에 남았는지 확인
 *  block: 고쳐야 공개 가능 · warn: 확인 체크 후 공개 가능
 * ===================================================================== */
const CHK_RULES = [
  ['money', /(단가|도급비|견적|시급|급여|임금|인건비|기성|손익)/, '금액 · 급여 관련 표현'], ['won', /\d[\d,]*\s*(원|만\s?원)(?![가-힣])/, '금액'],
  ['law', /(소송|노무사|변호사|손해배상|해약|계약\s?해지|징계|면책|부당\s?해고|법률\s?검토)/, '법률 · 계약 분쟁 표현'], ['inner', /(당사\s?방침|내부\s?검토|대응\s?방안|책임\s?없음|고객사\s?과실|갑질)/, '내부 대응 표현']];
function pubTexts(r) {
  const d = r.d, on = r.on || {}, o = [], add = (w, t) => { if (t) o.push([w, String(t)]); };
  add('총평', d.msg);
  if (on.staff) add('인력 운영', d.staff.note);
  if (on.work) { add('업무 수행', d.work.note); (d.work.ev || []).filter(x => x.on !== false).forEach(x => add('주요 작업', x.t)); (d.work.ph || []).filter(x => x.on).forEach(x => add('대표 사진', x.t)); }
  if (on.gate) add('출입 관리', d.gate.note); if (on.safe) add('안전보건', d.safe.note);
  if (on.inc) (d.inc || []).filter(x => x.on !== false).forEach(x => { add('사건 · 사고', x.t); add('사건 조치', x.a); });
  if (on.vox) (d.vox || []).filter(x => x.on !== false).forEach(x => { add('요청 · 민원', x.t); add('처리 결과', x.a); });
  if (on.plan) (d.plan || []).forEach(x => add('개선 계획', x));
  return o;
}
function precheck(r) {
  const out = [], on = r.on || {}, d = r.d, B = (t, w) => out.push({ lv: 'block', t, w }), W = (t, w) => out.push({ lv: 'warn', t, w });
  pubTexts(r).forEach(([w, t]) => {
    if (new RegExp(RE_RRN.source).test(t)) B('주민등록번호로 보이는 숫자가 있습니다', w);
    if (new RegExp(RE_PHONE.source).test(t)) W('전화번호가 있습니다 — 공개본에서는 가려집니다', w);
    CHK_RULES.forEach(([, re, n]) => { const m = re.exec(t); if (m) W(`${n}: 「${m[0]}」`, w); });
    if (on.mask !== false) { const hit = [...ROSTER_NAMES].filter(n => n.length >= 3 && t.includes(n)).slice(0, 3); if (hit.length) W(`근무자 이름 ${hit.length}명 — 공개본에서는 ${hit.map(maskName).join(', ')}(으)로 표시됩니다`, w); }
    else { const hit = [...ROSTER_NAMES].filter(n => n.length >= 3 && t.includes(n)); if (hit.length) W('근무자 실명이 그대로 공개됩니다(이름 가리기 꺼짐)', w); }
  });
  if (!String(d.msg || '').trim()) W('총평이 비어 있습니다', '총평');
  if (on.inc) (d.inc || []).filter(x => x.on !== false).forEach(x => { if (!String(x.a || '').trim()) W(`조치 내용이 비어 있습니다 — ${x.t}`, '사건 · 사고'); if (x.legal) W(`같은 시기에 법률 대응 사안이 있습니다 — 공개 문구를 한 번 더 확인하세요: ${x.t}`, '사건 · 사고'); });
  if (on.vox) (d.vox || []).filter(x => x.on !== false && x.raw).forEach(x => W(`고객 불만처리 원문 그대로입니다 — 공개용 문구로 다듬으세요: ${x.t}`, '요청 · 민원'));
  if ((d.work.ph || []).some(x => x.on)) W('대표 사진에 얼굴 · 차량번호가 보이지 않는지 확인하세요', '대표 사진');
  const A = slaOf(d, on); if (A.v == null) W('측정된 이행률이 없습니다 — 연동 자료를 불러오거나 값을 넣으세요', '요약');
  const S = r.src || {}, sf = d.safe || {}, ga = d.gate || {}, off = c => !(S[c] && S[c].on), z = v => !(+v);
  if (on.safe !== false && off('stsh') && [sf.tbmN, sf.chkN, sf.eduN, sf.raN, sf.nm, sf.co].every(z)) W('안전보건 자료가 연결되지 않아 활동이 모두 0으로 나갑니다 — 값을 넣거나 「고객사 공개」를 끄세요', '안전보건');
  if (on.gate !== false && off('stac') && z(ga.n)) W('출입 자료가 연결되지 않았습니다 — 값을 넣거나 「고객사 공개」를 끄세요', '출입 관리');
  const seen = new Set(); return out.filter(x => { const k = x.w + x.t; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => (a.lv === 'warn') - (b.lv === 'warn'));
}

/* =====================================================================
 * 공유 서버(cp_records …) — server/supabase_stcp.sql 실행 후 동작 · 실행 전에는 이 기기 + 계정 동기화만
 * ===================================================================== */
const SHARE = { q: new Set(), del: new Set(), t: null, ok: null, last: '', skip: 0 };
function sbClient() { const A = window.STCP_AUTH; return A && A.client && A.profile ? A.client : null; }
async function rpc(fn, args) { const sb = sbClient(); if (!sb) throw new Error('로그인이 필요합니다'); const { data, error } = await sb.rpc(fn, args || {}); if (error) throw error; return data; }
const noFn = e => /PGRST202|could not find the function|does not exist|schema cache/i.test(String((e && e.code) || '') + ' ' + String((e && e.message) || e));
function queueShare(id, del) { (del ? SHARE.del : SHARE.q).add(id); if (del) SHARE.q.delete(id); clearTimeout(SHARE.t); SHARE.t = setTimeout(flushShare, 2500); }
function rowOf(id) {
  if (/^cfg_/.test(id)) { const k = id.slice(4), s = SITE[k]; return s && !s.sample ? { id, kind: 'cfg', site_key: k, site_name: s.name, ou: siteOu(s), ym: '', data: CP.cfg[k] || {} } : null; }
  if (/^cus_/.test(id)) { const c = CP.cus[id], s = c && SITE[c.site]; return c && s && !s.sample ? { id, kind: 'rep', site_key: c.site, site_name: s.name, ou: siteOu(s), ym: c.ym, data: c } : null; }
  const r = CP.rep[id], s = r && SITE[r.site]; return r && s && !s.sample ? { id, kind: 'rep', site_key: r.site, site_name: s.name, ou: siteOu(s), ym: r.ym, data: Object.assign({}, r, { pub: undefined }) } : null;
}
async function flushShare() {
  if (!sbClient() || SHARE.ok === false) return; clearTimeout(SHARE.t);
  const q = [...SHARE.q], dels = [...SHARE.del], rows = q.map(rowOf).filter(Boolean); SHARE.q.clear(); SHARE.del.clear();
  try {
    if (rows.length) { const x = await rpc('cp_put', { p_rows: rows }); SHARE.skip = x && x.skip || 0; if (SHARE.skip) toast(`수정 권한이 없는 사업장 ${SHARE.skip}건은 서버에 저장되지 않았습니다`, 4500); }
    if (dels.length) await rpc('cp_delete', { p_ids: dels });
    SHARE.ok = true; SHARE.last = new Date().toISOString();
  } catch (e) { if (noFn(e)) SHARE.ok = false; else { q.forEach(i => SHARE.q.add(i)); dels.forEach(i => SHARE.del.add(i)); clearTimeout(SHARE.t); SHARE.t = setTimeout(flushShare, 30000); } }
  renderShareState();
}
async function pullShare(quiet) {
  if (!sbClient()) { if (!quiet) toast('로그인하면 공유 서버의 리포트를 함께 봅니다'); return 0; }
  let n = 0;
  try {
    const rows = await rpc('cp_list', { p_from: ymAdd(ymNow(), -14), p_to: ymAdd(ymNow(), 1) });
    (rows || []).forEach(x => {
      if (x.kind === 'cfg') { const c = CP.cfg[x.site_key]; if (!c || (c.at || '') < (x.data.at || '')) { CP.cfg[x.site_key] = x.data; n++; } return; }
      if (/^cus_/.test(x.id)) { const c = CP.cus[x.id]; if (x.data && Array.isArray(x.data.items) && (!c || (c.at || '') < (x.data.at || ''))) { CP.cus[x.id] = x.data; n++; } return; }
      const c = CP.rep[x.id]; if (!c || (c.at || '') < (x.data.at || '')) { CP.rep[x.id] = x.data; n++; }
      const r = CP.rep[x.id]; if (r) { r.rv = x.rv; r.pubAt = x.pub_at; r.pubBy = x.pub_by; if (!x.pub && r.st === 'pub') r.st = 'ok'; if (x.pub) r.pub = x.pub; else delete r.pub; }
    });
    const ib = await rpc('cp_inbox_list', { p_from: ymRange(ymAdd(ymNow(), -13)).from });
    (ib || []).forEach(i => { CP.inbox[i.id] = { id: i.id, kind: i.kind, site: i.site_key, d: i.d, who: i.who, data: i.data, st: i.st, reply: i.reply, dd: i.done_d || '', stcr: i.to_stcr }; });
    SHARE.ok = true; saveCP();
  } catch (e) { if (noFn(e)) { SHARE.ok = false; if (!quiet) toast('공유 서버가 아직 준비되지 않았습니다 — server/supabase_stcp.sql 실행 필요', 4500); } else if (!quiet) toast('서버에서 받지 못했습니다: ' + (e.message || e), 4500); }
  renderShareState(); return n;
}
async function pushAllShare() { Object.keys(CP.rep).concat(Object.keys(CP.cus)).forEach(i => SHARE.q.add(i)); Object.keys(CP.cfg).forEach(k => SHARE.q.add('cfg_' + k)); SHARE.ok = null; await flushShare(); }
function shareText() { return !sbClient() ? '로그인 전 — 이 기기에 저장' : SHARE.ok === false ? '서버 준비 전(SQL 실행 필요) — 이 기기 + 계정 동기화' : SHARE.ok ? `공유 서버 연결됨${SHARE.last ? ' · ' + kstHM(SHARE.last) + ' 저장' : ''}` : '확인 중'; }
const kstHM = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' }); };
const kstDT = iso => { const d = new Date(iso); return isNaN(d) ? '-' : d.toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).slice(0, 16); };
function renderShareState() { const el = $('#shareState'); if (el) el.textContent = '☁ ' + shareText(); }

/* 승인 · 공개 */
function setSt(r, st, act) { if (roBlock(r.site)) return false; r.st = st; if (st === 'ok') { r.okBy = whoAmI(); r.okAt = new Date().toISOString(); } return putRep(r, act || st); }
async function publishRep(r) {
  const s = SITE[r.site] || {}; if (roBlock(r.site)) return false; if (!portalOn()) { toast('고객사 접속 기능이 꺼져 있습니다 — 파일로 저장해 전달하세요'); return false; }
  if (!['ok', 'pub'].includes(r.st)) { toast('먼저 승인해야 공개할 수 있습니다'); return false; }
  if (precheck(r).some(x => x.lv === 'block')) { toast('「공개 전 점검」의 빨간 항목을 먼저 고쳐 주세요'); return false; }
  const P = pubOf(r), done = x => { r.pub = P; r.rv = x.rv; r.pubAt = x.at; r.pubBy = x.by; setSt(r, 'pub', 'pub'); };
  if (s.sample) { done({ rv: (r.rv || 0) + 1, at: new Date().toISOString(), by: whoAmI() }); toast('예시 사업장 — 이 기기에서만 공개 상태로 바꿨습니다'); return true; }
  if (!sbClient() || SHARE.ok === false) { toast('고객사 공개는 로그인 후 공유 서버에 연결돼야 합니다 — 지금은 PDF · Word로 전달하세요', 5000); return false; }
  try {
    putRep(r, 'ok'); await flushShare(); if (SHARE.q.has(r.id)) throw new Error('작성본이 서버에 저장되지 않았습니다. 인터넷 연결을 확인하세요');
    const x = await rpc('cp_publish', { p_id: r.id, p_pub: P }); done({ rv: x.rv, at: x.pub_at, by: x.pub_by || whoAmI() }); toast(`고객사 포털에 공개했습니다 (제${x.rv}판)`); return true;
  } catch (e) { toast('공개하지 못했습니다: ' + (e.message || e), 5000); return false; }
}
async function unpublishRep(r) {
  const s = SITE[r.site] || {};
  try { if (!s.sample) await rpc('cp_unpublish', { p_id: r.id }); delete r.pub; r.pubAt = ''; setSt(r, 'ok', 'unpub'); toast('공개를 취소했습니다 — 고객사 화면에서 바로 사라집니다'); return true; }
  catch (e) { toast('공개를 취소하지 못했습니다: ' + (e.message || e), 5000); return false; }
}
