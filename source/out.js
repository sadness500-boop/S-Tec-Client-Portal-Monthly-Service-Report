/* =====================================================================
 * 내부용 출력 — 🔒 내부 검토본(Word · PPT · PDF) · 📦 12개월 실적 묶음(Word · PDF · PPT) · 📊 월별 실적표(엑셀)
 * Designed & Developed by Rat Rae Choi
 * ===================================================================== */
async function outRun(fn, ok) { busy(true, '문서를 만드는 중…'); try { await fn(); toast(ok || '문서를 만들었습니다'); } catch (e) { console.error(e); toast('만들지 못했습니다: ' + (e.message || e), 4500); } finally { busy(false); } }
/* 고객사에 나가지 않는 내용(비공개 항목 · 불만 원문 · 법률 사안 건수 · 점검 결과 · 연동 상태)까지 모은 지사 보고용 */
function innerBlocks(r) {
  const s = SITE[r.site] || {}, d = r.d, A = slaOf(d, r.on), pc = precheck(r), hid = [], yn = x => x.on === false ? '비공개' : '공개';
  SECS.forEach(([k, , n]) => { if (r.on[k] === false) hid.push(n); });
  const cr = d.vox.filter(x => x.src === 'stcr');
  return [{ k: 'title', t: `${ymLabel(r.ym)} 리포트 내부 검토본`, approval: ['담 당', '소 장', '지사장'], sub: `${s.name} · ${siteOrgLabel(s)} · 대외비 — 고객사에 전달하지 마세요` },
    { k: 'info', rows: [['상태', `${ST[r.st][0]}${r.rv ? ` (제${r.rv}판)` : ''}`, '작성 · 승인', `${r.by || '-'} · ${r.okBy || '-'}`], ['서비스 이행률', A.v == null ? '-' : `${pct(+A.v.toFixed(1))} (${slaGrade(A.v)[0]})`, '연동 시각', r.srcAt ? kstDT(r.srcAt) : '-']] },
    { k: 'h', t: '1. 공개 전 점검' }, pc.length ? { k: 'table', head: ['구분', '위치', '내용'], w: [.8, 1.2, 4.4], align: ['c', 'c', ''], rows: pc.map(x => [x.lv === 'block' ? '고쳐야 함' : '확인', x.w, x.t]) } : { k: 'p', t: '남은 점검 항목이 없습니다.' },
    { k: 'h', t: '2. 고객사에 공개하지 않는 내용' }, { k: 'bullets', items: [hid.length ? `비공개로 둔 항목: ${hid.join(', ')}` : '항목 전체를 공개합니다', `비공개로 둔 업무 ${d.work.rows.filter(x => x.on === false).length}개 · 사건 ${d.inc.filter(x => x.on === false).length}건 · 요청 ${d.vox.filter(x => x.on === false).length}건`, `법률 대응 사안 ${d.lawN || 0}건 — 검토 내용은 법률 대응 시스템에서 확인`] },
    { k: 'h', t: '3. 고객 불만처리 접수' }, cr.length ? { k: 'table', head: ['접수일', '분류', '원문', '공개 문구 · 처리', '공개'], w: [.8, 1.4, 2.6, 2, .6], align: ['c', '', '', '', 'c'], size: 15, rows: cr.map(x => [fmtDs(x.d).slice(5), x.t, x.ref || '-', x.a || '-', yn(x)]) } : { k: 'p', t: '이 달에 접수된 불만이 없습니다.' },
    { k: 'h', t: '4. 사건 · 사고' }, d.inc.length ? { k: 'table', head: ['일자', '등급', '내용', '조치', '법률 시기 겹침', '공개'], w: [.8, .6, 2.4, 2.2, .8, .6], align: ['c', 'c', '', '', 'c', 'c'], size: 15, rows: d.inc.map(x => [fmtDs(x.d).slice(5), G_N[x.g], x.t, x.a || '-', x.legal ? '예' : '-', yn(x)]) } : { k: 'p', t: '없음' },
    { k: 'h', t: '5. 연동 상태' }, { k: 'table', head: ['프로그램', '상태', '자료'], w: [2, 1.4, 3], align: ['', 'c', ''], rows: Object.entries(LINKS).map(([c, L]) => { const x = (r.src || {})[c] || {}; return [L.n, x.on ? '연결' : x.err || '자료 없음', L.get.replace(/ → .*/, '')]; }) },
    { k: 'h', t: '6. 내부 메모' }, { k: 'p', t: r.memo || '-' }];
}
function innerSlides(r) {
  const s = SITE[r.site] || {}, d = r.d, S = [], sub = `${s.name} · 대외비`, cut = (t, n) => { t = String(t || '-'); return t.length > n ? t.slice(0, n - 1) + '…' : t; }, yn = x => x.on === false ? '비공개' : '공개'; let no = 1;
  const c = repSlides(pubOf(r))[0]; c.filter(e => e.t === 'text' && /월간 서비스 리포트/.test(e.text) && /\n/.test(e.text)).forEach(e => { e.text = '월간 리포트\n내부 검토본'; }); c.push(T(1.0, 4.6, 4.9, .4, '대외비 — 고객사에 전달하지 마세요', { size: 13, bold: true, color: 'FFD7D2' })); S.push(c);
  const A = slaOf(d, r.on), hid = SECS.filter(([k]) => r.on[k] === false).map(x => x[2]), off = a => a.filter(x => x.on === false).length, it = [];
  const add = (h, head, rows, w, none) => { it.push({ h }); it.push(rows.length ? { table: { head, rows, w } } : { p: none, fill: 'EEF7F1' }); };
  add('1. 상태와 비공개 내용', ['구분', '내용'], [['상태', `${ST[r.st][0]}${r.rv ? ` (제${r.rv}판)` : ''}`], ['작성 · 승인', `${r.by || '-'} · ${r.okBy || '-'}`], ['서비스 이행률', A.v == null ? '-' : `${pct(+A.v.toFixed(1))} (${slaGrade(A.v)[0]})`], ['비공개로 둔 항목', hid.join(', ') || '없음(항목 전체 공개)'], ['비공개로 둔 세부 내용', `업무 ${off(d.work.rows)}개 · 사건 ${off(d.inc)}건 · 요청 ${off(d.vox)}건`], ['법률 대응 사안', `${d.lawN || 0}건 — 검토 내용은 법률 대응 시스템에서 확인`], ['내부 메모', cut(r.memo, 260)]], [3, 9.45]);
  add('2. 공개 전 점검', ['구분', '위치', '내용'], precheck(r).map(x => [x.lv === 'block' ? '고쳐야 함' : '확인', x.w, cut(x.t, 130)]), [1.5, 2.3, 8.65], '남은 점검 항목이 없습니다.');
  add('3. 고객 불만처리 접수', ['접수일', '분류', '원문', '공개 문구 · 처리', '공개'], d.vox.filter(x => x.src === 'stcr').map(x => [fmtDs(x.d).slice(5), cut(x.t, 40), cut(x.ref, 120), cut(x.a, 100), yn(x)]), [1.1, 2.5, 4.5, 3.25, 1.1], '이 달에 접수된 불만이 없습니다.');
  add('4. 사건 · 사고', ['일자', '등급', '내용', '조치', '법률 시기 겹침', '공개'], d.inc.map(x => [fmtDs(x.d).slice(5), G_N[x.g], cut(x.t, 100), cut(x.a, 100), x.legal ? '예' : '-', yn(x)]), [1.1, 1, 4.25, 3.35, 1.65, 1.1], '이 달에 등록된 사건 · 사고가 없습니다.');
  add('5. 연동 상태', ['프로그램', '상태', '자료'], Object.entries(LINKS).map(([c2, L]) => { const x = (r.src || {})[c2] || {}; return [L.n, x.on ? '연결' : x.err || '자료 없음', L.get.replace(/ → .*/, '')]; }), [3.6, 2.2, 6.65], '-');
  flowSlides(() => slideBase('리포트 내부 검토본', ++no, sub), it, [FULL_AREA], [15, 14, 13]).forEach(x => S.push(x));
  return S;
}
const outInner = (r, kind) => outRun(() => { const s = SITE[r.site] || {}; return saveAs3(kind || 'docx', `${r.ym.replace('-', '')}_${safeName(s.name)}_내부검토본_대외비`, () => innerBlocks(r), () => innerSlides(r)); });

