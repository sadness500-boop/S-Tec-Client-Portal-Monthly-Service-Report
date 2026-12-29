
function isOwnerUser() { const p = window.STCP_AUTH && STCP_AUTH.profile; return !!(p && p.role === 'owner'); }
async function loadOwnerManual() {
  if (MANUAL.admin) return true;
  if (!isOwnerUser()) { toast('제작자 관리매뉴얼은 제작자만 볼 수 있습니다'); return false; }
  try {
    const c = window.STCP_AUTH && STCP_AUTH.client; if (!c || !c.storage) throw new Error('로그인이 필요합니다');
    const { data, error } = await c.storage.from('owner-docs').download('stcp/admin-guide.json');
    if (error || !data) throw new Error((error && error.message) || '없음');
    MANUAL.admin = JSON.parse(await data.text()); return true;
  } catch (e) { toast('제작자 관리매뉴얼을 불러오지 못했습니다: ' + (e.message || e)); return false; }
}

/* ---------- 매뉴얼 화면 사진 (media/manual/*.jpg — 없으면 사진 없이) ---------- */
const MAN_IMG = {};
async function manualImgs(kind) {
  const ids = [...new Set(MANUAL[kind].sections.map(s => s.img).filter(Boolean))];
  await Promise.all(ids.map(async id => {
    if (MAN_IMG[id] !== undefined) return;
    try { const r = await fetch(mediaUrl(`media/manual/${id}.jpg`)); if (!r.ok) throw 0; const b = await r.blob(); MAN_IMG[id] = await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }); }
    catch (e) { MAN_IMG[id] = null; }
  }));
}
const MAN_CAP = { m_main: '메인 화면 — 앱 아이콘 · 디오라마 · 이번 달 현황', m_dash: '포털 현황 — 사업장별 리포트 진행', m_rep: '월간 리포트 작성 — 연동 자료와 공개 스위치', m_check: '공개 전 점검', m_link: '연동 자료 — 프로그램별 원본', m_pv: '고객사 화면 미리보기', m_req: '요청 · 만족도', m_acc: '고객사 접속 권한', m_arc: '보관함 · 12개월 묶음', m_set: '사업장 · 설정', m_client: '고객사가 보는 화면 — 요약' };

