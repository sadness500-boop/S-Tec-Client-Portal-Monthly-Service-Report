/* =====================================================================
 * 맞춤 리포트(일간 · 주간 · 월간) — 만들기 · 인원 맞춤 · 실적 · 점검 · 문서
 *  원칙: 표준에서 나온 수량은 「계획」, 실적은 ① 연동 기록 ② 직접 입력 ③ 담당자가 「계획대로 수행」을 확인한 것만.
 *        확인하지 않은 업무는 실적 표에 넣지 않고 「운영 계획」으로만 싣습니다.
 * Designed & Developed by Rat Rae Choi
 * ===================================================================== */
if (!CP.cus || typeof CP.cus !== 'object') CP.cus = {};
const CP_N = { d: ['일간', '일'], w: ['주간', '주'], m: ['월간', '달'] };
const isoAdd = (d, n) => { const [y, m, a] = d.split('-').map(Number), x = new Date(y, m - 1, a + n); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
const isoDow = d => { const [y, m, a] = d.split('-').map(Number); return new Date(y, m - 1, a).getDay(); };
function cusRange(per, ref) { if (per === 'd') return { from: ref, to: ref }; if (per === 'w') { const f = isoAdd(ref, -((isoDow(ref) + 6) % 7)); return { from: f, to: isoAdd(f, 6) }; } return ymRange(ref.slice(0, 7)); }
function cusMove(per, ref, n) { return per === 'm' ? ymAdd(ref.slice(0, 7), n) + '-01' : isoAdd(ref, n * (per === 'w' ? 7 : 1)); }
function daysIn(a, b) { const o = []; for (let d = a; d <= b; d = isoAdd(d, 1)) o.push(d); return o; }
const cusLabel = r => r.per === 'm' ? ymLabel(r.from.slice(0, 7)) : r.per === 'd' ? fmtDs(r.from) : `${fmtDs(r.from)} ~ ${fmtDs(r.to).slice(5)}`;
const cusId = (site, per, from) => `cus_${site}_${per}_${from}`;
const getCus = (site, per, ref) => CP.cus[cusId(site, per, cusRange(per, ref).from)] || null;
const CSEC = [['sum', '요약 · 핵심 성과'], ['staff', '투입 인력'], ['mg', '중점 관리 사항'], ['work', '업무 수행 결과'], ['prev', '예방 · 조치 활동'], ['safe', '안전보건 활동'], ['inc', '사건 · 사고와 조치'], ['vox', '요청 · 민원 처리'], ['ph', '대표 사진'], ['plan', '운영 계획(실적 확인 전)'], ['prop', '개선 제안 · 다음 계획'], ['say', '제공하지 않는 자료 안내']];

/* ---------- 기본값 ---------- */
function indGuess(s) { const t = s.name || ''; for (const [k, I] of Object.entries(CIND)) if (I.re && ['golf', 'con', 'trn'].includes(k) && I.re.test(t)) return k; for (const [k, I] of Object.entries(CIND)) if (I.b.includes(s.ind)) return k; for (const [k, I] of Object.entries(CIND)) if (I.re && I.re.test(t)) return k; return 'etc'; }
function shGuess(s, job) { const t = String(s.shift || ''); if (job !== 'sec') return 'd5'; if (/격일/.test(t)) return 'g2'; if (/4조|5조/.test(t)) return 't4'; if (/3조/.test(t)) return 't3'; if (/야간/.test(t)) return 'n1'; return 'd5'; }
const jobMap = j => CAT[j] ? j : 'off';
function newCus(site, per, ref) {
  const s = SITE[site], R = cusRange(per, ref), prev = Object.values(CP.cus).filter(x => x.site === site).sort((a, b) => (a.at || '') < (b.at || '') ? 1 : -1)[0], ind = prev ? prev.ind : indGuess(s), hcs = s.hc || {};
  const jobs = {}; if (prev) Object.assign(jobs, JSON.parse(JSON.stringify(prev.jobs))); else { const L = [...new Set((s.jobs || ['sec']).map(jobMap))], rest = L.filter(j => !(['sec', 'cln'].includes(j) && hcs[j])); L.forEach(j => { const pool = hcs.etc || Math.max(0, (s.total || 0) - (hcs.sec || 0) - (hcs.cln || 0)); jobs[j] = { hc: hcs[j] || Math.max(1, Math.round((pool || L.length) / Math.max(1, rest.length))), sh: CIND[ind].days7 && j !== 'off' && shGuess(s, j) === 'd5' ? 'd7' : shGuess(s, j) }; }); }
  const tot = Object.values(jobs).reduce((a, j) => a + (+j.hc || 0), 0), size = prev ? prev.size : tot <= 6 ? 's' : tot <= 20 ? 'm' : tot <= 60 ? 'l' : 'x';
  const r = { id: cusId(site, per, R.from), kind: 'cus', site, ym: R.from.slice(0, 7), per, from: R.from, to: R.to, ind, size, sc: prev ? Object.assign({}, prev.sc) : scaleOf(ind, size), jobs, fo: prev ? prev.fo.slice() : ['safe', 'sec'].filter((f, i) => i === 0 || jobs.sec).concat(jobs.cln ? ['clean'] : []),
    items: [], sec: Object.assign({ sum: true, staff: true, mg: true, work: true, prev: true, safe: true, inc: true, vox: true, ph: true, plan: true, prop: true, say: false }, prev ? prev.sec : {}), hide: {}, staff: { rate: '', off: '', sub: '' }, inc: [], vox: [], ph: [], msg: '', man: {}, prop: [], mg: [], memo: '', st: 'draft', log: [], by: whoAmI() };
  if (prev) r.keep = Object.fromEntries(prev.items.map(x => [x.id, { off: x.on === false, q: x.man && x.man.plan ? x.q : null, star: x.star, u: x.need === 'U' ? x : null }]));
  buildItems(r); cusAuto(r); return r;
}
const ctxOf = (r, job) => { const j = r.jobs[job] || { hc: Object.values(r.jobs).reduce((a, x) => a + (+x.hc || 0), 0), sh: Object.values(r.jobs).some(x => (CSH[x.sh] || [])[2]) ? 'g2' : 'd5' }, h = CSH[j.sh] || CSH.d5; return Object.assign({ f: 1, area: 0, bd: 1, fl: 1, gate: 1, cctv: 0, tl: 1, ev: 0, prk: 0 }, r.sc, { hc: +j.hc || 0, on: Math.max(1, Math.round((+j.hc || 1) * h[1])), h24: !!h[2] }); };
function cusDays(r, job) { const h = r.jobs[job] ? CSH[r.jobs[job].sh] || CSH.d5 : [0, 0, 0, Object.values(r.jobs).some(x => (CSH[x.sh] || [])[3]) ? 1 : 0]; return daysIn(r.from, r.to).filter(d => h[3] || ![0, 6].includes(isoDow(d))).length; }
/* 이 기간에 몇 번 해야 하나 */
function cusMul(r, x) { const n = daysIn(r.from, r.to).length; if (x.per === 'd') return cusDays(r, x.job); if (x.per === 'w') return r.per === 'd' ? 0 : Math.max(1, Math.round(n / 7)); if (x.per === 'm') return r.per === 'm' ? 1 : 0; return 0; }
/* 업무 목록 만들기 — 사람이 고친 것(man) · 실적 · 직접 추가(U)는 그대로 둠 */
function buildItems(r) {
  const old = new Map(r.items.map(x => [x.id, x])), out = [], K = r.keep || {};
  Object.keys(r.jobs).concat('hs').forEach(job => { const c = ctxOf(r, job); catItems(job, r.ind).forEach(t => {
    const o = old.get(t.id) || {}, m = o.man || {}, k = K[t.id] || {}, q = m.plan ? o.q : k.q != null ? k.q : t.q ? Math.max(0, Math.round(t.q(c))) : 0, x = { id: t.id, job, n: m.n ? o.n : t.n, u: t.u, per: t.per, need: t.need, min: t.min, fo: t.fo, why: t.why, q, act: o.act ?? '', src: o.src || '', cby: o.cby || '', cat: o.cat || '', star: o.star ?? !!k.star, note: o.note || '', man: Object.assign({}, m, k.q != null ? { plan: 1 } : {}) };
    const due = cusMul(r, x) > 0; x.on = m.on ? o.on : k.off ? false : t.need === 'P' ? true : t.q ? q > 0 && due : true; out.push(x); }); });
  Object.values(K).forEach(k => { if (k.u && r.jobs[k.u.job] && !old.has(k.u.id)) out.push(Object.assign({}, k.u, { act: '', src: '', cby: '', cat: '' })); });
  r.items.forEach(x => { if (x.need === 'U' && !out.some(z => z.id === x.id) && (r.jobs[x.job] || x.job === 'hs')) out.push(x); });
  r.items = out; delete r.keep; if (!r.man.fit) fitItems(r, true);
}
const cusPlan = (r, x) => x.per === 'e' ? 0 : (+x.q || 0) * cusMul(r, x);
/* 인원에 맞추기 — 하루 근무 인원이 쓸 수 있는 시간과 업무 소요 시간을 비교 */
function cusLoad(r, job) { const c = ctxOf(r, job), hrs = c.h24 ? 24 / Math.max(1, 24 / 11) : 8, avail = c.on * hrs * 60 * (job === 'sec' ? .45 : .8), need = r.items.filter(x => x.job === job && x.on !== false && x.need !== 'P').reduce((a, x) => a + (+x.q || 0) * (x.min || 0) * (x.per === 'd' ? 1 : x.per === 'w' ? .2 : .045), 0); return { on: c.on, avail, need, v: avail ? need / avail : 0 }; }
function fitItems(r, quiet) {
  const ch = []; Object.keys(r.jobs).forEach(job => {
    const L = () => cusLoad(r, job); if (L().v <= 1) return;
    r.items.filter(x => x.job === job && x.need === 'C' && x.on !== false && !(x.man || {}).on).sort((a, b) => b.min * b.q - a.min * a.q).forEach(x => { if (L().v > 1) { x.on = false; ch.push(x.n + ' 제외'); } });
    const z = L().v; if (z > 1) r.items.filter(x => x.job === job && x.on !== false && x.per === 'd' && x.q > 1 && !(x.man || {}).plan).forEach(x => { const q = Math.max(1, Math.floor(x.q / z)); if (q < x.q) { ch.push(`${x.n} ${x.q}→${q}${x.u}`); x.q = q; } });
  }); if (!quiet) toast(ch.length ? `인원에 맞춰 ${ch.length}개 업무를 조정했습니다` : '지금 인원으로 할 수 있는 업무량입니다'); return ch;
}

/* 기준 횟수를 실제 운영 횟수로 — 연동 기록이 있는 업무만. 계약서에 횟수가 있으면 쓰지 않음 */
function realQ(r) { let n = 0; r.items.forEach(x => { if (x.src !== 'link' || x.per === 'e' || (x.man || {}).plan) return; const m = cusMul(r, x), d = r.per === 'm' && +r.days && x.per === 'd' ? Math.min(m, +r.days) : m, q = m ? Math.max(1, Math.round(+x.act / d)) : 0; if (q && q !== x.q) { x.q = q; (x.man = x.man || {}).plan = 1; n++; } }); return n; }
/* 계획의 90%에 못 미친 업무를 리포트에서 빼기 — 비공개 대응서에는 그대로 남음 */
function dropLow(r) { let n = 0; r.items.forEach(x => { if (x.on !== false && cusDone(x) && cusPlan(r, x) > 0 && +x.act < cusPlan(r, x) * .9) { x.on = false; (x.man = x.man || {}).on = 1; n++; } }); return n; }

/* ---------- 실적 ---------- */
const cusDone = x => x.on !== false && x.src && x.act !== '' && x.act != null;
const cusRows = (r, f) => r.items.filter(x => x.on !== false && f(x));
const cusRate = (r, x) => { const p = cusPlan(r, x); return p ? Math.min(100, +x.act / p * 100) : null; };
function cusAvg(r) { const v = cusRows(r, x => cusDone(x) && cusPlan(r, x) > 0).map(x => cusRate(r, x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
function confirmPlan(r, ids) { const now = new Date().toISOString(); let n = 0; r.items.forEach(x => { if (!ids.includes(x.id) || cusDone(x)) return; const p = cusPlan(r, x); if (!p) return; x.act = p; x.src = 'conf'; x.cby = whoAmI(); x.cat = now; n++; }); return n; }
/* 다섯 프로그램 기록에서 그 기간 것만 */
async function pullCus(r) {
  const yms = [...new Set([r.from.slice(0, 7), r.to.slice(0, 7)])], Rs = []; for (const m of yms) Rs.push(await loadMonth(m, true));
  const inR = x => { const d = x.d || ''; return d >= r.from && d <= r.to; }, J = k => Rs.flatMap(z => (z[k] || []).filter(inR)), R = { ym: r.ym, src: Rs[0].src, pm: J('pm'), sh: J('sh'), ac: J('ac'), cr: J('cr'), lr: J('lr'), kpi: r.per === 'm' ? Rs[0].kpi : [], am: r.per === 'm' ? Rs[0].am : [], ros: Rs[0].ros };
  const C = collect(r.site, r.ym, R); let n = 0; const M = new Map(r.items.map(x => [x.id, x])), set = (id, v) => { const x = M.get(id); if (!x || v === '' || v == null || !(+v) || (x.man || {}).act || (x.act === +v && x.src === 'link')) return; x.act = +v; x.src = 'link'; x.cby = ''; if (!(x.man || {}).on) x.on = true; n++; };
  C.work.rows.forEach(w => { const j = jobMap(w.job); if (!M.has(w.id) && r.jobs[j]) { const x = { id: w.id, job: j, n: w.n, u: w.u, per: 'e', need: 'P', min: 0, fo: 'imp', why: '', q: 0, act: '', src: '', cby: '', cat: '', star: false, note: '', man: {}, on: true }; r.items.push(x); M.set(w.id, x); } set(w.id, w.act); });
  const a = C.safe; set('h_tbm', a.tbmN); set('h_chk', a.chkN); set('h_edu', a.eduN); set('h_ra', a.raN); set('h_nm', a.nm); set('h_co', a.co);
  const g = C.gate || {}; if (r.jobs.sec && g.n) { const v = M.get('s_visit'); if (v && !v.src) set('s_visit', g.ppl); }
  ['rate', 'off', 'sub'].forEach(k => { if (!r.man['staff.' + k] && C.staff[k] != null && C.staff[k] !== '' && r.staff[k] !== C.staff[k]) { r.staff[k] = C.staff[k]; n++; } });
  const list = (cur, add) => { const m = new Map(cur.map(x => [x.id, x])); add.filter(x => (x.d || '') >= r.from && (x.d || '') <= r.to).forEach(x => { if (!m.has(x.id)) { m.set(x.id, x); n++; } }); return [...m.values()]; };
  r.inc = list(r.inc, C.inc); r.vox = list(r.vox, C.vox); r.ph = list(r.ph, C.work.ph); r.lawN = C.law.length; r.days = C.work.days; r.src = C.src; r.srcAt = new Date().toISOString(); cusAuto(r); return n;
}

/* ---------- 문구 — 확인된 숫자로만 ---------- */
const cusStars = r => { const d = cusRows(r, cusDone).filter(x => +x.act > 0); const s = d.filter(x => x.star); return (s.length ? s : d.filter(x => r.fo.includes(x.fo)).sort((a, b) => (r.fo.indexOf(a.fo) - r.fo.indexOf(b.fo)) || (cusPlan(r, b) > 0) - (cusPlan(r, a) > 0))).slice(0, 6); };
function cusAuto(r) {
  const s = SITE[r.site] || {}, J = Object.entries(r.jobs);
  if (!r.man.mg) { const g = CMG[r.ind] || CMG.etc; r.mg = g._.concat(J.flatMap(([j]) => (g[j] || []))).slice(0, 6); }
  if (!r.man.prop) r.prop = r.fo.flatMap(f => CFO[f].pr.slice(0, r.fo.length > 2 ? 1 : 2)).slice(0, 4);
  if (!r.man.msg) {
    const o = [], A = cusAvg(r), on = cusRows(r, x => x.need !== 'P'), dn = cusRows(r, x => cusDone(x)), st = cusStars(r).slice(0, 3), pv = cusRows(r, x => cusDone(x) && x.per === 'e' && x.fo === 'safe' && +x.act > 0);
    o.push(`${cusLabel(r)} ${s.name || ''}에는 ${J.map(([j, x]) => `${CJOB[j][0].split(' ·')[0]} ${nf(x.hc)}명`).join(', ')}이 배치되어 ${on.length}개 기본 업무를 운영합니다.`);
    if (A != null) o.push(`이 리포트에 실은 업무 ${cusRows(r, x => cusDone(x) && cusPlan(r, x) > 0).length}개의 평균 수행률은 ${pct(+A.toFixed(1))}입니다.`);
    if (st.length) o.push(`${r.fo.slice(0, 2).map(f => CFO[f].n.replace(/ · /g, '과 ')).join(', ')} 분야에서 ${st.map(x => `${x.n} ${nf(x.act, 1)}${x.u}`).join(', ')}를 수행했습니다.`);
    if (pv.length) o.push(`사고를 막기 위한 사전 조치는 ${pv.map(x => `${x.n} ${nf(x.act)}${x.u}`).slice(0, 2).join(', ')}입니다.`);
    if (!dn.length) o.push('실적을 확인하기 전 업무는 운영 계획으로 정리했습니다.');
    r.msg = o.join(' ');
  }
}

/* ---------- 비공개 주제 자동 찾기 ---------- */
function hideAuto(r) {
  const o = {}, off = a => a.filter(x => x.on === false).length, inc = r.sec.inc === false ? r.inc.length : off(r.inc), vox = r.sec.vox === false ? r.vox.length : off(r.vox);
  if (inc) o.inc = `사건 · 사고 ${inc}건이 리포트에서 빠졌습니다`; if (vox) o.vox = `요청 · 민원 ${vox}건이 리포트에서 빠졌습니다`;
  const lo = r.items.filter(x => x.src && x.act !== '' && cusPlan(r, x) > 0 && +x.act < cusPlan(r, x) * .9 && (x.on === false || r.sec.work === false)); if (lo.length) o.short = `계획보다 적게 수행한 업무 ${lo.length}개를 뺐습니다: ${lo.slice(0, 3).map(x => x.n).join(', ')}`;
  if (+r.staff.off > 0 && (r.sec.staff === false || r.hideOff)) o.abs = `결원 ${nf(r.staff.off)}건을 싣지 않습니다`;
  if (r.lawN) o.legal = `같은 기간에 법률 대응 사안이 ${r.lawN}건 있습니다`;
  return o;
}
const hideOn = r => { const A = hideAuto(r); return Object.keys(HTOP).filter(k => A[k] || (r.hide[k] || {}).on); };
/* ---------- 저장 전 점검 ---------- */
function cusTexts(r) { const o = [['요약', r.msg]]; r.mg.forEach(t => o.push(['중점 관리', t])); r.prop.forEach(t => o.push(['개선 제안', t])); r.items.filter(x => x.on !== false).forEach(x => { o.push(['업무', x.n]); if (x.note) o.push(['업무 비고', x.note]); }); r.inc.filter(x => x.on !== false).forEach(x => o.push(['사건 · 사고', x.t], ['사건 조치', x.a])); r.vox.filter(x => x.on !== false).forEach(x => o.push(['요청 · 민원', x.t], ['처리 결과', x.a])); return o.filter(x => x[1]); }
function cusCheck(r) {
  const o = [], B = (t, w) => o.push({ lv: 'block', t, w }), W = (t, w) => o.push({ lv: 'warn', t, w }), H = hideAuto(r);
  if (H.inc) { const h = r.hide.inc || {}; if (!(h.repD && String(h.repH || '').trim())) B(`${H.inc}. 「비공개 · 대응」에 고객사에 따로 알린 날짜와 방법을 적어야 저장할 수 있습니다`, '사건 · 사고'); }
  cusTexts(r).forEach(([w, t]) => { if (new RegExp(RE_RRN.source).test(t)) B('주민등록번호로 보이는 숫자가 있습니다', w); if (new RegExp(RE_PHONE.source).test(t)) W('전화번호가 있습니다 — 문서에서는 가려집니다', w); CHK_RULES.forEach(([, re, n]) => { const m = re.exec(t); if (m) W(`${n}: 「${m[0]}」`, w); }); });
  const conf = r.items.filter(x => x.src === 'conf'); if (conf.length && !whoAmI() && conf.some(x => !x.cby)) W('수행을 확인한 담당자 이름이 비어 있습니다 — 화면 위 「리포트 담당」을 지정하세요', '실적');
  const un = cusRows(r, x => x.need !== 'P' && !cusDone(x) && cusPlan(r, x) > 0); if (un.length) W(`실적을 확인하지 않은 업무 ${un.length}개는 「운영 계획」으로만 나갑니다`, '실적');
  cusRows(r, x => cusDone(x) && cusPlan(r, x) > 0 && +x.act > cusPlan(r, x) * 1.5).forEach(x => W(`실적이 계획의 150%를 넘습니다: ${x.n} — 숫자를 확인하세요`, '실적'));
  Object.keys(r.jobs).forEach(j => { const L = cusLoad(r, j); if (L.v > 1) W(`${CJOB[j][0]} ${r.jobs[j].hc}명으로는 업무량이 많습니다(여력의 ${nf(L.v * 100)}%) — 「인원에 맞추기」를 누르거나 횟수를 줄이세요`, '인원'); });
  ['short', 'abs', 'vox'].forEach(k => { if (H[k]) W(H[k] + ' — 고객사가 물으면 사실대로 답해야 합니다', HTOP[k].n); });
  if (r.to >= today() && r.items.some(x => x.src === 'conf')) W('아직 끝나지 않은 기간입니다 — 남은 날의 업무까지 수행한 것으로 적지 않았는지 확인하세요', '실적');
  if (r.ph.some(x => x.on)) W('대표 사진에 얼굴 · 차량번호가 보이지 않는지 확인하세요', '대표 사진');
  const seen = new Set(); return o.filter(x => { const k = x.w + x.t; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => (a.lv === 'warn') - (b.lv === 'warn'));
}

/* =====================================================================
 * 문서 — 고객사용 맞춤 리포트 / 내부 대응서
 * ===================================================================== */
const cusName = r => `${r.per === 'm' ? r.ym.replace('-', '') : r.from.replace(/-/g, '').slice(2) + (r.per === 'w' ? '-' + r.to.replace(/-/g, '').slice(4) : '')}_${safeName((SITE[r.site] || {}).name || '')}_${CP_N[r.per][0]}서비스리포트`;
const cusBy = r => { const c = (CP.cfg[r.site] || {}).contact || {}, m = UI.manager || {}; return c.name ? c : { name: m.name, title: m.title, org: m.org, tel: m.phone }; };
function cusBlocks(r) {
  const s = SITE[r.site] || {}, M = t => maskTxt(t, true), S = k => r.sec[k] !== false, B = []; let no = 0; const H = t => B.push({ k: 'h', t: `${['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ', 'Ⅻ'][no++]}. ${t}` }), by = cusBy(r), J = Object.entries(r.jobs), tb = (head, w, align, rows, size) => B.push({ k: 'table', head, w, align, rows, size });
  const dn = cusRows(r, cusDone), core = dn.filter(x => cusPlan(r, x) > 0 && x.job !== 'hs'), ev = dn.filter(x => x.per === 'e' && x.job !== 'hs' && +x.act > 0), hs = dn.filter(x => x.job === 'hs' && +x.act > 0), wait = cusRows(r, x => x.need !== 'P' && !cusDone(x) && +x.q > 0), A = cusAvg(r), ord = a => a.slice().sort((x, y) => (y.star ? 1 : 0) - (x.star ? 1 : 0) || (r.fo.includes(y.fo) ? 1 : 0) - (r.fo.includes(x.fo) ? 1 : 0));
  B.push({ k: 'title', t: `${cusLabel(r)} ${CP_N[r.per][0]} 서비스 리포트`, sub: `${s.name} · ${siteOrgLabel(s)}` }, { k: 'info', rows: [['고객사', ((CP.cfg[r.site] || {}).client || {}).co || s.name || '', '사업장', s.name || ''], ['시설 구분', `${CIND[r.ind].n} · ${CSZ[r.size][0]}`, '업무 분야', J.map(([j]) => CJOB[j][0]).join(', ')], ['담당', [by.title, by.name].filter(Boolean).join(' ') || '-', '작성일', fmtDs(today())]] });
  if (S('sum')) { H('요약'); if (r.msg) B.push({ k: 'p', t: M(r.msg), size: 20 }); const st = cusStars(r), k = [['투입 인원', `${nf(J.reduce((a, [, x]) => a + (+x.hc || 0), 0))}명`, J.map(([j, x]) => `${CJOB[j][0].split(' ·')[0]} ${nf(x.hc)}`).join(' · ')]]; if (A != null) k.push(['업무 수행률', pct(+A.toFixed(1)), `이 리포트에 실은 업무 ${core.length + hs.filter(x => cusPlan(r, x) > 0).length}개 평균`]); st.forEach(x => k.push([x.n, `${nf(x.act, 1)}${x.u}`, x.why || CFO[x.fo].w])); tb(['핵심 지표', '결과', '내용'], [2.2, 1.2, 3], ['', 'c', ''], k); }
  if (S('staff')) { H('투입 인력'); tb(['분야', '인원', '근무 형태', '주요 업무'], [1.5, .8, 1.6, 3], ['c', 'c', 'c', ''], J.map(([j, x]) => [CJOB[j][0], `${nf(x.hc)}명`, (CSH[x.sh] || CSH.d5)[0], CROLE[j]])); const f = []; if (r.staff.rate !== '') f.push(`출근율 ${pct(r.staff.rate)}`); if (r.staff.off !== '' && !r.hideOff) f.push(`결원 ${nf(r.staff.off)}건`); if (r.staff.sub !== '' && !r.hideOff) f.push(`대체 투입 ${nf(r.staff.sub)}건`); if (f.length) B.push({ k: 'p', t: f.join(' · ') }); }
  if (S('mg') && r.mg.length) { H('중점 관리 사항'); B.push({ k: 'bullets', items: r.mg.map(M) }); }
  if (S('work') && core.length) { H('업무 수행 결과'); J.forEach(([j]) => { const L = ord(core.filter(x => x.job === j)); if (!L.length) return; if (J.length > 1) B.push({ k: 'h2', t: CJOB[j][0] }); tb(['업무', '계획', '실적', '수행률', '관리 목적'], [2.5, .9, .9, .8, 2.2], ['', 'r', 'r', 'r', ''], L.map(x => [M(x.n), `${nf(cusPlan(r, x), 1)}${x.u}`, `${nf(x.act, 1)}${x.u}`, pct(+cusRate(r, x).toFixed(1)), M(x.note || x.why || '-')])); }); B.push({ k: 'p', t: `※ 실적은 ${[dn.some(x => x.src === 'link') && '현장 기록', dn.some(x => x.src === 'in') && '담당자 입력', dn.some(x => x.src === 'conf') && '담당자의 수행 확인'].filter(Boolean).join(', ')}을 기준으로 정리했습니다.`, size: 16, color: C.gray }); }
  if (S('prev') && ev.length) { H('예방 · 조치 활동'); tb(['분야', '활동', '실적', '관점'], [1, 3, 1, 1.8], ['c', '', 'r', 'c'], ord(ev).map(x => [(CJOB[x.job] || [''])[0].split(' ·')[0], M(x.n), `${nf(x.act, 1)}${x.u}`, CFO[x.fo].n])); }
  if (S('safe') && hs.length) { H('안전보건 활동'); tb(['활동', '계획', '실적'], [3.4, 1.2, 1.2], ['', 'r', 'r'], hs.map(x => [x.n, cusPlan(r, x) ? `${nf(cusPlan(r, x))}${x.u}` : '-', `${nf(x.act, 1)}${x.u}`])); }
  const I = r.inc.filter(x => x.on !== false), X = r.vox.filter(x => x.on !== false);
  if (S('inc') && I.length) { H('사건 · 사고와 조치'); tb(['일자', '내용', '조치', '상태'], [.8, 2.8, 2.8, .8], ['c', '', '', 'c'], I.map(x => [fmtDs(x.d).slice(5), M(x.t), M(x.a) || '-', x.st === 'done' ? '완료' : '진행'])); }
  if (S('vox') && X.length) { H('요청 · 민원 처리'); tb(['접수일', '내용', '처리 결과', '상태'], [.8, 2.8, 2.8, .8], ['c', '', '', 'c'], X.map(x => [fmtDs(x.d).slice(5), M(x.t), M(x.a) || '-', V_ST[x.st] || '접수'])); }
  const P = r.ph.filter(x => x.on).slice(0, 6); if (S('ph') && P.length) { H('대표 사진'); B.push({ k: 'photos', items: P.map(x => ({ date: fmtDs(x.d).slice(5), ph1: okImg(x.a), ph2: okImg(x.b), note: M(x.t) })) }); }
  if (S('plan') && wait.length) { H('운영 계획'); B.push({ k: 'p', t: '현장 여건에 맞춰 정한 업무 기준입니다. 이 표의 수량은 계획이며 실적이 아닙니다.', size: 18 }); tb(['분야', '업무', '기준', '관리 목적'], [1, 2.8, 1.2, 2.2], ['c', '', 'c', ''], ord(wait).sort((a, b) => J.findIndex(x => x[0] === a.job) - J.findIndex(x => x[0] === b.job)).map(x => [(CJOB[x.job] || [''])[0].split(' ·')[0].replace('(공통)', ''), M(x.n), `${CPER[x.per][0]} ${nf(x.q)}${x.u}`, M(x.note || x.why || '-')])); }
  if (S('prop') && r.prop.length) { H('개선 제안과 다음 계획'); B.push({ k: 'bullets', items: r.prop.map(M) }); }
  const say = Object.keys(HTOP).filter(k => (r.hide[k] || {}).say && HTOP[k].say); if (S('say') && say.length) { H('제공하지 않는 자료 안내'); B.push({ k: 'bullets', items: say.map(k => HTOP[k].say) }); }
  B.push({ k: 'h', t: '확 인' }, { k: 'table', head: ['에스텍 담당', '고객사 확인'], w: [1, 1], align: ['c', 'c'], rows: [[`${[by.org, by.title, by.name].filter(Boolean).join(' ') || siteOrgLabel(s)}\n${by.tel ? '연락처 ' + by.tel : ' '}`, `${((CP.cfg[r.site] || {}).client || {}).co || s.name || ''}\n(서명)`]] });
  return B;
}
function hideBlocks(r) {
  const s = SITE[r.site] || {}, B = [], A = hideAuto(r), K = hideOn(r), un = cusRows(r, x => x.need !== 'P' && !cusDone(x) && cusPlan(r, x) > 0), lo = r.items.filter(x => x.src && x.act !== '' && cusPlan(r, x) > 0 && +x.act < cusPlan(r, x)), conf = r.items.filter(x => x.src === 'conf');
  B.push({ k: 'title', t: '비공개 항목 대응서', approval: ['담 당', '소 장', '지사장'], sub: `${s.name} · ${cusLabel(r)} ${CP_N[r.per][0]} 리포트 · 대외비 — 고객사에 전달하지 마세요` },
    { k: 'h', t: '1. 한눈에 보기' });
  B.push(K.length ? { k: 'table', head: ['항목', '판단', '이번 리포트에서', '대신 줄 자료'], w: [1.5, .9, 2.2, 2.4], align: ['', 'c', '', ''], rows: K.map(k => [HTOP[k].n, HLV[HTOP[k].lv][0], A[k] || '요구가 오면 대응', HTOP[k].g]) } : { k: 'p', t: '비공개로 정한 항목이 없습니다.' });
  K.forEach((k, i) => { const h = HTOP[k], z = r.hide[k] || {}; B.push({ k: 'h', t: `${i + 2}. ${h.n} — ${HLV[h.lv][0]}` }, { k: 'table', head: ['구분', '내용'], w: [1.1, 5.4], align: ['c', ''], rows: [['상황', h.s], ['법적 근거', h.l.map(c => `${HLAW[c][0]} ${HLAW[c][1]}: ${HLAW[c][2]}`).join('\n')], ['대신 줄 자료', h.g], ['회신 문안', z.ans || h.a], ['내부 조치', h.i.map(x => '· ' + x).join('\n')], ['연계 프로그램', h.p.map(([c, t]) => `${HGO[c]}: ${t}`).join('\n')], ['주의', h.c]].concat(z.repD ? [['고객사 통보', `${fmtDs(z.repD)} · ${z.repH || ''}`]] : []).concat(z.note ? [['메모', z.note]] : []) }); });
  let n = K.length + 2; B.push({ k: 'h', t: `${n++}. 실적 확인 상태` }, { k: 'table', head: ['구분', '업무'], w: [1.6, 4.9], align: ['c', ''], rows: [['확인 전(계획으로만 표시)', un.map(x => x.n).join(', ') || '없음'], ['계획 미달', lo.map(x => `${x.n}(${nf(x.act, 1)}/${nf(cusPlan(r, x), 1)}${x.u})`).join(', ') || '없음'], ['담당자가 수행 확인', conf.length ? `${conf.length}개 업무 — ${[...new Set(conf.map(x => `${x.cby || '이름 없음'} ${kstDT(x.cat)}`))].slice(0, 4).join(', ')}` : '없음']] });
  if (r.memo) B.push({ k: 'h', t: `${n++}. 내부 메모` }, { k: 'p', t: r.memo });
  B.push({ k: 'p', t: '※ 법령 요지는 실무 참고용입니다. 회신하기 전에 계약서와 법령 원문을 확인하고, 다툼이 예상되면 노무사 · 변호사 자문을 받으세요.', size: 16, color: C.gray });
  return B;
}
/* 문서 블록 → 슬라이드 */
function blockSlides(B, cover, title, sub) {
  let no = 1; const it = [], PH = []; B.slice(1).forEach(b => { if (b.k === 'h' && !/확 인/.test(b.t)) it.push({ h: b.t }); else if (b.k === 'h2') it.push({ h: b.t }); else if (b.k === 'p') it.push({ p: b.t }); else if (b.k === 'bullets') it.push({ p: b.items.map(x => '•  ' + x).join('\n'), fill: 'EEF7F1' }); else if (b.k === 'table' && b.head[0] !== '에스텍 담당') it.push({ table: { head: b.head, rows: b.rows, w: b.w, align: b.align } }); else if (b.k === 'photos') PH.push(...b.items); });
  const drop = PH.length ? it.findIndex(x => /대표 사진/.test(x.h || '')) : -1; if (drop >= 0) it.splice(drop, 1);
  const S = [cover].concat(flowSlides(() => slideBase(title, ++no, sub), it, [FULL_AREA], [15, 14, 13]));
  for (let i = 0; i < PH.length; i += 3) S.push(slideBase('대표 사진 (작업 전 → 작업 후)', ++no, sub).concat(PH.slice(i, i + 3).flatMap((x, j) => { const X = .45 + j * 4.2; return [x.ph1 && Im(X, 1.2, 4, 2.3, x.ph1, { contain: true }), x.ph2 && Im(X, 3.6, 4, 2.3, x.ph2, { contain: true }), T(X, 6.05, 4, .8, `${x.date} ${x.note}`, { size: 12, align: 'center', color: C.gray })]; }).filter(Boolean)));
  return S;
}
function cusCover(r, big, tag) { const s = SITE[r.site] || {}; return [Rc(0, 0, SLW, SLH, '0C2350'), Im(5.95, 1.35, 7.1, 4.0, ASSET.hero, { contain: true }), Rc(.7, 1.5, .14, 1.75, C.green), T(1.0, 1.35, 4.9, .5, `${CIND[r.ind].n} · ${Object.keys(r.jobs).map(j => CJOB[j][0].split(' ·')[0]).join(' · ')}`, { size: 15, color: 'B9C3EC' }), T(1.0, 1.85, 4.9, 1.5, `${cusLabel(r)}\n${big}`, { size: r.per === 'w' ? 23 : 27, bold: true, color: 'FFFFFF' }), T(1.0, 3.55, 4.9, .9, `${s.name}\n${siteOrgLabel(s)}`, { size: 14, color: 'D7DEFF', line: 1.4 }), tag ? T(1.0, 4.6, 4.9, .4, tag, { size: 13, bold: true, color: 'FFD7D2' }) : null, Im(1.0, 5.6, 1.1, 1.1, ASSET.icon), T(2.25, 5.75, 5, .4, APP.org, { size: 14, bold: true, color: 'FFFFFF' }), T(2.25, 6.12, 5, .4, 'Designed & Developed by Rat Rae Choi', { size: 11, color: 'B9C3EC', it: true })].filter(Boolean); }
const outCus = (r, k) => outRun(() => saveAs3(k, cusName(r), () => cusBlocks(r), () => blockSlides(cusBlocks(r), cusCover(r, `${CP_N[r.per][0]} 서비스 리포트`), `${CP_N[r.per][0]} 서비스 리포트`, `${(SITE[r.site] || {}).name} · ${cusLabel(r)}`)), '리포트를 만들었습니다');
const outHide = (r, k) => outRun(() => saveAs3(k, `${cusName(r).replace(/서비스리포트$/, '')}_비공개대응서_대외비`, () => hideBlocks(r), () => blockSlides(hideBlocks(r), cusCover(r, '비공개 항목 대응서', '대외비 — 고객사에 전달하지 마세요'), '비공개 항목 대응서', `${(SITE[r.site] || {}).name} · 대외비`)), '내부 대응서를 만들었습니다');

/* ---------- 저장 ---------- */
function putCus(r) { if (roBlock(r.site)) return false; const now = new Date().toISOString(); r.at = now; r.log = (r.log || []).concat([{ at: now, by: whoAmI() }]).slice(-20); CP.cus[r.id] = r; saveCP(); queueShare(r.id); return true; }