/* ---------- 12개월 묶음 ---------- */
function yearRows(R) { return R.map(r => { const P = r.pub || pubOf(r), A = P.parts.map(x => x.v); return { r, P, ym: r.ym, sla: P.sla, A, hc: (P.staff || {}).hc, tbm: (P.safe || {}).tbmN, inc: P.inc ? P.inc.length : null, vox: P.vox ? P.vox.length : null, done: P.vox ? P.vox.filter(x => x.st === 'done').length : null, gate: (P.gate || {}).n, sat: (P.work || {}).qc }; }); }
const avgOf = a => { const v = a.filter(x => x != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; }, sumOf = a => a.reduce((x, y) => x + (+y || 0), 0), pn = v => v == null ? '-' : pct(+v.toFixed(1));
function yearWork(Y) { const m = new Map(); Y.forEach(y => ((y.P.work || {}).rows || []).forEach(x => { const k = x.j + x.n, o = m.get(k) || { j: x.j, n: x.n, u: x.u, act: 0, c: 0 }; o.act += x.act; o.c++; m.set(k, o); })); return [...m.values()].map(o => { if (/[%점분]/.test(o.u)) o.act = +(o.act / o.c).toFixed(1); return o; }); }
function yearChart(Y) { return chartPng('bar', { title: '월별 서비스 이행률(%)', labels: Y.map(y => +y.ym.slice(5) + '월'), bars: [{ name: '서비스 이행률', data: Y.map(y => y.sla || 0), color: '#0B1F8A' }], max: 100, val: v => v.toFixed(1) }, 1100, 360); }
function yearKpi(Y) { return [['평균 서비스 이행률', pn(avgOf(Y.map(y => y.sla)))], ['평균 출근율', pn(avgOf(Y.map(y => y.A[0])))], ['평균 업무 수행률', pn(avgOf(Y.map(y => y.A[1])))], ['평균 안전 이행률', pn(avgOf(Y.map(y => y.A[2])))], ['작업 전 안전회의(TBM)', nf(sumOf(Y.map(y => y.tbm))) + '회'], ['사건 · 사고', nf(sumOf(Y.map(y => y.inc))) + '건'], ['요청 · 민원 처리', `${nf(sumOf(Y.map(y => y.done)))} / ${nf(sumOf(Y.map(y => y.vox)))}건`], ['출입 처리', nf(sumOf(Y.map(y => y.gate))) + '건']]; }
function bundleBlocks(s, R) {
  const Y = yearRows(R), W = yearWork(Y), imp = Y.flatMap(y => ((y.P.work || {}).ev || []).map(x => Object.assign({ ym: y.ym }, x))), P = Y[Y.length - 1].P, K = yearKpi(Y), al = ['c'].concat(Array(8).fill('c'));
  return [{ k: 'title', t: `서비스 운영 실적 보고서\n${ymLabel(R[0].ym)} ~ ${ymLabel(R[R.length - 1].ym)}`, sub: `${s.name} · ${siteOrgLabel(s)}` },
    { k: 'info', rows: [['고객사', P.site.client, '사업장', s.name], ['운영 조직', P.site.org, '업무 분야', P.site.jobs.join(' · ')], ['대상 기간', `${R.length}개월`, '작성일', fmtDs(kstNow())]] },
    { k: 'h', t: 'Ⅰ. 기간 실적 요약' }, { k: 'table', head: ['지표', '결과', '지표', '결과'], w: [1.7, 1.2, 1.7, 1.2], align: ['c', 'c', 'c', 'c'], rows: [0, 2, 4, 6].map(i => K[i].concat(K[i + 1])) }, { k: 'img', src: yearChart(Y), wIn: 6.4, ratio: .327 },
    { k: 'h', t: 'Ⅱ. 월별 실적' }, { k: 'table', head: ['월', '이행률', '출근율', '업무', '안전', '인원', 'TBM', '사건', '요청 처리'], w: [1, .9, .9, .9, .9, .7, .7, .7, 1], align: al, size: 16, rows: Y.map(y => [y.ym.replace('-', '.'), pn(y.sla), pn(y.A[0]), pn(y.A[1]), pn(y.A[2]), dash(y.hc), dash(y.tbm), dash(y.inc), y.vox == null ? '-' : `${y.done}/${y.vox}`]) },
    W.length ? { k: 'h', t: 'Ⅲ. 업무 항목별 누계' } : null, W.length ? { k: 'table', head: ['분야', '업무', '누계 실적', '기록한 달'], w: [.8, 3, 1.4, 1], align: ['c', '', 'r', 'c'], rows: W.map(x => [x.j, x.n, `${nf(x.act, 1)}${x.u}${/[%점분]/.test(x.u) ? ' (평균)' : ''}`, `${x.c}개월`]) } : null,
    imp.length ? { k: 'h', t: 'Ⅳ. 주요 작업 · 개선 실적' } : null, imp.length ? { k: 'table', head: ['일자', '구분', '내용'], w: [1, 1, 4.4], align: ['c', 'c', ''], rows: imp.map(x => [fmtDs(x.d), EV_N[x.k] || '작업', x.t]) } : null,
    { k: 'p', t: '※ 승인된 월간 서비스 리포트의 공개 내용만 묶었습니다. 이행률은 달마다 측정된 영역만 비중대로 계산한 값입니다.', size: 16, color: C.gray }].filter(Boolean);
}
function bundleSlides(s, R) {
  const Y = yearRows(R), K = yearKpi(Y), W = yearWork(Y), S = [], per = `${ymLabel(R[0].ym)} ~ ${ymLabel(R[R.length - 1].ym)}`; let no = 1;
  const c = repSlides(Y[Y.length - 1].P)[0]; c.filter(e => e.t === 'text' && /월간 서비스 리포트/.test(e.text) && /\n/.test(e.text)).forEach(e => { e.text = '서비스 운영\n실적 보고서'; }); c.push(T(1.0, 4.6, 4.9, .4, per, { size: 13, color: 'D7DEFF' })); S.push(c);
  const e = slideBase('1. 기간 실적 요약', ++no, `${s.name} · ${R.length}개월`); K.forEach((x, i) => { const X = .45 + (i % 4) * 3.14, Yy = 1.15 + Math.floor(i / 4) * 1.15; e.push(Rc(X, Yy, 3.02, 1.03, i ? 'FFFFFF' : C.navy, { line: i ? 'DCE3F3' : undefined, r: .1 }), T(X + .15, Yy + .08, 2.8, .35, x[0], { size: 12, bold: true, color: i ? C.gray : 'D7DEFF' }), T(X + .15, Yy + .42, 2.8, .5, x[1], { size: 21, bold: true, color: i ? C.navy : 'FFFFFF', valign: 'middle' })); }); e.push(Im(.45, 3.6, 12.45, 3.2, yearChart(Y), { contain: true })); S.push(e);
  S.push(slideBase('2. 월별 실적', ++no, s.name).concat([Tb(.45, 1.15, 12.45, tblRows(['월', '이행률', '출근율', '업무', '안전', '인원', 'TBM', '사건', '요청 처리'], Y.map(y => [y.ym.replace('-', '.'), pn(y.sla), pn(y.A[0]), pn(y.A[1]), pn(y.A[2]), dash(y.hc), dash(y.tbm), dash(y.inc), y.vox == null ? '-' : `${y.done}/${y.vox}`]), { align: Array(9).fill('c') }), [1.65, 1.35, 1.35, 1.35, 1.35, 1.35, 1.35, 1.35, 1.35], { size: 12.5 })]));
  if (W.length) S.push(slideBase('3. 업무 항목별 누계', ++no, s.name).concat([Tb(.45, 1.15, 12.45, tblRows(['분야', '업무', '누계 실적', '기록한 달'], W.slice(0, 13).map(x => [x.j, x.n, `${nf(x.act, 1)}${x.u}`, `${x.c}개월`]), { align: ['c', '', 'r', 'c'] }), [1.6, 6.05, 2.6, 2.2], { size: 12 })]));
  return S;
}
const outBundle = (s, R, k) => outRun(() => saveAs3(k, `${R[0].ym.replace('-', '')}-${R[R.length - 1].ym.replace('-', '')}_${safeName(s.name)}_서비스운영실적`, () => bundleBlocks(s, R), () => bundleSlides(s, R)));
const outYearXlsx = (s, R) => outRun(async () => {
  const Y = yearRows(R), wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('월별 실적'), H = ['월', '서비스 이행률(%)', '출근율(%)', '업무 수행률(%)', '안전 이행률(%)', '요청 처리율(%)', '사건 조치율(%)', '운영 인원', 'TBM(회)', '출입(건)', '사건(건)', '요청(건)', '요청 완료(건)', '만족도(5점)'];
  xlTitle(ws, `월별 서비스 실적 — ${s.name}`, `${siteOrgLabel(s)} · ${ymLabel(R[0].ym)} ~ ${ymLabel(R[R.length - 1].ym)} · 승인 · 공개한 리포트 기준`, H.length); xlHead(ws, 4, H, XL.navy);
  Y.forEach((y, i) => xlRow(ws, 5 + i, [y.ym, y.sla].concat(y.A, [y.hc, y.tbm, y.gate, y.inc, y.vox, y.done, y.sat]).map(v => v == null ? '' : v), { center: [0] }));
  const n = 5 + Y.length, L = i => String.fromCharCode(65 + i), a = ['평균 · 합계']; for (let i = 1; i < H.length; i++) a.push({ formula: `IFERROR(${i <= 7 || i === 13 ? 'AVERAGE' : 'SUM'}(${L(i)}5:${L(i)}${n - 1}),"")` }); const rw = xlRow(ws, n, a, { bold: true, fill: XL.tot, center: [0] }); for (let i = 2; i <= H.length; i++) { rw.getCell(i).numFmt = i <= 8 || i === 14 ? '#,##0.0' : '#,##0'; rw.getCell(i).alignment = { horizontal: 'right' }; }
  ws.getColumn(1).width = 14; for (let i = 2; i <= H.length; i++) ws.getColumn(i).width = 12; ws.views = [{ state: 'frozen', ySplit: 4, xSplit: 1 }];
  const w2 = wb.addWorksheet('업무 항목별'), h2 = ['분야', '업무', '단위'].concat(Y.map(y => y.ym)); xlTitle(w2, `업무 항목별 월 실적 — ${s.name}`, '공개한 업무 항목만', h2.length); xlHead(w2, 4, h2, XL.navy); yearWork(Y).forEach((x, i) => xlRow(w2, 5 + i, [x.j, x.n, x.u].concat(Y.map(y => { const f = ((y.P.work || {}).rows || []).find(z => z.j === x.j && z.n === x.n); return f ? f.act : ''; })), { center: [0, 2] })); w2.getColumn(2).width = 30; for (let i = 4; i <= h2.length; i++) w2.getColumn(i).width = 11; w2.views = [{ state: 'frozen', ySplit: 4, xSplit: 3 }];
  await xlSave(wb, `${R[R.length - 1].ym.replace('-', '')}_${safeName(s.name)}_월별서비스실적.xlsx`);
}, '엑셀을 만들었습니다');