/* ---------- 매뉴얼 → 문서 블록(Word·PDF) ---------- */
function manualBlocks(kind) {
  const M = MANUAL[kind], B = [];
  B.push({ k: 'title', t: `${APP.name}\n${M.title}`, sub: `${APP.ko} ${APP.version} · ${M.en} · ${M.sub}` });
  B.push({ k: 'info', rows: [['프로그램', `${APP.name} (${APP.ko})`, '버전', `${APP.version} · ${fmtDs(kstNow())}`], ['대상', kind === 'user' ? '현장 소장 · 지사 담당자 · 승인자' : '제작자(owner) · 관리자(admin)', '웹 주소', APP.shareUrl]] });
  B.push({ k: 'h', t: '목 차' }); B.push({ k: 'p', t: M.sections.map((s, i) => `${i + 1}. ${s.h}`).join('\n') });
  M.sections.forEach((s, i) => {
    B.push({ k: 'pb' }); B.push({ k: 'h', t: `${i + 1}. ${s.h}` });
    B.push({ k: 'box', title: '핵심', items: s.key });
    if (s.img && MAN_IMG[s.img]) B.push({ k: 'img', src: MAN_IMG[s.img], wIn: 6.4, ratio: MAN_RATIO[s.img] || .56, caption: '▲ ' + (MAN_CAP[s.img] || '') });
    s.blocks.forEach(b => {
      if (b.p) B.push({ k: 'p', t: b.p });
      if (b.ol) B.push({ k: 'p', t: b.ol.map((x, j) => `${j + 1}) ${x}`).join('\n') });
      if (b.ul) B.push({ k: 'bullets', items: b.ul });
      if (b.table) B.push({ k: 'table', head: b.table.head, rows: b.table.rows, w: b.table.head.length === 2 ? [1.3, 4] : b.table.head.length === 3 ? [1.4, 1.2, 3.4] : undefined });
      if (b.tip) B.push({ k: 'box', title: '💡 도움말', items: [b.tip] });
      if (b.warn) B.push({ k: 'box', title: '⚠ 주의', items: [b.warn] });
    });
  });
  B.push({ k: 'p', t: `\n${APP.name} ${APP.version} — Designed & Developed by Rat Rae Choi` });
  return B;
}
const MAN_RATIO = {};
/* ---------- 매뉴얼 → 슬라이드(PPT·PDF) ---------- */
function manualSlides(kind) {
  const M = MANUAL[kind], S = []; let no = 1;
  S.push([Rc(0, 0, SLW, SLH, '0C2350'), Im(SLW * .46, 0, SLW * .54, SLH, ASSET.hero, { cover: true, alpha: .9 }), Rc(.7, 1.4, .14, 1.9, C.green),
    T(1.0, 1.25, 6.5, .5, `${APP.org} · ${APP.ko}`, { size: 15, color: 'B9C3EC' }), T(1.0, 1.75, 6.5, 1.2, M.title, { size: 40, bold: true, color: 'FFFFFF' }),
    T(1.0, 2.85, 6.5, .5, `${M.en} · ${APP.version}`, { size: 16, color: 'D7DEFF' }), T(1.0, 3.5, 6.3, 1, M.sub, { size: 13, color: 'B9C3EC' }),
    Im(1.0, 5.4, 1.1, 1.1, ASSET.icon), T(2.25, 5.5, 5, .5, APP.name, { size: 14, bold: true, color: 'FFFFFF' }), T(2.25, 5.9, 5, .5, 'Designed & Developed by Rat Rae Choi', { size: 11, color: 'B9C3EC', it: true })]);
  S.push(slideBase('목 차', ++no).concat([Im(.6, 1.3, 4, 5.3, ASSET.fig.cute_sec, { contain: true }), T(5.2, 1.25, 7.6, 5.7, M.sections.map((s, i) => `${i + 1}.  ${s.h}`).join('\n'), { size: 17, color: C.ink, line: 1.45 })]));
  M.sections.forEach((s, i) => {
    const im = s.img && MAN_IMG[s.img], els = slideBase(`${i + 1}. ${s.h}`, ++no, M.title);
    els.push(Rc(.45, 1.15, im ? 5.2 : 12.45, 5.75, 'EEF7F1', { r: .1 }), T(.7, 1.25, im ? 4.8 : 12, .45, '핵심', { size: 14, bold: true, color: C.greenD }), T(.75, 1.75, im ? 4.75 : 11.9, 5.0, s.key.map(k => '✔  ' + k).join('\n'), { size: 16, color: C.ink, line: 1.55 }));
    if (im) els.push(Im(5.85, 1.15, 7.05, 5.2, im, { contain: true }), T(5.85, 6.4, 7.05, .4, '▲ ' + (MAN_CAP[s.img] || ''), { size: 10, color: C.gray, align: 'center' }));
    S.push(els);
    s.blocks.filter(b => b.table).forEach(b => {
      const n = b.table.head.length, cw = n === 2 ? [3.2, 9.25] : n === 3 ? [3, 2.2, 7.25] : b.table.head.map(() => 12.45 / n);
      S.push(slideBase(`${i + 1}. ${s.h}`, ++no, M.title).concat([Tb(.45, 1.15, 12.45, tblRows(b.table.head, b.table.rows.slice(0, 12)), cw, { size: b.table.rows.length > 7 ? 10 : 12 })]));
    });
    const tx = s.blocks.filter(b => b.ol || b.p || b.ul || b.tip || b.warn).map(b => b.ol ? b.ol.map((x, j) => `${j + 1}) ${x}`).join('\n') : b.ul ? b.ul.map(x => '• ' + x).join('\n') : b.tip ? '💡 ' + b.tip : b.warn ? '⚠ ' + b.warn : b.p).join('\n\n');
    if (tx) S.push(slideBase(`${i + 1}. ${s.h}`, ++no, M.title).concat([T(.6, 1.2, 12.2, 5.8, tx, { size: tx.length > 700 ? 12 : 14, color: C.ink, line: 1.4 })]));
  });
  return S;
}
async function outManual(kind, fmt) {
  if (kind === 'admin' && !(await loadOwnerManual())) return;
  busy(true, `${MANUAL[kind].title} 만드는 중…`);
  try {
    await manualImgs(kind);
    await Promise.all(Object.entries(MAN_IMG).filter(([k, v]) => v && !MAN_RATIO[k]).map(async ([k, v]) => { const im = await loadImg(v); MAN_RATIO[k] = im.naturalHeight / im.naturalWidth; }));
    const nm = `${MANUAL[kind].file}_${APP.version}`;
    if (fmt === 'docx') await download(await packDocx(blocksToDocx(manualBlocks(kind)), nm), nm + '.docx');
    else if (fmt === 'pptx') await download(await slidesToPptx(manualSlides(kind), nm), nm + '.pptx');
    else if (fmt === 'pptpdf') await download(await slidesToPdf(manualSlides(kind), nm), nm + '_슬라이드.pdf');
    else await download(await blocksToPdf(manualBlocks(kind), nm), nm + '.pdf');
    toast(`${MANUAL[kind].title}를 만들었습니다`);
  } catch (e) { console.error(e); toast('만들지 못했습니다: ' + (e.message || e), 5000); } finally { busy(false); }
}
/* ---------- 프로그램 안 매뉴얼 창 ---------- */
async function openManual(kind) {
  if (kind === 'admin' && !(await loadOwnerManual())) return;
  const M = MANUAL[kind];
  const html = M.sections.map((s, i) => `<section id="man${i}" style="margin-bottom:18px"><h3 style="margin:0 0 6px;color:var(--nv)">${i + 1}. ${esc(s.h)}</h3><ul class="hl" style="margin-bottom:8px">${s.key.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
    ${s.blocks.map(b => b.p ? `<p style="font-size:13.5px">${esc(b.p)}</p>` : b.ol ? `<ol style="font-size:13.5px;padding-left:20px">${b.ol.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : b.ul ? `<ul style="font-size:13.5px;padding-left:20px">${b.ul.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : b.table ? `<div class="tblw" style="margin:6px 0"><table class="t" style="min-width:0"><thead><tr>${b.table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : b.tip ? `<p class="spiform">💡 ${esc(b.tip)}</p>` : b.warn ? `<p class="spiform" style="background:#FFF4E5">⚠ ${esc(b.warn)}</p>` : '').join('')}</section>`).join('');
  openModal(`<h2>📘 ${esc(M.title)} <small class="hint">${esc(M.en)} · ${APP.version}</small></h2><div class="sub">${esc(M.sub)}</div>
    <div class="row" style="margin-bottom:10px">${kind === 'user' ? (isOwnerUser() ? '<button class="btn sm" id="mnOther">🛡️ 제작자 관리매뉴얼</button>' : '') : '<button class="btn sm" id="mnOther">👤 사용자 매뉴얼</button>'}<button class="btn sm bw" style="color:#fff;border:0" data-mf="docx">⬇ Word</button><button class="btn sm bp" style="color:#fff;border:0" data-mf="pptx">⬇ PPT</button><button class="btn sm bf" style="color:#fff;border:0" data-mf="pdf">⬇ PDF</button></div>
    <div class="row" style="margin-bottom:10px">${M.sections.map((s, i) => `<a class="chip" href="#man${i}">${i + 1}. ${esc(s.h)}</a>`).join('')}</div>
    <div style="max-height:62vh;overflow:auto;padding-right:6px">${html}</div>
    <div class="mrow"><a class="btn" href="${APP.repo}#readme" target="_blank" rel="noopener">GitHub 안내</a><button class="btn pri" id="mClose">닫기</button></div>`, md => {
    md.querySelector('#mClose').onclick = closeModal; const mo = md.querySelector('#mnOther'); if (mo) mo.onclick = () => openManual(kind === 'user' ? 'admin' : 'user');
    md.querySelectorAll('[data-mf]').forEach(b => b.onclick = () => outManual(kind, b.dataset.mf));
  }, 2);
}
