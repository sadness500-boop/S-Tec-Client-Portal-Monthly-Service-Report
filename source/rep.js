/* =====================================================================
 * 월간 서비스 리포트 문서 — 공개본(pub) 하나로 Word · PDF · PPT를 똑같이 만듦(메인 프로그램 · 고객사 화면 공용)
 *  Word · PDF는 에스텍 표준 머리글(「The Best Choice」)·바닥글(쪽번호 · 제작자 서명)을 씁니다.
 * Designed & Developed by Rat Rae Choi
 * ===================================================================== */
const V_ST = { new: '접수', prog: '처리 중', done: '완료', hold: '보류' }, EV_N = { work: '주요 작업', imp: '업무 개선', edu: '교육 · 훈련', praise: '우수 사례', org: '행사 지원' }, G_N = { A: '긴급', B: '중요', C: '일반' };
const pubName = P => `${P.ym.replace('-', '')}_${safeName(P.site.name)}_월간서비스리포트`;
const dash = (v, u = '') => v == null || v === '' ? '-' : nf(v, 1) + u;
const rateOf = x => x.plan ? Math.min(999, x.act / x.plan * 100) : null;
/* 표에 다 싣지 않고 사업장에서 의미 있는 순서로 — 계획이 있는 항목 먼저 */
function secNos(P) { let n = 1; const o = { sum: 'Ⅰ' }, R = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ']; ['staff', 'work', 'gate', 'safe', 'inc', 'vox', 'plan'].forEach(k => { if (P[k]) o[k] = R[n++]; }); return o; }
function workLines(P) { return P.work.rows.map(x => [x.j, x.n, x.plan ? `${nf(x.plan, 1)}${x.u}` : '-', `${nf(x.act, 1)}${x.u}`, x.plan ? pct(+rateOf(x).toFixed(1)) : '-']); }
function staffLine(P) { const s = P.staff, b = s.by || {}, J = { sec: '보안', cln: '미화', etc: '기타' }; return Object.entries(J).filter(([k]) => b[k]).map(([k, n]) => `${n} ${nf(b[k])}명`).join(' · '); }
function trendPng(P, w = 1100, h = 330) { return chartPng('bar', { title: '서비스 이행률 추이(%)', labels: P.trend.map(x => +x.ym.slice(5) + '월'), bars: [{ name: '서비스 이행률', data: P.trend.map(x => x.v), color: '#0B1F8A' }], max: 100, val: v => v.toFixed(1) }, w, h); }
function repBlocks(P) {
  const N = secNos(P), K = kpisOf(P), B = [], cut = 40;
  B.push({ k: 'title', t: `${P.label} 월간 서비스 리포트`, sub: `${P.site.name} · ${P.site.org}` },
    { k: 'info', rows: [['고객사', P.site.client, '사업장', P.site.name], ['운영 조직', P.site.org, '업무 분야', P.site.jobs.join(' · ') || '-'], ['담당', [P.by.title, P.by.name].filter(Boolean).join(' ') || '-', '작성일', fmtDs(P.made)]] },
    { k: 'h', t: `${N.sum}. 이번 달 요약` });
  if (P.msg) B.push({ k: 'p', t: P.msg, size: 20 });
  B.push({ k: 'table', head: ['지표', '결과', '내용'], w: [1.6, 1.2, 3.4], align: ['', 'c', ''], rows: [[`서비스 이행률`, P.sla == null ? '-' : `${pct(P.sla)} (${P.grade[0]})`, `${P.parts.filter(x => x.v != null).map(x => `${x.n} ${x.w}`).join(' · ')} 비중으로 계산`]].concat(K.map(x => [x.n, x.v, x.sub || ''])) });
  const miss = P.parts.filter(x => x.v == null).map(x => x.n); if (miss.length) B.push({ k: 'p', t: `※ ${miss.join(', ')}은(는) 이 달에 측정 자료가 없어 계산에서 뺐습니다.`, size: 16, color: C.gray });
  if (P.trend.length > 1) B.push({ k: 'img', src: trendPng(P), wIn: 6.4, ratio: .3 });
  if (P.staff) { const s = P.staff; B.push({ k: 'h', t: `${N.staff}. 인력 운영` }, { k: 'table', head: ['구분', '결과', '구분', '결과'], w: [1.3, 1.6, 1.3, 1.6], align: ['c', 'c', 'c', 'c'], rows: [['운영 인원', dash(s.hc, '명'), '출근율', s.rate == null ? '-' : pct(s.rate)], ['결원 발생', dash(s.off, '건'), '대체 투입', dash(s.sub, '건')], ['신규 배치', dash(s.hire, '명'), '교체 · 퇴직', dash(s.leave, '명')]] }); const l = staffLine(P); if (l) B.push({ k: 'p', t: `분야별 인원: ${l}` }); if (s.note) B.push({ k: 'p', t: s.note }); }
  if (P.work) { const w = P.work; B.push({ k: 'h', t: `${N.work}. 업무 수행` }); if (w.rows.length) B.push({ k: 'table', head: ['분야', '업무', '계획', '실적', '수행률'], w: [.7, 2.8, 1.1, 1.1, .9], align: ['c', '', 'r', 'r', 'r'], rows: workLines(P).slice(0, cut) }); else B.push({ k: 'p', t: '기록된 실적이 없습니다.' });
    if (w.days) B.push({ k: 'p', t: `※ 현장에서 저장한 ${nf(w.days)}일분 일일 실적 기준이며, 계획은 실적을 기록한 날의 하루 계획을 합한 값입니다.`, size: 16, color: C.gray });
    if (w.ev.length) B.push({ k: 'h2', t: '주요 작업 · 개선' }, { k: 'table', head: ['일자', '구분', '내용'], w: [.8, 1, 4.6], align: ['c', 'c', ''], rows: w.ev.map(x => [fmtDs(x.d).slice(5), EV_N[x.k] || '작업', x.t]) });
    if (w.qc) B.push({ k: 'p', t: `고객사 만족도 평가: 5점 만점에 ${nf(w.qc, 2)}점` }); if (w.note) B.push({ k: 'p', t: w.note });
    if (w.ph.length) B.push({ k: 'h2', t: '대표 사진' }, { k: 'photos', items: w.ph.map(x => ({ date: fmtDs(x.d).slice(5), ph1: x.a, ph2: x.b, note: x.t })) }); }
  if (P.gate) { const g = P.gate; B.push({ k: 'h', t: `${N.gate}. 출입 관리` }, { k: 'table', head: ['전체 처리', '방문자', '방문 차량', '방문 업체', '하루 평균'], align: ['c', 'c', 'c', 'c', 'c'], rows: [[dash(g.n, '건'), dash(g.ppl, '명'), dash(g.cars, '대'), dash(g.cos, '곳'), dash(g.day, '건')]] }); if (g.top.length) B.push({ k: 'p', t: `주요 방문 목적: ${g.top.map(([n, c]) => `${n} ${nf(c)}건`).join(' · ')}` }); if (g.note) B.push({ k: 'p', t: g.note }); }
  if (P.safe) { const s = P.safe; B.push({ k: 'h', t: `${N.safe}. 안전보건 활동` }, { k: 'table', head: ['활동', '실적', '이행률'], w: [2.6, 1.4, 1.4], align: ['', 'c', 'c'], rows: [['작업 전 안전회의(TBM)', dash(s.tbmN, '회'), s.tbm == null ? '-' : pct(s.tbm)], ['안전점검', dash(s.chkN, '회'), s.chk == null ? '-' : pct(s.chk)], ['안전보건교육', dash(s.eduN, '회'), s.edu == null ? '-' : pct(s.edu)], ['위험요인 조치', s.open == null ? '-' : `남은 조치 ${nf(s.open)}건`, s.act == null ? '-' : pct(s.act)], ['위험성평가', dash(s.raN, '건'), '-'], ['아차사고 발굴', dash(s.nm, '건'), '-'], ['고객사 합동점검 · 협의', dash(s.co, '회'), '-']] }); if (s.law) B.push({ k: 'p', t: `관계 법령 기준 확인 ${nf(s.law)}건` }); if (s.note) B.push({ k: 'p', t: s.note }); }
  if (P.inc) { B.push({ k: 'h', t: `${N.inc}. 사건 · 사고와 조치` }); B.push(P.inc.length ? { k: 'table', head: ['일자', '등급', '내용', '조치', '상태'], w: [.8, .7, 2.6, 2.6, .8], align: ['c', 'c', '', '', 'c'], rows: P.inc.map(x => [fmtDs(x.d).slice(5), G_N[x.g] || '일반', x.t, x.a || '-', x.st === 'done' ? '완료' : '진행']) } : { k: 'p', t: '이 달에 등록된 사건 · 사고가 없습니다.' }); }
  if (P.vox) { B.push({ k: 'h', t: `${N.vox}. 요청 · 민원 처리` }); B.push(P.vox.length ? { k: 'table', head: ['접수일', '내용', '처리 결과', '상태', '완료일'], w: [.8, 2.6, 2.6, .8, .8], align: ['c', '', '', 'c', 'c'], rows: P.vox.map(x => [fmtDs(x.d).slice(5), x.t, x.a || '-', V_ST[x.st] || '접수', x.dd ? fmtDs(x.dd).slice(5) : '-']) } : { k: 'p', t: '이 달에 접수된 요청 · 민원이 없습니다.' }); }
  if (P.plan) B.push({ k: 'h', t: `${N.plan}. 다음 달 개선 계획` }, P.plan.length ? { k: 'bullets', items: P.plan } : { k: 'p', t: '현재 업무 기준을 그대로 유지합니다.' });
  B.push({ k: 'h', t: '확 인' }, { k: 'table', head: ['에스텍 담당', '고객사 확인'], w: [1, 1], align: ['c', 'c'], rows: [[`${[P.by.org, P.by.title, P.by.name].filter(Boolean).join(' ') || P.site.org}\n${P.by.tel ? '연락처 ' + P.by.tel : ' '}`, `${P.site.client}\n(서명)`]] });
  return B;
}
function repSlides(P) {
  const N = secNos(P), K = kpisOf(P), S = []; let no = 1;
  const sl = (t, els) => S.push(slideBase(t, ++no, `${P.site.name} · ${P.label}`).concat(els.filter(Boolean)));
  const box = (x, y, w, h, t, s) => [Rc(x, y, w, h, 'EEF7F1', { r: .1 }), T(x + .2, y + .1, w - .4, h - .2, t, { size: s || 13, color: C.ink, line: 1.35, valign: 'middle' })];
  S.push([Rc(0, 0, SLW, SLH, '0C2350'), Im(5.95, 1.35, 7.1, 4.0, ASSET.hero, { contain: true }), Rc(.7, 1.5, .14, 1.75, C.green), T(1.0, 1.35, 4.9, .5, P.site.client, { size: 16, color: 'B9C3EC' }), T(1.0, 1.85, 4.9, 1.5, `${P.label}\n월간 서비스 리포트`, { size: 27, bold: true, color: 'FFFFFF' }), T(1.0, 3.55, 4.9, .9, `${P.site.name}\n${P.site.org}`, { size: 14, color: 'D7DEFF', line: 1.4 }), Im(1.0, 5.6, 1.1, 1.1, ASSET.icon), T(2.25, 5.75, 5, .4, APP.name, { size: 13, bold: true, color: 'FFFFFF' }), T(2.25, 6.12, 5, .4, APP.ko, { size: 12, color: 'B9C3EC' })]);
  const e = [Rc(.45, 1.15, 2.9, 2.3, C.navy, { r: .12 }), T(.65, 1.25, 2.5, .4, '서비스 이행률', { size: 13, bold: true, color: 'D7DEFF' }), T(.65, 1.65, 2.5, .95, P.sla == null ? '-' : pct(P.sla), { size: 36, bold: true, color: 'FFFFFF', valign: 'middle' }), T(.65, 2.7, 2.5, .5, `${P.grade[0]}  ${P.grade[1]}`, { size: 16, bold: true, color: 'FFFFFF' })];
  K.slice(0, 6).forEach((x, i) => { const X = 3.5 + (i % 3) * 3.16, Y = 1.15 + Math.floor(i / 3) * 1.18; e.push(Rc(X, Y, 3.04, 1.08, 'FFFFFF', { line: 'DCE3F3', r: .1 }), T(X + .15, Y + .06, 1.5, .35, x.n, { size: 11, bold: true, color: C.gray }), T(X + .15, Y + .36, 2.8, .4, x.v, { size: 19, bold: true, color: C.navy, valign: 'middle' }), T(X + .15, Y + .76, 2.8, .28, x.sub || '', { size: 10, color: C.gray })); });
  if (P.trend.length > 1) e.push(Im(.45, 3.7, 6.6, 2.0, trendPng(P, 1000, 303), { contain: true })); if (P.msg) e.push(...box(P.trend.length > 1 ? 7.25 : .45, 3.75, P.trend.length > 1 ? 5.65 : 12.45, 1.95, P.msg, 13));
  sl(`${N.sum}. 이번 달 요약`, e);
  const evTb = (y, n) => Tb(.45, y, 12.45, tblRows(['일자', '구분', '내용'], P.work.ev.slice(0, n).map(x => [fmtDs(x.d).slice(5), EV_N[x.k] || '작업', x.t]), { align: ['c', 'c', ''] }), [1.3, 1.9, 9.25], { size: 12 }), evIn = !!(P.work && P.work.ev.length && P.work.ev.length <= 3 && (P.staff || P.gate));
  if (P.staff || P.gate) { const s = P.staff, g = P.gate, L = []; if (s) L.push(T(.45, 1.1, 6, .4, `■ ${N.staff}. 인력 운영`, { size: 14, bold: true, color: C.greenD }), Tb(.45, 1.55, 6.1, tblRows(['구분', '결과', '구분', '결과'], [['운영 인원', dash(s.hc, '명'), '출근율', s.rate == null ? '-' : pct(s.rate)], ['결원 발생', dash(s.off, '건'), '대체 투입', dash(s.sub, '건')], ['신규 배치', dash(s.hire, '명'), '교체 · 퇴직', dash(s.leave, '명')]], { align: ['c', 'c', 'c', 'c'] }), [1.5, 1.55, 1.5, 1.55], { size: 13, rowH: [.45, .5, .5, .5] }), T(.45, 3.75, 6.1, 1.6, [staffLine(P), s.note].filter(Boolean).join('\n'), { size: 13, line: 1.4 }));
    if (g) { const X = s ? 6.8 : .45; L.push(T(X, 1.1, 6, .4, `■ ${N.gate}. 출입 관리`, { size: 14, bold: true, color: C.greenD }), Tb(X, 1.55, 6.1, tblRows(['구분', '처리'], [['전체 처리', dash(g.n, '건')], ['방문자', dash(g.ppl, '명')], ['방문 차량', dash(g.cars, '대')], ['방문 업체', dash(g.cos, '곳')], ['하루 평균', dash(g.day, '건')]], { align: ['c', 'c'] }), [3.05, 3.05], { size: 13, rowH: [.4, .38, .38, .38, .38, .38] }), T(X, 4.1, 6.1, 1.4, [g.top.length ? '주요 목적: ' + g.top.map(([n, c]) => `${n} ${nf(c)}건`).join(' · ') : '', g.note].filter(Boolean).join('\n'), { size: 12, line: 1.4 })); }
    if (evIn) L.push(T(.45, 5.2, 12, .4, '■ 주요 작업 · 개선', { size: 14, bold: true, color: C.greenD }), evTb(5.6, 3));
    sl(s && g ? '인력 운영 · 출입 관리' : s ? `${N.staff}. 인력 운영` : `${N.gate}. 출입 관리`, L); }
  if (P.work) { const w = workLines(P), n = 13; for (let i = 0; i < Math.max(1, Math.min(w.length, 39)); i += n) sl(`${N.work}. 업무 수행${w.length > n ? ` (${i / n + 1})` : ''}`, w.length ? [Tb(.45, 1.15, 12.45, tblRows(['분야', '업무', '계획', '실적', '수행률'], w.slice(i, i + n), { align: ['c', '', 'r', 'r', 'r'] }), [1.3, 5.4, 2, 2, 1.75], { size: 12 })] : [T(.6, 1.3, 12, .5, '기록된 실적이 없습니다.', { size: 14, color: C.gray })]);
    if (P.work.ev.length && !evIn) sl('주요 작업 · 개선', [evTb(1.15, 13)]);
    if (P.work.ph.length) sl('대표 사진 (작업 전 → 작업 후)', P.work.ph.slice(0, 3).flatMap((x, i) => { const X = .45 + i * 4.2; return [x.a && Im(X, 1.2, 4, 2.3, x.a, { contain: true }), x.b && Im(X, 3.6, 4, 2.3, x.b, { contain: true }), T(X, 6.05, 4, .8, `${fmtDs(x.d).slice(5)} ${x.t}`, { size: 11, align: 'center', color: C.gray })]; })); }
  if (P.safe) { const s = P.safe; sl(`${N.safe}. 안전보건 활동`, [Tb(.45, 1.15, 12.45, tblRows(['활동', '실적', '이행률'], [['작업 전 안전회의(TBM)', dash(s.tbmN, '회'), s.tbm == null ? '-' : pct(s.tbm)], ['안전점검', dash(s.chkN, '회'), s.chk == null ? '-' : pct(s.chk)], ['안전보건교육', dash(s.eduN, '회'), s.edu == null ? '-' : pct(s.edu)], ['위험요인 조치', s.open == null ? '-' : `남은 조치 ${nf(s.open)}건`, s.act == null ? '-' : pct(s.act)], ['위험성평가 · 아차사고 발굴', `${dash(s.raN, '건')} · ${dash(s.nm, '건')}`, '-'], ['고객사 합동점검 · 협의', dash(s.co, '회'), '-']], { align: ['', 'c', 'c'] }), [6.45, 3, 3], { size: 14, rowH: [.45, .5, .5, .5, .5, .5, .5] }), s.note && T(.45, 5.2, 12.45, 1.4, s.note, { size: 13, line: 1.4 })]); }
  const incT = (y, n) => P.inc.length ? [Tb(.45, y, 12.45, tblRows(['일자', '등급', '내용', '조치', '상태'], P.inc.slice(0, n).map(x => [fmtDs(x.d).slice(5), G_N[x.g] || '일반', x.t, x.a || '-', x.st === 'done' ? '완료' : '진행']), { align: ['c', 'c', '', '', 'c'] }), [1.1, 1, 4.8, 4.5, 1.05], { size: 12 })] : box(.45, y, 12.45, .8, '이 달에 등록된 사건 · 사고가 없습니다.', 15);
  const voxT = (y, n) => P.vox.length ? [Tb(.45, y, 12.45, tblRows(['접수일', '내용', '처리 결과', '상태', '완료일'], P.vox.slice(0, n).map(x => [fmtDs(x.d).slice(5), x.t, x.a || '-', V_ST[x.st] || '접수', x.dd ? fmtDs(x.dd).slice(5) : '-']), { align: ['c', '', '', 'c', 'c'] }), [1.1, 4.6, 4.5, 1.15, 1.1], { size: 12 })] : box(.45, y, 12.45, .8, '이 달에 접수된 요청 · 민원이 없습니다.', 15);
  if (P.inc && P.vox && P.inc.length <= 3 && P.vox.length <= 5) sl('사건 · 사고 / 요청 · 민원', [T(.45, 1.1, 12, .4, `■ ${N.inc}. 사건 · 사고와 조치`, { size: 14, bold: true, color: C.greenD })].concat(incT(1.55, 3), [T(.45, 3.45, 12, .4, `■ ${N.vox}. 요청 · 민원 처리`, { size: 14, bold: true, color: C.greenD })], voxT(3.9, 5)));
  else { if (P.inc) sl(`${N.inc}. 사건 · 사고와 조치`, incT(1.15, 10)); if (P.vox) sl(`${N.vox}. 요청 · 민원 처리`, voxT(1.15, 10)); }
  if (P.plan) sl(`${N.plan}. 다음 달 개선 계획`, [T(.7, 1.3, 11.9, 4.4, (P.plan.length ? P.plan : ['현재 업무 기준을 그대로 유지합니다.']).map(x => '•  ' + x).join('\n'), { size: 18, line: 1.7 }), T(.7, 6.1, 11.9, .5, `문의: ${[P.by.org, P.by.title, P.by.name, P.by.tel].filter(Boolean).join(' ')}`, { size: 13, color: C.gray })]);
  return S;
}
async function outPub(P, kind) {
  const nm = pubName(P); busy(true, '리포트를 만드는 중…');
  try {
    if (kind === 'docx') await download(await packDocx(blocksToDocx(repBlocks(P)), nm), nm + '.docx');
    else if (kind === 'pptx') await download(await slidesToPptx(repSlides(P), nm), nm + '.pptx');
    else await download(await blocksToPdf(repBlocks(P), nm), nm + '.pdf');
    toast('리포트를 만들었습니다');
  } catch (e) { console.error(e); toast('만들지 못했습니다: ' + (e.message || e), 4500); } finally { busy(false); }
}
