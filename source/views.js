/* =====================================================================
 * S-Tec Client Portal & Monthly Service Report — 화면
 *  📊 포털 현황 · 📝 월간 리포트 · 🔗 연동 자료 · 👁 고객사 화면 · 📨 요청·만족도 · 🪪 고객사 접속 · 📚 보관함 · ⚙ 사업장·설정
 * Designed & Developed by Rat Rae Choi
 * ===================================================================== */
const V = { siteQ: '', st: '', allSites: false, open: {}, C: null, Ck: '', links: null, chk: false, addRow: '' };
const RENDER = {};
const curYm = () => UI.ym || ymNow();
const curSite = () => SITE[UI.site] || null;
const curRep = () => UI.site ? getRep(UI.site, curYm()) : null;
const stPill = st => `<span class="pill" style="--c:${ST[st][1]}">${ST[st][0]}</span>`;
const gradeTag = v => { const g = slaGrade(v); return `<span class="gr" style="background:${g[2]}">${g[0]}</span>`; };
const rateBar = v => v == null ? '<span class="mini">측정 전</span>' : `<div style="display:flex;gap:6px;align-items:center"><div class="bar" style="flex:1"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div><b style="font-size:12px;min-width:44px;text-align:right">${nf(v, 0)}%</b></div>`;
function siteBadge(s) { return s.sample ? '<span class="brb b-u">예시</span>' : s.org === 'best' ? `<span class="brb b-${s.br}">${esc(s.br)}</span>` : s.user ? '<span class="brb b-u">추가</span>' : `<span class="brb b-${s.org}">${esc(orgName(s.org).replace('에스텍', '').replace('사업본부', ''))}</span>`; }
const jobTxt = s => (s.jobs || []).map(j => JOBS[j] ? JOBS[j].s : j).join('·');
function sitesFiltered(F) { const q = (F.q || '').trim(); return SITE_LIST.filter(s => siteOk(s, { ou: F.ou }) && (!q || s.name.includes(q) || (s.addr || '').includes(q))); }
const isAdminUser = () => { const p = window.STCP_AUTH && STCP_AUTH.profile; return !!(p && ['owner', 'admin'].includes(p.role)); };

/* ---------- 공통: 월 · 조직 · 사업장 고르기 ---------- */
const ymNav = () => `<label class="per">기준 월<div class="nav"><button class="btn sm" data-ym="-1" aria-label="이전 달">◀</button><b class="ymb">${ymLabel(curYm())}</b><button class="btn sm" data-ym="1" aria-label="다음 달">▶</button><button class="btn sm" data-ym="0">이번 달</button></div></label>`;
function bindYm(root, re) { root.querySelectorAll('[data-ym]').forEach(b => b.onclick = () => { const n = +b.dataset.ym; UI.ym = n ? ymAdd(curYm(), n) : ymNow(); V.C = null; saveUI(); re(); }); }
function siteBarHtml() {
  const F = UI.F || {}, s = curSite(), act = activeKeys(), ym = curYm();
  const list = sitesFiltered(Object.assign({}, F, { q: V.siteQ })).sort((a, b) => (act.has(b.key) - act.has(a.key)) || a.name.localeCompare(b.name, 'ko'));
  return `<div class="sitebar">${ymNav()}
    <label class="wide">회사 · 조직<select data-sb="ou" data-outree>${ouOptions(F.ou || '')}</select></label>
    <label>사업장 찾기<input data-sb="q" value="${esc(V.siteQ)}" placeholder="이름 · 주소 일부"></label>
    <label class="wide">사업장 (● 리포트 작성 중)<select data-sb="site"><option value="">사업장을 고르세요 (${list.length}곳)</option>${list.map(x => `<option value="${x.key}" ${x.key === UI.site ? 'selected' : ''}>${act.has(x.key) ? '● ' : ''}${esc(x.name)} · ${esc(siteOrgLabel(x))} · ${jobTxt(x)}</option>`).join('')}</select></label>
    ${s ? `<div class="now"><b>${esc(s.name)} ${siteBadge(s)}</b><small>${esc(siteOrgLabel(s))} · ${jobTxt(s)}${s.total ? ' · ' + s.total + '명' : ''} · ${ymLabel(ym)} ${ST[(getRep(s.key, ym) || { st: 'none' }).st][0]}${siteRO(s.key) ? ' · 👁 보기만' : ''}</small></div>` : ''}</div>`;
}
function bindSiteBar(root, re) {
  bindYm(root, re);
  root.querySelectorAll('[data-sb]').forEach(el => { const k = el.dataset.sb; el.addEventListener(k === 'q' ? 'input' : 'change', () => {
    if (k === 'q') { V.siteQ = el.value; clearTimeout(V.qt); V.qt = setTimeout(() => { re(); const i = $(`#${root.id} [data-sb="q"]`); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 350); return; }
    if (k === 'site') { UI.site = el.value; V.C = null; } else UI.F = Object.assign({}, UI.F, { ou: el.value }); saveUI(); re(); }); });
}
const needSite = m => `<div class="card"><div class="body empty">🏢 위에서 사업장을 먼저 고르세요.<br><span class="hint">${m}</span></div></div>`;
function goSite(key, tab) { UI.site = key; V.C = null; saveUI(); setTab(tab || 'rep'); $('.tabs').scrollIntoView({ behavior: 'smooth' }); }

/* ---------- 탭 ---------- */
function setTab(t) { if (!RENDER[t] || (!portalOn() && PORTAL_TABS.includes(t))) t = 'dash'; $$('.tabs button').forEach(b => { b.hidden = !portalOn() && PORTAL_TABS.includes(b.dataset.tab); }); UI.tab = t; saveUI(); $$('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t))); $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + t)); RENDER[t](); }
function renderAll() { buildSites(); demoSites(); RSV.clear(); renderHeroStats(); setTab(UI.tab || 'dash'); }
function scopeReps(ym) { return Object.values(CP.rep).filter(r => r.ym === ym && siteOk(SITE[r.site], UI.F || {})); }
function openReqs() { return Object.values(CP.inbox).filter(x => x.kind === 'req' && ['new', 'prog'].includes(x.st) && siteOk(SITE[x.site], UI.F || {})); }
function renderHeroStats() {
  const ym = curYm(), R = scopeReps(ym), T = [...activeKeys()].filter(k => siteOk(SITE[k], UI.F || {})), pub = R.filter(r => r.st === 'pub').length, wait = R.filter(r => r.st === 'rev').length, rq = openReqs(), av = R.map(r => slaOf(r.d, r.on).v).filter(v => v != null), a = av.length ? av.reduce((x, y) => x + y, 0) / av.length : null;
  if (!portalOn()) { const c = Object.values(CP.cus).filter(x => x.ym === ym && siteOk(SITE[x.site], UI.F || {})), wt = c.reduce((a, x) => a + x.items.filter(z => z.on !== false && z.need !== 'P' && !cusDone(z) && cusPlan(x, z) > 0).length, 0); $('#stPubL').textContent = '이 달 맞춤 리포트'; $('#stPub').textContent = nf(c.length) + '건'; $('#stPub2').textContent = `고객사 전달 ${nf(c.filter(x => x.sent).length)}건`; $('#stReqL').textContent = '실적 확인할 업무'; $('#stReq').textContent = nf(wt) + '개'; $('#stReq2').textContent = wt ? '확인해야 실적으로 나갑니다' : '밀린 확인 없음'; $('#stWait').textContent = nf(wait) + '건'; $('#stWait2').textContent = wait ? '승인이 필요합니다' : '밀린 승인 없음'; $('#stSla').textContent = a == null ? '-' : pct(+a.toFixed(1)); $('#stSla2').textContent = a == null ? '리포트를 만들면 계산' : `${slaGrade(a)[0]} ${slaGrade(a)[1]}`; return; }
  $('#stPubL').textContent = '고객사 공개'; $('#stReqL').textContent = '답변할 고객 요청';
  $('#stPub').textContent = `${nf(pub)} / ${nf(T.length)}`; $('#stPub2').textContent = `${+ym.slice(5)}월 공개 / 대상 사업장`;
  $('#stWait').textContent = nf(wait) + '건'; $('#stWait2').textContent = wait ? '승인이 필요합니다' : '밀린 승인 없음';
  $('#stReq').textContent = nf(rq.length) + '건'; $('#stReq2').textContent = `새 접수 ${nf(rq.filter(x => x.st === 'new').length)}건`;
  $('#stSla').textContent = a == null ? '-' : pct(+a.toFixed(1)); $('#stSla2').textContent = a == null ? '리포트를 만들면 계산' : `${slaGrade(a)[0]} ${slaGrade(a)[1]}`;
}

/* =====================================================================
 * 📊 포털 현황
 * ===================================================================== */
RENDER.dash = function () {
  renderHeroStats();
  const host = $('#p-dash'), F = UI.F || {}, ym = curYm(), act = activeKeys(), keys = (V.allSites ? sitesFiltered(F).map(s => s.key) : [...act].filter(k => siteOk(SITE[k], F)));
  const rows = keys.map(k => ({ k, s: SITE[k], r: getRep(k, ym) })).filter(x => x.s), n = st => rows.filter(x => (x.r ? x.r.st : 'none') === st).length;
  const list = rows.filter(x => !V.st || (x.r ? x.r.st : 'none') === V.st).sort((a, b) => Object.keys(ST).indexOf(b.r ? b.r.st : 'none') - Object.keys(ST).indexOf(a.r ? a.r.st : 'none') || a.s.name.localeCompare(b.s.name, 'ko')).slice(0, 200);
  const rq = openReqs().sort((a, b) => a.d < b.d ? -1 : 1), av = SLA_W.map(([k, nm]) => { const v = rows.map(x => x.r && slaOf(x.r.d, x.r.on).p[k]).filter(z => z != null); return [nm, v.length ? v.reduce((a, b) => a + b, 0) / v.length : null]; });
  const tr = Array.from({ length: 6 }, (_, i) => ymAdd(ym, i - 5)).map(m => { const v = scopeReps(m).map(r => slaOf(r.d, r.on).v).filter(z => z != null); return v.length ? [m, +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)] : null; }).filter(Boolean);
  host.innerHTML = `<div class="filters">${ymNav()}<label style="flex:3 1 280px">회사 · 조직<select data-f="ou" data-outree>${ouOptions(F.ou || '')}</select></label><label class="chk" style="flex:0 0 auto;flex-direction:row"><input type="checkbox" id="dAll" ${V.allSites ? 'checked' : ''}> 전체 사업장 보기</label>
    <button class="btn pri" id="dSync" ${rows.length ? '' : 'disabled'}>🔄 ${+ym.slice(5)}월 연동 자료 모으기</button></div>
  ${rows.length ? '' : `<div class="sbn">아직 대상 사업장이 없습니다. 「📝 월간 리포트」에서 사업장을 골라 첫 리포트를 만들면 여기에 모입니다. 화면을 먼저 보려면 <button class="btn sm" id="dDemo">🧪 예시 자료 넣기</button></div>`}
  <div class="chips" style="margin-bottom:12px"><button class="chip" data-st="" aria-pressed="${!V.st}">전체 ${nf(rows.length)}</button>${Object.entries(ST).filter(([k]) => portalOn() || k !== 'pub' || n('pub')).map(([k, v]) => `<button class="chip" data-st="${k}" aria-pressed="${V.st === k}">${v[0]} ${nf(n(k))}</button>`).join('')}</div>
  <div class="two"><div class="card" style="--c:#0B1F8A"><h2>🏢 사업장별 리포트 <span class="r">${ymLabel(ym)} · 줄을 누르면 작성 화면</span></h2><div class="body">
    ${list.length ? `<div class="tblw"><table class="t" style="min-width:720px"><thead><tr><th>사업장</th><th>상태</th><th>이행률</th><th>연동</th><th>사건</th><th>요청</th><th>${portalOn() ? '고객사 확인' : '고객사 전달'}</th></tr></thead><tbody>${list.map(({ k, s, r }) => { const A = r ? slaOf(r.d, r.on) : null, ack = r && CP.inbox && Object.values(CP.inbox).find(x => x.kind === 'ack' && x.site === k && (x.data || {}).ym === ym); return `<tr class="clk" data-site="${k}"><td style="min-width:180px"><b>${esc(s.name)}</b> ${siteBadge(s)}<br><span class="mini">${esc(siteOrgLabel(s))} · ${jobTxt(s)}</span></td><td class="c">${stPill(r ? r.st : 'none')}</td><td style="min-width:130px">${A && A.v != null ? `<div style="display:flex;gap:6px;align-items:center">${gradeTag(A.v)}<div style="flex:1">${rateBar(A.v)}</div></div>` : '<span class="mini">-</span>'}</td><td class="c">${r && r.src ? Object.entries(LINKS).filter(([c]) => c !== 'stlr').map(([c, L]) => `<span title="${L.n}" style="opacity:${(r.src[c] || {}).on ? 1 : .2}">${L.ic}</span>`).join('') : '-'}</td><td class="c">${r ? r.d.inc.length : '-'}</td><td class="c">${r ? r.d.vox.length : '-'}</td><td class="c">${!portalOn() ? (r && r.sent ? '✔ ' + fmtDs(r.sent.d).slice(5) : '-') : ack ? '✔ ' + fmtDs(ack.d).slice(5) : r && r.st === 'pub' ? '<span class="mini">아직</span>' : '-'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">해당하는 사업장이 없습니다</div>'}
    ${tr.length > 1 ? '<h3 class="ph3">월별 평균 서비스 이행률</h3><div class="chartbox" style="height:200px"><canvas id="dTrend"></canvas></div>' : ''}
  </div></div><div>
    ${!portalOn() ? `<div class="card" style="--c:#7A2E8E"><h2>🧩 최근 맞춤 리포트 <span class="r"><button class="btn sm" data-go2="cus">새로 만들기</button></span></h2><div class="body">${cusList('')}</div></div>` : ''}
    <div class="card" style="--c:#C0392B${portalOn() ? '' : ';display:none'}"><h2>📨 답변을 기다리는 요청 <span class="r"><button class="btn sm" data-go2="req">전체 보기</button></span></h2><div class="body">${rq.length ? `<div class="acts">${rq.slice(0, 6).map(x => { const w = dayDiff(x.d, today()); return `<div class="act ${w >= 3 ? 'over' : ''}"><span class="pill" style="--c:${RQ_ST[x.st][1]}">${RQ_ST[x.st][0]}</span><div class="t">${esc((x.data || {}).title)}<small>${esc((SITE[x.site] || {}).name || '')} · ${fmtDs(x.d)}${w ? ` · ${w}일 지남` : ' · 오늘'}</small></div><button class="btn sm" data-rq="${x.id}">답변</button></div>`; }).join('')}</div>` : '<div class="empty">✔ 밀린 요청이 없습니다</div>'}</div></div>
    <div class="card" style="--c:#1B7A34"><h2>📈 영역별 평균 이행률</h2><div class="body">${av.map(([a, v]) => `<div class="pbar"><span>${a}</span>${v == null ? '<em>측정 전</em>' : `<div class="bar"><i style="width:${v}%"></i></div><b>${pct(+v.toFixed(1))}</b>`}</div>`).join('')}</div></div></div></div>`;
  bindYm(host, RENDER.dash); host.querySelector('[data-f="ou"]').onchange = e => { UI.F = Object.assign({}, UI.F, { ou: e.target.value }); saveUI(); RENDER.dash(); };
  $('#dAll').onchange = e => { V.allSites = e.target.checked; RENDER.dash(); }; host.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { V.st = b.dataset.st; RENDER.dash(); });
  host.querySelectorAll('[data-site]').forEach(b => b.onclick = () => goSite(b.dataset.site)); host.querySelectorAll('[data-rq]').forEach(b => b.onclick = () => openReq(b.dataset.rq)); host.querySelectorAll('[data-go2]').forEach(b => b.onclick = () => setTab(b.dataset.go2)); host.querySelectorAll('[data-copen]').forEach(b => b.onclick = () => { const x = CP.cus[b.dataset.copen]; UI.site = x.site; CV.per = UI.cper = x.per; CV.ref = x.from; saveUI(); setTab('cus'); });
  if ($('#dTrend')) drawBar($('#dTrend'), { labels: tr.map(x => +x[0].slice(5) + '월'), bars: [{ name: '평균 이행률(%)', data: tr.map(x => x[1]), color: '#2F6FD0' }], max: 100, val: v => v.toFixed(1) });
  if ($('#dDemo')) $('#dDemo').onclick = () => { loadDemo(); renderAll(); toast('예시 자료를 넣었습니다 — 가상 사업장 2곳'); };
  $('#dSync').onclick = async () => {
    busy(true, '연동 자료를 모으는 중…'); let n = 0, m = 0;
    try { await loadMonth(ym, true); for (const k of [...act].filter(x => siteOk(SITE[x], F) && !siteRO(x))) { let r = getRep(k, ym); if (r && ['rev', 'ok', 'pub'].includes(r.st)) continue; r = r || newRep(k, ym); const x = await syncRep(r, true); if (x.n) { putRep(r, 'sync'); m++; } n++; } } finally { busy(false); }
    RENDER.dash(); toast(`${n}곳을 확인해 ${m}곳에 새 자료를 채웠습니다 (검토 요청 이후 리포트는 그대로)`, 4000);
  };
};

/* =====================================================================
 * 📝 월간 리포트 작성
 * ===================================================================== */
const SRC_TAG = { stpm: '성과', stsh: '안전', stcr: '불만', portal: '포털', man: '직접' }, SRC_C = { stpm: '#17552F', stsh: '#C2410C', stcr: '#C0392B', portal: '#7A2E8E', man: '#64748B' };
const srcTag = s => `<span class="tag" style="--c:${SRC_C[s] || '#64748B'}">${SRC_TAG[s] || '직접'}</span>`;
function numIn(sec, k, lb, u, step) { const r = curRep(), v = r.d[sec][k], m = (r.man || {})[`${sec}.${k}`]; return `<label class="ni ${m ? 'm' : ''}">${lb}<span><input type="number" step="${step || 1}" min="0" data-n="${sec}.${k}" value="${esc(v ?? '')}" placeholder="-"><i>${u}</i></span></label>`; }
const noteIn = (sec, ph) => `<textarea data-t="${sec}.note" rows="2" placeholder="${ph}">${esc(curRep().d[sec].note || '')}</textarea>`;
const secHead = (k, r, extra) => { const [, ic, n, from] = SEC[k], on = r.on[k] !== false; return `<h2>${ic} ${n}<span class="r">${extra || esc(from)} <button type="button" class="sw ${on ? 'on' : ''}" data-on="${k}" role="switch" aria-checked="${on}" aria-label="${n} 고객사 공개">${on ? '고객사 공개' : '비공개'}</button></span></h2>`; };
RENDER.rep = function () {
  const host = $('#p-rep'), s = curSite(), ym = curYm(), r = curRep();
  if (!s) { host.innerHTML = siteBarHtml() + needSite('리포트는 사업장마다 한 달에 한 건씩 만듭니다.'); bindSiteBar(host, RENDER.rep); return; }
  if (!r) {
    host.innerHTML = siteBarHtml() + `<div class="card"><div class="body empty" style="padding:34px"><b style="font-size:17px;color:var(--ink)">${ymLabel(ym)} ${esc(s.name)} 리포트가 아직 없습니다</b><p>성과 관리 · 안전보건 · 출입관리 · 불만처리 · 근태 · 인원명부에서 이 사업장의 ${+ym.slice(5)}월 기록을 모아 초안을 만듭니다.</p><button class="btn pri" id="rNew" ${siteRO(s.key) ? 'disabled' : ''} style="font-size:15px;padding:11px 22px">🔄 연동 자료로 리포트 만들기</button></div></div>`;
    bindSiteBar(host, RENDER.rep);
    $('#rNew').onclick = async () => { const n = newRep(s.key, ym); try { const x = await syncRep(n); if (putRep(n, 'new')) toast(x.n ? `${x.n}개 칸을 연동 자료로 채웠습니다` : '연동 자료가 없어 빈 리포트로 시작합니다 — 「🔗 연동 자료」에서 상태를 확인하세요', 4200); } catch (e) { toast('만들지 못했습니다: ' + (e.message || e), 4500); } renderHeroStats(); RENDER.rep(); }; return;
  }
  const d = r.d, A = slaOf(d, r.on), g = slaGrade(A.v), pc = precheck(r), bl = pc.filter(x => x.lv === 'block').length, ro = siteRO(s.key), step = ['draft', 'rev', 'ok', 'pub'].indexOf(r.st);
  const rows = d.work.rows, wj = [...new Set(rows.map(x => x.job))];
  const li = (sec, x) => { const isV = sec === 'vox'; return `<div class="li ${x.on === false ? 'off' : ''}" data-li="${sec}" data-id="${esc(x.id)}"><div class="lh"><label class="chk"><input type="checkbox" data-lon ${x.on !== false ? 'checked' : ''}> 공개</label>${srcTag(x.src)}<input type="date" data-lk="d" value="${esc(x.d)}">${isV ? '' : `<select data-lk="g">${Object.entries(G_N).map(([k, n]) => `<option value="${k}" ${x.g === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`}<select data-lk="st">${(isV ? Object.entries(V_ST) : [['prog', '진행'], ['done', '완료']]).map(([k, n]) => `<option value="${k}" ${x.st === k ? 'selected' : ''}>${n}</option>`).join('')}</select>${isV ? `<input type="date" data-lk="dd" value="${esc(x.dd || '')}" title="완료일" aria-label="완료일">` : ''}${x.legal ? '<span class="pill" style="--c:#7A1E12">⚖ 법률 사안 시기 겹침</span>' : ''}<button type="button" class="btn sm warn" data-ldel aria-label="삭제">✕</button></div><input data-lk="t" value="${esc(x.t)}" placeholder="고객사에 보일 내용"><input data-lk="a" value="${esc(x.a)}" placeholder="${isV ? '처리 결과' : '조치 내용'}">${x.ref ? `<details class="refd"><summary>불만처리 원문 보기(고객사에는 나가지 않음)</summary><p>${esc(x.ref)}</p></details>` : ''}</div>`; };
  host.innerHTML = siteBarHtml() + `
  <div class="flow">${[['draft', '작성', r.by], ['rev', '검토 요청', r.revBy], ['ok', '승인', r.okBy], portalOn() ? ['pub', '고객사 공개', r.pubAt ? `제${r.rv}판 · ${kstDT(r.pubAt).slice(5)}` : ''] : ['pub', '고객사 전달', r.sent ? `${fmtDs(r.sent.d)} ${r.sent.how}` : '']].map(([k, n, w], i) => `<div class="${i < step ? 'done' : i === step ? 'now' : ''}"><i>${i < step ? '✔' : i + 1}</i><b>${n}</b><small>${esc(w || '')}</small></div>`).join('')}</div>
  ${ro ? '<div class="sbn">👁 이 사업장은 보기 권한만 있어 저장되지 않습니다.</div>' : ''}
  <div class="repg"><div>
    <div class="card" style="--c:#0B1F8A"><h2>✍ 총평 <span class="r"><button class="btn sm" id="rMsg">초안 다시 쓰기</button></span></h2><div class="body"><textarea data-t="msg" rows="4" placeholder="고객사 담당자가 가장 먼저 읽는 문장입니다">${esc(d.msg)}</textarea></div></div>
    <div class="card" style="--c:#0B1F8A">${secHead('staff', r)}<div class="body"><div class="nig">${numIn('staff', 'hc', '운영 인원', '명')}${numIn('staff', 'rate', '출근율', '%', .1)}${numIn('staff', 'off', '결원 발생', '건')}${numIn('staff', 'sub', '대체 투입', '건')}${numIn('staff', 'hire', '신규 배치', '명')}${numIn('staff', 'leave', '교체 · 퇴직', '명')}</div>${noteIn('staff', '예: 신규 배치자 2명 직무교육 완료')}</div></div>
    <div class="card" style="--c:#1B7A34">${secHead('work', r, `성과 관리 · 기록 ${nf(d.work.days || 0)}일`)}<div class="body">
      ${rows.length ? `<div class="tblw" style="max-height:430px"><table class="t wt" style="min-width:560px"><thead><tr><th>공개</th><th>업무</th><th>계획</th><th>실적</th><th>수행률</th><th></th></tr></thead><tbody>${wj.map(j => `<tr class="cat" style="--c:${(JOBS[j] || {}).color || '#0B1F8A'}"><td colspan="6">${esc((JOBS[j] || {}).n || '기타')}</td></tr>` + rows.map((x, i) => x.job !== j ? '' : `<tr class="${x.on === false ? 'offr' : ''}"><td class="c"><input type="checkbox" data-won="${i}" ${x.on !== false ? 'checked' : ''} aria-label="${esc(x.n)} 공개"></td><td><b>${esc(x.n)}</b></td><td><input type="number" min="0" data-wk="plan" data-i="${i}" value="${esc(x.plan)}" aria-label="계획"> ${esc(x.u)}</td><td><input type="number" min="0" step="any" data-wk="act" data-i="${i}" value="${esc(x.act)}" aria-label="실적"> ${esc(x.u)}</td><td class="n">${+x.plan ? pct(+rateOf({ plan: +x.plan, act: +x.act }).toFixed(1)) : '-'}</td><td class="c"><button class="btn sm warn" data-wdel="${i}" aria-label="삭제">✕</button></td></tr>`).join('')).join('')}</tbody></table></div>` : '<div class="empty">성과 관리 시스템에 저장된 이 달 일일 실적이 없습니다. 아래에서 직접 넣을 수 있습니다.</div>'}
      <div class="row" style="margin:8px 0"><select id="wAdd" style="flex:1"><option value="">＋ 업무 항목 추가</option>${s.jobs.concat(Object.keys(TASKS).filter(j => !s.jobs.includes(j))).map(j => TASKS[j] ? `<optgroup label="${esc((JOBS[j] || {}).n || j)}">${TASKS[j].filter(t => t.k !== 'amt' && !rows.some(x => x.id === t.id)).map(t => `<option value="${t.id}">${esc(t.n)} (${t.u})</option>`).join('')}</optgroup>` : '').join('')}</select></div>
      ${d.work.ev.length ? `<h3 class="ph3">주요 작업 · 개선</h3>${d.work.ev.map((x, i) => `<div class="evr"><input type="checkbox" data-eon="${i}" ${x.on !== false ? 'checked' : ''} aria-label="공개"><small>${fmtDs(x.d).slice(5)} ${EV_N[x.k] || ''}</small><input data-et="${i}" value="${esc(x.t)}"></div>`).join('')}` : ''}
      <h3 class="ph3">대표 사진 <small class="mini">고른 사진만 공개 · 6장까지 · 얼굴과 차량번호가 보이지 않게</small></h3><div class="phg">${d.work.ph.map((x, i) => `<figure class="${x.on ? 'on' : ''}">${x.a ? `<img src="${esc(x.a)}" alt="">` : ''}${x.b ? `<img src="${esc(x.b)}" alt="">` : ''}<label class="chk"><input type="checkbox" data-pon="${i}" ${x.on ? 'checked' : ''}> 공개</label><input data-ptx="${i}" value="${esc(x.t)}" placeholder="사진 설명"><button class="btn sm warn" data-pdel="${i}">삭제</button></figure>`).join('')}<label class="phadd">＋ 사진<input type="file" accept="image/*" hidden id="phIn"></label></div>
      ${noteIn('work', '예: 12월 셋째 주 로비 바닥 왁스 작업')}</div></div>
    <div class="card" style="--c:#0E7C86">${secHead('gate', r)}<div class="body"><div class="nig">${numIn('gate', 'n', '전체 처리', '건')}${numIn('gate', 'ppl', '방문자', '명')}${numIn('gate', 'cars', '방문 차량', '대')}${numIn('gate', 'cos', '방문 업체', '곳')}${numIn('gate', 'day', '하루 평균', '건', .1)}</div>${(d.gate.top || []).length ? `<p class="hint">방문 목적: ${d.gate.top.map(([n, c]) => `${esc(n)} ${nf(c)}`).join(' · ')} — 방문자 이름 · 전화 · 차량번호는 가져오지 않습니다.</p>` : ''}${noteIn('gate', '예: 연말 납품 차량 증가로 물류 출입구 인원 보강')}</div></div>
    <div class="card" style="--c:#C2410C">${secHead('safe', r)}<div class="body"><div class="nig">${numIn('safe', 'tbm', 'TBM 실시율', '%', .1)}${numIn('safe', 'chk', '점검 이행률', '%', .1)}${numIn('safe', 'act', '조치 완료율', '%', .1)}${numIn('safe', 'edu', '교육 이수율', '%', .1)}${numIn('safe', 'tbmN', 'TBM', '회')}${numIn('safe', 'chkN', '안전점검', '회')}${numIn('safe', 'eduN', '교육', '회')}${numIn('safe', 'raN', '위험성평가', '건')}${numIn('safe', 'nm', '아차사고', '건')}${numIn('safe', 'co', '합동점검 · 협의', '회')}${numIn('safe', 'open', '남은 조치', '건')}</div>${noteIn('safe', '예: 동절기 빙판 구간 제설 도구 비치')}</div></div>
    <div class="card" style="--c:#C0392B">${secHead('inc', r)}<div class="body">${d.inc.map(x => li('inc', x)).join('') || '<div class="empty">연동된 사건 · 사고가 없습니다</div>'}<button class="btn sm" data-ladd="inc">＋ 직접 추가</button></div></div>
    <div class="card" style="--c:#7A2E8E">${secHead('vox', r)}<div class="body">${d.vox.map(x => li('vox', x)).join('') || '<div class="empty">연동된 요청 · 민원이 없습니다</div>'}<button class="btn sm" data-ladd="vox">＋ 직접 추가</button></div></div>
    <div class="card" style="--c:#2F6FD0">${secHead('plan', r)}<div class="body"><textarea data-t="plan" rows="5" placeholder="한 줄에 하나씩 적습니다">${esc((d.plan || []).join('\n'))}</textarea></div></div>
  </div><aside class="side">
    <div class="card" style="--c:#1B7A34"><h2>🚦 진행</h2><div class="body">
      ${r.st === 'draft' ? `<button class="btn pri w" data-act="rev" ${ro || bl ? 'disabled' : ''}>검토 요청</button><button class="btn w" data-act="ok" ${ro || bl ? 'disabled' : ''}>바로 승인</button>` : ''}
      ${r.st === 'rev' ? `<label class="chk"><input type="checkbox" id="rSure"> 점검 항목과 공개 문구를 확인했습니다</label><button class="btn pri w" data-act="ok" ${ro || bl ? 'disabled' : ''}>✔ 승인</button><button class="btn w" data-act="draft">작성자에게 되돌리기</button>` : ''}
      ${r.st === 'ok' && !portalOn() ? `<p class="hint" style="margin-top:0">승인했습니다. 아래에서 파일로 저장해 전달하세요.</p>${r.sent ? `<p class="hint">✔ ${fmtDs(r.sent.d)} ${esc(r.sent.how)} 전달</p>` : '<div class="row"><select id="rHow" style="flex:1" aria-label="전달 방법"><option>이메일</option><option>출력물</option><option>메신저</option><option>대면 보고</option></select><button class="btn" id="rSent">📤 전달 기록</button></div>'}<button class="btn w" data-act="draft">승인 취소하고 고치기</button>` : r.st === 'ok' ? `<button class="btn pri w" data-act="pub" ${ro ? 'disabled' : ''}>🌐 고객사 포털에 공개</button><button class="btn w" data-act="draft">승인 취소하고 고치기</button>` : ''}
      ${r.st === 'pub' ? `<p class="hint" style="margin-top:0">제${r.rv}판을 ${esc(r.pubBy || '')} ${kstDT(r.pubAt)}에 공개했습니다.</p><button class="btn w warn" data-act="unpub">공개 취소</button>` : r.pub ? '<p class="hint">고객사에는 이전에 공개한 판이 그대로 보입니다.</p>' : ''}
      <hr><button class="btn w" id="rPv" ${portalOn() ? '' : 'hidden'}>👁 고객사 화면으로 보기</button><h3 class="ph3">⬇ 월간 서비스 리포트 저장</h3><div class="row dl"><button class="btn bw" data-dl="docx">Word</button><button class="btn bp" data-dl="pptx">PPT</button><button class="btn bf" data-dl="pdf">PDF</button></div><button class="btn w" data-dl="all">📦 세 형식 한 번에 (ZIP)</button><h3 class="ph3">🔒 내부 검토본 저장 <small class="mini">고객사 전달 금지</small></h3><div class="row dl"><button class="btn bw" data-in="docx">Word</button><button class="btn bp" data-in="pptx">PPT</button><button class="btn bf" data-in="pdf">PDF</button></div>${r.st !== 'pub' && !r.pub ? `<button class="btn w warn" id="rDel">리포트 삭제</button>` : ''}
      <label class="field" style="margin-top:10px"><span class="mini">내부 메모(고객사에 나가지 않음)</span><textarea id="rMemo" rows="3">${esc(r.memo || '')}</textarea></label>
      <details class="refd"><summary>변경 이력 ${r.log.length}건</summary>${r.log.slice().reverse().slice(0, 15).map(x => `<div class="mini">${kstDT(x.at)} ${esc(x.by)} · ${({ new: '만듦', edit: '고침', sync: '연동', rev: '검토 요청', ok: '승인', pub: '공개', unpub: '공개 취소', sent: '고객사 전달', draft: '되돌림' })[x.act] || x.act}</div>`).join('')}</details>
    </div></div>
    <div class="card" style="--c:${g[2]}"><div class="body" style="text-align:center"><small class="mini">서비스 이행률</small><div class="bigv" style="color:${g[2]}">${A.v == null ? '-' : pct(+A.v.toFixed(1))}</div><b>${g[0]} ${g[1]}</b><div style="margin-top:8px;text-align:left">${SLA_W.map(([k, n, w]) => `<div class="pbar"><span>${n} <small class="mini">${w}</small></span>${A.p[k] == null ? '<em>자료 없음</em>' : `<div class="bar"><i style="width:${Math.min(100, A.p[k])}%"></i></div><b>${nf(A.p[k], 0)}%</b>`}</div>`).join('')}</div></div></div>
    <div class="card" style="--c:#7A2E8E"><h2>🔗 연동 <span class="r">${r.srcAt ? kstDT(r.srcAt).slice(5) : ''}</span></h2><div class="body">${Object.entries(LINKS).map(([c, L]) => { const x = (r.src || {})[c] || {}; return `<div class="lk"><span>${L.ic} ${L.n}</span><b style="color:${x.on ? '#1B7A34' : x.err ? '#C0392B' : 'var(--mute)'}">${c === 'stlr' ? (d.lawN ? `사안 ${d.lawN}건 · 비공개` : '없음') : x.on ? (x.n > 1 ? nf(x.n) + '건' : '연결') : x.err || '자료 없음'}</b></div>`; }).join('')}<div class="row" style="margin-top:8px"><button class="btn" id="rSync" ${ro ? 'disabled' : ''}>🔄 다시 불러오기</button><button class="btn" id="rLink">원본 보기</button></div><p class="hint">손으로 고친 칸은 다시 불러와도 바뀌지 않습니다.</p></div></div>
    <div class="card" style="--c:${bl ? '#C0392B' : pc.length ? '#E8750A' : '#1B7A34'}"><h2>🔎 공개 전 점검 <span class="r">${pc.length ? `${pc.length}건` : '이상 없음'}</span></h2><div class="body pc">${pc.length ? pc.slice(0, 12).map(x => `<div class="${x.lv}"><b>${esc(x.w)}</b>${esc(x.t)}</div>`).join('') : '<div class="empty">✔ 공개해도 되는 문구입니다</div>'}</div></div>
    </aside></div>`;
  bindSiteBar(host, RENDER.rep); bindRep(host, r);
};
function bindRep(host, r) {
  const q = s => host.querySelector(s), qa = s => host.querySelectorAll(s), d = r.d;
  const keepScroll = f => { const y = scrollY; f(); scrollTo(0, y); };
  const save = (redraw, act) => { touchRep(r); autoText(r); if (!putRep(r, act)) return keepScroll(RENDER.rep); renderHeroStats(); if (redraw) setTimeout(() => keepScroll(RENDER.rep), 0); };
  qa('[data-n]').forEach(i => i.onchange = () => { const [a, b] = i.dataset.n.split('.'); d[a][b] = i.value === '' ? '' : +i.value; r.man[i.dataset.n] = 1; save(true); });
  qa('[data-t]').forEach(i => i.onchange = () => { const k = i.dataset.t; if (k === 'msg') { d.msg = i.value; r.man.msg = 1; } else if (k === 'plan') { r.man.plan = 1; d.plan = i.value.split('\n').map(x => x.trim()).filter(Boolean); } else d[k.split('.')[0]].note = i.value; save(true); });
  qa('[data-on]').forEach(b => b.onclick = () => { r.on[b.dataset.on] = r.on[b.dataset.on] === false; save(true); });
  qa('[data-won]').forEach(b => b.onchange = () => { d.work.rows[+b.dataset.won].on = b.checked; save(true); });
  qa('[data-wk]').forEach(b => b.onchange = () => { const x = d.work.rows[+b.dataset.i]; x[b.dataset.wk] = b.value === '' ? '' : +b.value; (x.man = x.man || {})[b.dataset.wk] = 1; save(true); });
  qa('[data-wdel]').forEach(b => b.onclick = () => { const x = d.work.rows[+b.dataset.wdel]; if (x.src === 'man') d.work.rows.splice(+b.dataset.wdel, 1); else { x.on = false; toast('연동 항목은 지우지 않고 「비공개」로 바꿉니다'); } save(true); });
  q('#wAdd').onchange = e => { const t = TASK[e.target.value]; if (!t) return; d.work.rows.push({ id: t.id, job: t.job, n: t.n, u: t.u, plan: '', act: 0, on: true, src: 'man', man: { plan: 1, act: 1 } }); save(true); };
  qa('[data-eon]').forEach(b => b.onchange = () => { d.work.ev[+b.dataset.eon].on = b.checked; save(true); }); qa('[data-et]').forEach(b => b.onchange = () => { const x = d.work.ev[+b.dataset.et]; x.t = b.value; (x.man = x.man || {}).t = 1; save(true); });
  qa('[data-pon]').forEach(b => b.onchange = () => { if (b.checked && d.work.ph.filter(x => x.on).length >= 6) { b.checked = false; return toast('대표 사진은 6장까지 공개합니다'); } d.work.ph[+b.dataset.pon].on = b.checked; save(true); }); qa('[data-ptx]').forEach(b => b.onchange = () => { d.work.ph[+b.dataset.ptx].t = b.value; save(true); });
  qa('[data-pdel]').forEach(b => b.onclick = () => { d.work.ph.splice(+b.dataset.pdel, 1); save(true); });
  q('#phIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { d.work.ph.push({ id: 'ph_' + uid(), d: today(), t: '', a: await shrinkPhoto(f, 720), b: '', on: true }); save(true); } catch (x) { toast('사진을 읽을 수 없습니다. JPG나 PNG를 고르세요'); } };
  qa('[data-li]').forEach(el => { const L = d[el.dataset.li], x = L.find(z => z.id === el.dataset.id);
    el.querySelector('[data-lon]').onchange = e => { x.on = e.target.checked; save(true); };
    el.querySelectorAll('[data-lk]').forEach(i => i.onchange = () => { x[i.dataset.lk] = i.value; (x.man = x.man || {})[i.dataset.lk] = 1; if (i.dataset.lk === 't') x.raw = false; if (i.dataset.lk === 'st' && i.value === 'done' && el.dataset.li === 'vox' && !x.dd) { x.dd = today(); x.man.dd = 1; } save(true); });
    el.querySelector('[data-ldel]').onclick = () => { if (x.src === 'man') L.splice(L.indexOf(x), 1); else { x.on = false; toast('연동 항목은 지우지 않고 「비공개」로 바꿉니다'); } save(true); }; });
  qa('[data-ladd]').forEach(b => b.onclick = () => { const td = today(), dd = inYm(td, r.ym) ? td : ymRange(r.ym).to; d[b.dataset.ladd].push(b.dataset.ladd === 'inc' ? { id: 'm_' + uid(), src: 'man', d: dd, g: 'C', t: '', a: '', st: 'prog', on: true } : { id: 'm_' + uid(), src: 'man', d: dd, t: '', a: '', st: 'new', dd: '', on: true }); save(true); });
  q('#rMsg').onclick = () => { delete r.man.msg; save(true); };
  q('#rSync').onclick = async () => { const x = await syncRep(r); if (x.n) save(true, 'sync'); else RENDER.rep(); toast(x.n ? `${x.n}개 칸이 바뀌었습니다` : '새로 들어온 자료가 없습니다'); };
  q('#rLink').onclick = () => setTab('link'); q('#rPv').onclick = () => setTab('pv'); qa('[data-in]').forEach(b => b.onclick = () => outInner(r, b.dataset.in));
  if (q('#rSent')) q('#rSent').onclick = () => { r.sent = { d: today(), how: q('#rHow').value, by: whoAmI() }; putRep(r, 'sent'); RENDER.rep(); toast('전달 기록을 남겼습니다'); };
  q('#rMemo').onchange = e => { r.memo = e.target.value; putRep(r, 'edit'); toast('메모를 저장했습니다'); };
  qa('[data-dl]').forEach(b => b.onclick = () => { if (precheck(r).some(x => x.lv === 'block')) return toast('「공개 전 점검」의 빨간 항목을 먼저 고쳐 주세요'); outPub(pubOf(r), b.dataset.dl); });
  if (q('#rDel')) q('#rDel').onclick = () => { if (roBlock(r.site) || !confirmBox('이 리포트를 삭제할까요? 연동 원본은 그대로 남습니다.')) return; delete CP.rep[r.id]; saveCP(); queueShare(r.id, true); toast('삭제했습니다'); renderHeroStats(); RENDER.rep(); };
  qa('[data-act]').forEach(b => b.onclick = async () => {
    const a = b.dataset.act; if (a === 'ok' && q('#rSure') && !q('#rSure').checked) return toast('확인 칸에 체크해 주세요');
    if (a === 'ok' && r.st === 'draft' && precheck(r).length && !confirmBox(`공개 전 점검에 ${precheck(r).length}건이 남아 있습니다. 모두 확인했고 승인할까요?`)) return;
    if (a === 'rev') { r.revBy = whoAmI(); setSt(r, 'rev'); toast('검토를 요청했습니다'); } else if (a === 'pub') { if (!confirmBox(`${(SITE[r.site] || {}).name} ${ymLabel(r.ym)} 리포트를 고객사 포털에 공개할까요?`)) return; b.disabled = true; await publishRep(r); }
    else if (a === 'unpub') { if (!confirmBox('공개를 취소할까요? 고객사 화면에서 바로 사라집니다.')) return; await unpublishRep(r); } else { setSt(r, a); toast(a === 'ok' ? '승인했습니다' : '작성 중으로 되돌렸습니다'); }
    renderHeroStats(); keepScroll(RENDER.rep);
  });
}

/* =====================================================================
 * 🔗 연동 자료
 * ===================================================================== */
RENDER.link = async function (force) {
  const host = $('#p-link'), s = curSite(), ym = curYm(), ck = (s ? s.key : '') + ym;
  if (!s) { host.innerHTML = siteBarHtml() + needSite('고른 사업장의 한 달 기록을 프로그램별로 보여 줍니다.') + linkGuide(); bindSiteBar(host, RENDER.link); return; }
  if (force || V.Ck !== ck || !V.C) { host.innerHTML = siteBarHtml() + '<div class="card"><div class="body empty">연동 자료를 읽는 중…</div></div>'; bindSiteBar(host, RENDER.link); V.R = await loadMonth(ym, force === true); V.C = collect(s.key, ym, V.R); V.Ck = ck; if (UI.tab !== 'link' || curSite() !== s || curYm() !== ym) return; }
  const C = V.C, from = c => { const x = C.src[c]; return x.err && !x.on ? `<span class="pill" style="--c:#C0392B">${esc(x.err)}</span>` : x.on ? `<span class="pill" style="--c:#1B7A34">${x.srv && !s.sample ? '서버' : s.sample ? '예시' : '이 기기'}</span>` : '<span class="pill" style="--c:#9AA3B2">자료 없음</span>'; };
  const card = (c, body) => `<div class="card" style="--c:${LINKS[c].c}"><h2>${LINKS[c].ic} ${LINKS[c].n} <span class="r">${from(c)} <a class="btn sm" href="${LINKS[c].url}" target="_blank" rel="noopener">열기 ↗</a></span></h2><div class="body"><p class="hint" style="margin-top:0">${LINKS[c].get}</p>${body}</div></div>`;
  const no = t => `<div class="empty">${t}</div>`, kv = a => `<div class="pnum">${a.map(([n, v]) => `<div><small>${n}</small><b>${v == null || v === '' ? '-' : v}</b></div>`).join('')}</div>`;
  host.innerHTML = siteBarHtml() + `<div class="row" style="margin-bottom:12px"><button class="btn pri" id="lRe">🔄 다시 읽기</button><span class="hint">원본 프로그램의 자료는 읽기만 하고 고치지 않습니다. ${sbClient() ? '' : '로그인하면 다른 사람이 기록한 자료까지 함께 읽습니다.'}</span></div>
  <div class="lkg">
  ${card('stcr', C.vox.filter(x => x.src === 'stcr').length ? pTbl(['접수일', '분류'], C.vox.filter(x => x.src === 'stcr').map(x => [fmtDs(x.d), x.t]), ['c', '']) + '<p class="hint">원문과 대응방안은 리포트 작성 화면에서 담당자에게만 보입니다.</p>' : no('이 달에 접수된 불만이 없습니다'))}
  ${card('stlr', C.law.length ? pTbl(['발생일', '사안'], C.law.map(x => [fmtDs(x.d), `${x.n}건 검토`]), ['c', '']) + '<p class="hint">검토 내용은 가져오지 않습니다. 고객사 화면에도 나가지 않습니다.</p>' : no('이 달에 등록된 법률 사안이 없습니다'))}
  ${card('stpm', C.work.rows.length ? kv([['기록한 날', C.work.days + '일'], ['업무 항목', C.work.rows.length + '개'], ['주요 작업', C.work.ev.length + '건'], ['사진', C.work.ph.length + '건']]) + pTbl(['업무', '계획', '실적'], C.work.rows.slice(0, 8).map(x => [x.n, x.plan ? nf(x.plan) + x.u : '-', nf(x.act, 1) + x.u]), ['', 'n', 'n']) + '<p class="hint">사람이 저장한 일일 실적만 씁니다. 성과 관리의 「자동 성과 입력」 추정치는 고객 보고에 넣지 않습니다.</p>' : no('저장된 일일 실적이 없습니다'))}
  ${card('stsh', C.src.stsh.on ? kv([['TBM', nf(C.safe.tbmN) + '회'], ['TBM 실시율', C.safe.tbm === '' ? '-' : pct(C.safe.tbm)], ['점검', nf(C.safe.chkN) + '회'], ['점검 이행률', C.safe.chk === '' ? '-' : pct(C.safe.chk)], ['교육', nf(C.safe.eduN) + '회'], ['아차사고', nf(C.safe.nm) + '건'], ['재해 · 사고', C.inc.filter(x => x.src === 'stsh').length + '건'], ['합동점검', nf(C.safe.co) + '회']]) + (C.safe.tbm === '' ? '<p class="hint">이행률은 안전보건 관리 시스템에서 이 달 현황을 한 번 열면 계산되어 넘어옵니다.</p>' : '') : no('이 달 안전보건 기록이 없습니다'))}
  ${card('stac', C.src.stac.on ? kv([['전체', nf(C.gate.n) + '건'], ['방문자', nf(C.gate.ppl) + '명'], ['차량', nf(C.gate.cars) + '대'], ['업체', nf(C.gate.cos) + '곳']]) + pTbl(['방문 목적', '건수'], C.gate.top.map(([n, c]) => [n, nf(c)]), ['', 'n']) : no('이 달 출입 기록이 없습니다'))}
  ${card('ams', C.src.ams.on ? kv([['출근율', pct(C.staff.rate)], ['결원', nf(C.staff.off) + '건'], ['대체 투입', nf(C.staff.sub) + '건']]) + `<p class="hint">${esc(C.src.ams.note || '출근율 = (계획 근무일 − 결근 · 병가 · 산재) ÷ 계획 근무일. 연차 · 휴가는 결원에만 셉니다.')}</p>` : no('근태관리 자료는 근태관리 프로그램을 연 적이 있는 이 기기에서만 읽습니다'))}
  ${card('roster', C.src.roster.on ? kv([['재직 인원', nf(C.staff.hc) + '명'], ['신규 배치', nf(C.staff.hire) + '명'], ['퇴직', nf(C.staff.leave) + '명']]) : no(C.src.roster.err || '통합관리 콘솔에 올린 사원명부에서 이 사업장 인원을 찾지 못했습니다'))}
  </div>${linkGuide()}`;
  bindSiteBar(host, RENDER.link); $('#lRe').onclick = () => RENDER.link(true);
};
const linkGuide = () => `<div class="card" style="--c:#64748B"><h2>🧩 그 밖의 프로그램</h2><div class="body"><div class="tblw"><table class="t" style="min-width:0"><tbody>${LINKS_ETC.map(([i, n, t]) => `<tr><td style="white-space:nowrap"><b>${i} ${n}</b></td><td>${t}</td></tr>`).join('')}</tbody></table></div></div></div>`;

/* =====================================================================
 * 👁 고객사 화면 미리보기
 * ===================================================================== */
RENDER.pv = function () {
  const host = $('#p-pv'), s = curSite(), r = curRep();
  if (!s || !r) { host.innerHTML = siteBarHtml() + (s ? `<div class="card"><div class="body empty">이 달 리포트가 아직 없습니다. <button class="btn sm" id="pvGo">리포트 만들기</button></div></div>` : needSite('고객사 담당자에게 보이는 화면을 그대로 확인합니다.')); bindSiteBar(host, RENDER.pv); if ($('#pvGo')) $('#pvGo').onclick = () => setTab('rep'); return; }
  const others = Object.values(CP.rep).filter(x => x.site === s.key && x.ym !== r.ym && x.pub), c = (CP.cfg[s.key] || {}).client || {};
  host.innerHTML = siteBarHtml() + `<div class="sbn">👁 지금 작성 중인 내용이 공개되면 고객사 담당자에게 이렇게 보입니다. ${r.st === 'pub' ? '이 달은 공개 상태입니다.' : '아직 고객사에는 보이지 않습니다.'} <span class="seg"><button type="button" data-vw="" aria-pressed="${!V.phone}">PC</button><button type="button" data-vw="1" aria-pressed="${!!V.phone}">휴대폰</button></span></div><div class="pvframe ${V.phone ? 'phone' : ''}" id="pvHost"></div>`;
  bindSiteBar(host, RENDER.pv); host.querySelectorAll('[data-vw]').forEach(b => b.onclick = () => { V.phone = !!b.dataset.vw; RENDER.pv(); });
  PV.site = s.key; PV.ym = r.ym;
  renderPortal($('#pvHost'), { company: c.co || s.name, label: c.name || '', sites: [{ k: s.key, n: s.name }], reports: [{ site: s.key, ym: r.ym, rv: r.rv || 1, pub_at: r.pubAt || new Date().toISOString(), pub: pubOf(r) }].concat(others.map(x => ({ site: x.site, ym: x.ym, rv: x.rv, pub_at: x.pubAt, pub: x.pub }))), inbox: inboxOf(s.key).map(x => ({ id: x.id, kind: x.kind, site: x.site, d: x.d, data: x.data, st: x.st, reply: x.reply, done_d: x.dd })), preview: true, post: async () => { toast('미리보기에서는 보내지 않습니다'); return false; } });
};

/* =====================================================================
 * 📨 요청 · 만족도
 * ===================================================================== */
RENDER.req = function () {
  const host = $('#p-req'), F = UI.F || {}, ok = x => siteOk(SITE[x.site], F), rq = inboxOf('', 'req').filter(ok), sat = inboxOf('', 'sat').filter(ok), f = V.rqst || '', L = rq.filter(x => !f || x.st === f), dn = rq.filter(x => x.st === 'done' && x.dd), dd = dn.length ? dn.reduce((a, x) => a + Math.max(0, dayDiff(x.d, x.dd)), 0) / dn.length : null, sv = sat.map(satAvg).filter(x => x != null);
  host.innerHTML = `<div class="filters"><label style="flex:3 1 280px">회사 · 조직<select data-f="ou" data-outree>${ouOptions(F.ou || '')}</select></label><button class="btn" id="qPull">☁ 새 접수 확인</button></div>
  <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="kpi" style="--c:#C0392B"><small>새 접수</small><b>${nf(rq.filter(x => x.st === 'new').length)}</b><span>답변 전</span></div><div class="kpi" style="--c:#E8750A"><small>처리 중</small><b>${nf(rq.filter(x => x.st === 'prog').length)}</b><span>건</span></div><div class="kpi" style="--c:#1B7A34"><small>평균 처리 기간</small><b>${dd == null ? '-' : nf(dd, 1) + '일'}</b><span>완료 ${nf(dn.length)}건</span></div><div class="kpi" style="--c:#B8860B"><small>고객 만족도</small><b>${sv.length ? nf(sv.reduce((a, b) => a + b, 0) / sv.length, 2) : '-'}</b><span>5점 만점 · 응답 ${nf(sv.length)}건</span></div></div>
  <div class="two"><div class="card" style="--c:#7A2E8E"><h2>📨 고객사 요청 · 민원 <span class="r"><span class="chips">${[['', '전체']].concat(Object.entries(RQ_ST).map(([k, v]) => [k, v[0]])).map(([k, n]) => `<button class="chip" data-qs="${k}" aria-pressed="${f === k}">${n}</button>`).join('')}</span></span></h2><div class="body">${L.length ? `<div class="acts">${L.slice(0, 100).map(x => `<div class="act ${x.st === 'done' ? 'done' : ''}"><span class="pill" style="--c:${RQ_ST[x.st][1]}">${RQ_ST[x.st][0]}</span><div class="t">${esc((x.data || {}).title)}<small>${esc((SITE[x.site] || {}).name || '')} · ${RQ_CAT[(x.data || {}).cat] || '요청'} · ${fmtDs(x.d)}${x.who ? ' · ' + esc(x.who) : ''}${x.stcr ? ' · 불만처리로 넘김' : ''}</small>${x.reply ? `<small class="prep">↳ ${esc(x.reply)}</small>` : ''}</div><button class="btn sm" data-rq="${x.id}">${x.st === 'done' ? '보기' : '답변'}</button></div>`).join('')}</div>` : '<div class="empty">접수된 요청이 없습니다. 고객사 담당자가 포털에서 등록하면 여기에 모입니다.</div>'}</div></div>
  <div class="card" style="--c:#B8860B"><h2>😊 만족도 응답</h2><div class="body">${sat.length ? sat.slice(0, 40).map(x => `<div class="act"><b style="font-size:17px;color:#B8860B">${nf(satAvg(x), 1)}</b><div class="t">${esc((SITE[x.site] || {}).name || '')} · ${ymLabel((x.data || {}).ym || '')}<small>${SAT_Q.map((q, i) => `${q.split(/[ (]/)[0]} ${((x.data || {}).sc || [])[i] || '-'}`).join(' · ')}</small>${(x.data || {}).memo ? `<small class="prep">“${esc(x.data.memo)}”</small>` : ''}</div><i></i></div>`).join('') : '<div class="empty">응답이 없습니다</div>'}</div></div></div>`;
  host.querySelector('[data-f="ou"]').onchange = e => { UI.F = Object.assign({}, UI.F, { ou: e.target.value }); saveUI(); RENDER.req(); }; host.querySelectorAll('[data-qs]').forEach(b => b.onclick = () => { V.rqst = b.dataset.qs; RENDER.req(); }); host.querySelectorAll('[data-rq]').forEach(b => b.onclick = () => openReq(b.dataset.rq));
  $('#qPull').onclick = async () => { busy(true, '서버에서 받는 중…'); await pullShare(); busy(false); RENDER.req(); renderHeroStats(); };
};
function openReq(id) {
  const x = CP.inbox[id]; if (!x) return; const d = x.data || {}, s = SITE[x.site] || {};
  openModal(`<h2>📨 ${esc(d.title)}</h2><div class="sub">${esc(s.name || '')} · ${RQ_CAT[d.cat] || ''} · ${fmtD(x.d)}${x.who ? ' · ' + esc(x.who) : ''}</div>${d.body ? `<div class="pmsg">${esc(d.body)}</div>` : ''}
    <div class="grid2"><div class="field"><label for="qS">상태</label><select id="qS">${Object.entries(RQ_ST).map(([k, v]) => `<option value="${k}" ${x.st === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div><div class="field"><label for="qD">완료일</label><input type="date" id="qD" value="${esc(x.dd || '')}"></div></div>
    <div class="field"><label for="qR">답변(고객사 화면에 바로 보입니다)</label><textarea id="qR" rows="4" maxlength="2000">${esc(x.reply || '')}</textarea></div>
    <p class="hint">대응방안이 필요한 불만이면 고객 불만처리 프로그램의 기록으로 넘깁니다. 그 프로그램에서 열면 내용이 채워져 있습니다.</p>
    <div class="mrow"><button class="btn" id="qC" ${x.stcr ? 'disabled' : ''}>📣 ${x.stcr ? '불만처리로 넘김' : '불만처리로 넘기기'}</button><button class="btn" id="mClose">닫기</button><button class="btn pri" id="qOk">저장</button></div>`, md => {
    const q = s2 => md.querySelector(s2); q('#mClose').onclick = closeModal; q('#qS').onchange = e => { if (e.target.value === 'done' && !q('#qD').value) q('#qD').value = today(); };
    const save = async stcr => { if (roBlock(x.site)) return false; const n = Object.assign({}, x, { st: q('#qS').value, reply: q('#qR').value.trim(), dd: q('#qS').value === 'done' ? q('#qD').value || today() : '', stcr: stcr || x.stcr });
      if (!s.sample) { try { await rpc('cp_inbox_set', { p_id: id, p_st: n.st, p_reply: n.reply, p_done: n.dd || null, p_to_stcr: !!n.stcr }); } catch (e) { toast('저장하지 못했습니다: ' + (e.message || e), 4500); return false; } } CP.inbox[id] = n; saveCP(); return true; };
    q('#qOk').onclick = async () => { if (await save()) { closeModal(); toast('저장했습니다'); setTab(UI.tab); renderHeroStats(); } };
    q('#qC').onclick = async () => { q('#qC').disabled = true; try { await sendToStcr(x); if (q('#qS').value === 'new') q('#qS').value = 'prog'; if (await save(true)) { closeModal(); toast(s.sample ? '예시 자료라 실제로 보내지는 않았습니다' : '고객 불만처리의 기록에 넣었습니다', 4000); setTab(UI.tab); } } catch (e) { toast('넘기지 못했습니다: ' + (e.message || e), 4500); q('#qC').disabled = false; } };
  });
}

/* =====================================================================
 * 🪪 고객사 접속
 * ===================================================================== */
RENDER.acc = async function (force) {
  const host = $('#p-acc'), F = UI.F || {}, on = !!sbClient() && SHARE.ok !== false;
  if (on && (force || !V.links)) { host.innerHTML = '<div class="card"><div class="body empty">접속 권한을 읽는 중…</div></div>'; try { V.links = await rpc('cp_link_list'); } catch (e) { V.links = []; if (noFn(e)) SHARE.ok = false; } if (UI.tab !== 'acc') return; }
  const L = on ? V.links || [] : [], pick = V.accSites || (UI.site && !(curSite() || {}).sample ? [UI.site] : []), cand = sitesFiltered(F).filter(s => !s.sample && !siteRO(s.key)), td = today(), c = pick[0] ? (CP.cfg[pick[0]] || {}).client || {} : {};
  host.innerHTML = `${on ? '' : `<div class="sbn">고객사 접속 주소는 ${sbClient() ? '서버 준비(server/supabase_stcp.sql 실행) 후' : '로그인 후'} 만들 수 있습니다. 그 전에는 「📝 월간 리포트」에서 PDF · Word · PPT로 전달하세요.</div>`}
  <div class="two"><div class="card" style="--c:#0E4C7A"><h2>🪪 만든 접속 권한 <span class="r">${L.length}건 <button class="btn sm" id="aRe" ${on ? '' : 'disabled'}>새로 고침</button></span></h2><div class="body">${L.length ? L.map(x => { const ex = x.expires_at && x.expires_at < td, st = !x.active ? ['중지', '#64748B'] : x.locked ? ['잠김', '#C0392B'] : ex ? ['기한 지남', '#C0392B'] : ['사용 중', '#1B7A34']; return `<div class="li"><div class="lh"><span class="pill" style="--c:${st[1]}">${st[0]}</span><b>${esc(x.company)}</b> ${esc(x.label)}<span class="mini" style="margin-left:auto">${x.expires_at ? fmtDs(x.expires_at) + '까지' : '기한 없음'}</span></div><p class="mini">${x.sites.map(s => esc(s.n)).join(' · ')}</p><p class="mini">접속 ${nf(x.uses)}회${x.last_at ? ' · 마지막 ' + kstDT(x.last_at) : ''} · 만든 사람 ${esc(x.by)} ${kstDT(x.created_at).slice(0, 10)}</p><div class="row"><button class="btn sm ${x.active ? 'warn' : ''}" data-ltg="${x.id}">${x.active ? '접속 중지' : '다시 사용'}</button><button class="btn sm" data-lex="${x.id}">기한 바꾸기</button><details class="refd"><summary>접속 기록</summary>${x.log.map(g => `<div class="mini">${kstDT(g.at)} · ${({ open: '접속', fail: '확인번호 틀림', locked: '잠김 상태 접속', expired: '중지 · 기한 지난 접속', post: '요청 · 응답' })[g.ev] || g.ev} · ${esc(g.ip || '-')}</div>`).join('') || '<div class="mini">없음</div>'}</details></div></div>`; }).join('') : '<div class="empty">아직 만든 접속 권한이 없습니다</div>'}</div></div>
  <div><div class="card" style="--c:#1B7A34"><h2>➕ 고객사 담당자에게 접속 권한 주기</h2><div class="body">
    <div class="field"><label>볼 수 있는 사업장 (한 고객사의 사업장 여러 곳을 묶을 수 있음)</label><select id="aAdd"><option value="">＋ 사업장 추가 (${cand.length}곳)</option>${cand.filter(s => !pick.includes(s.key)).map(s => `<option value="${s.key}">${esc(s.name)} · ${esc(siteOrgLabel(s))}</option>`).join('')}</select><div class="chips" style="margin-top:6px">${pick.map(k => `<button class="chip g" aria-pressed="true" data-ax="${k}">${esc((SITE[k] || {}).name || k)} ✕</button>`).join('')}</div></div>
    <div class="grid2"><div class="field"><label for="aCo">고객사 이름</label><input id="aCo" value="${esc(c.co || (pick[0] ? (SITE[pick[0]] || {}).name : ''))}"></div><div class="field"><label for="aNm">담당자 이름 · 직책</label><input id="aNm" value="${esc([c.name, c.pos].filter(Boolean).join(' '))}" placeholder="예: 홍길동 과장"></div></div>
    <div class="field"><label for="aEx">사용 기한</label><input type="date" id="aEx" value="${ymRange(ymAdd(ymNow(), 12)).to}"></div>
    <button class="btn pri w" id="aGo" ${on && pick.length ? '' : 'disabled'}>접속 주소와 확인번호 만들기</button>
    <ul class="hint" style="padding-left:18px"><li>주소와 확인번호는 만든 직후 한 번만 보입니다. 서로 다른 방법(예: 주소는 메일, 번호는 문자)으로 보내세요.</li><li>공개한 리포트만 보이고, 다른 사업장과 회사 프로그램에는 들어올 수 없습니다.</li><li>담당자가 바뀌면 「접속 중지」 후 새로 만드세요.</li></ul></div></div></div></div>`;
  if ($('#aRe')) $('#aRe').onclick = () => RENDER.acc(true); $('#aAdd').onchange = e => { if (e.target.value) { V.accSites = pick.concat(e.target.value); RENDER.acc(); } }; host.querySelectorAll('[data-ax]').forEach(b => b.onclick = () => { V.accSites = pick.filter(k => k !== b.dataset.ax); RENDER.acc(); });
  const set = async (x, a, ex) => { try { await rpc('cp_link_set', { p_id: x.id, p_active: a, p_expires: ex || null }); toast('바꿨습니다'); RENDER.acc(true); } catch (e) { toast('바꾸지 못했습니다: ' + (e.message || e), 4500); } };
  host.querySelectorAll('[data-ltg]').forEach(b => b.onclick = () => { const x = L.find(z => z.id === b.dataset.ltg); if (x.active && !confirmBox(`${x.company} ${x.label}의 접속을 바로 막을까요?`)) return; set(x, !x.active, x.expires_at); });
  host.querySelectorAll('[data-lex]').forEach(b => b.onclick = () => { const x = L.find(z => z.id === b.dataset.lex); openModal(`<h2>사용 기한</h2><div class="sub">${esc(x.company)} ${esc(x.label)}</div><input type="date" id="exD" value="${esc(x.expires_at || '')}"><p class="hint">비우면 기한 없이 사용합니다.</p><div class="mrow"><button class="btn" id="mClose">취소</button><button class="btn pri" id="exOk">저장</button></div>`, md => { md.querySelector('#mClose').onclick = closeModal; md.querySelector('#exOk').onclick = () => { const v = md.querySelector('#exD').value; closeModal(); set(x, x.active, v); }; }); });
  $('#aGo').onclick = async () => {
    const co = $('#aCo').value.trim(), nm = $('#aNm').value.trim(), ex = $('#aEx').value; if (!co || !nm) return toast('고객사 이름과 담당자를 적어 주세요'); $('#aGo').disabled = true;
    try { const x = await rpc('cp_link_create', { p_company: co, p_label: nm, p_sites: pick.map(k => ({ k, n: SITE[k].name, ou: siteOu(SITE[k]) })), p_expires: ex || null }); pick.forEach(k => { const c0 = CP.cfg[k] || {}; if (!c0.target) { CP.cfg[k] = Object.assign({}, c0, { target: true, at: new Date().toISOString() }); queueShare('cfg_' + k); } }); saveCP(); V.accSites = null; showLink(x, co, nm, ex); RENDER.acc(true); }
    catch (e) { toast('만들지 못했습니다: ' + (e.message || e), 5000); $('#aGo').disabled = false; }
  };
};
function showLink(x, co, nm, ex) {
  const url = `${APP.clientUrl}#c=${x.token}`, msg = `[에스텍] ${co} ${nm}님, 월간 서비스 리포트를 보실 수 있는 주소입니다.\n${url}\n확인번호 6자리는 따로 보내드립니다.${ex ? ` 사용 기한은 ${fmtDs(ex)}까지입니다.` : ''}`;
  openModal(`<h2>✔ 접속 권한을 만들었습니다</h2><div class="sub">이 창을 닫으면 주소와 확인번호를 다시 볼 수 없습니다.</div><div class="qrbig" id="lkQr"></div>${urlBox('lkUrl', url)}
    <div class="field"><label>확인번호 6자리</label><div class="urlbox"><input id="lkPin" readonly value="${esc(x.pin)}" style="font-size:22px;font-weight:800;letter-spacing:.3em;text-align:center"><button class="btn" data-copy="lkPin">번호 복사</button></div></div>
    <div class="field"><label for="lkMsg">보낼 문구(확인번호 제외)</label><textarea id="lkMsg" rows="5">${esc(msg)}</textarea></div><div class="mrow"><button class="btn" data-copy="lkMsg">문구 복사</button><button class="btn pri" id="mClose">모두 옮겨 적었습니다</button></div>`, md => { makeQR(md.querySelector('#lkQr'), url, 200); bindCopies(md); md.querySelector('#mClose').onclick = closeModal; });
}

/* =====================================================================
 * 📚 보관함 · 12개월 묶음
 * ===================================================================== */
RENDER.arc = function () {
  const host = $('#p-arc'), s = curSite(); if (!s) { host.innerHTML = siteBarHtml() + needSite('재계약 때 쓸 12개월 실적을 한 번에 묶습니다.'); bindSiteBar(host, RENDER.arc); return; }
  const to = curYm(), all = Array.from({ length: 12 }, (_, i) => ymAdd(to, i - 11)), R = all.map(m => getRep(s.key, m)), have = R.filter(Boolean), okR = have.filter(r => ['ok', 'pub'].includes(r.st));
  host.innerHTML = siteBarHtml() + `<div class="card" style="--c:#0B1F8A"><h2>📚 ${ymLabel(all[0])} ~ ${ymLabel(to)} <span class="r">승인 · 공개 ${okR.length}건 / 12개월</span></h2><div class="body"><div class="mon">${all.map((m, i) => { const r = R[i], v = r ? slaOf(r.d, r.on).v : null; return `<button type="button" data-m="${m}"><small>${m.slice(0, 4)}</small><b>${+m.slice(5)}월</b>${stPill(r ? r.st : 'none')}<span>${v == null ? '-' : pct(+v.toFixed(1))}</span></button>`; }).join('')}</div>
    ${okR.length > 1 ? '<div class="chartbox" style="height:230px;margin-top:12px"><canvas id="arcC"></canvas></div>' : ''}</div></div>
  <div class="rgrid"><div class="rcard" style="--c:#0B1F8A"><h3>📦 서비스 실적 묶음</h3><p>승인 · 공개한 리포트 ${okR.length}건의 월별 이행률 · 인력 · 안전 · 요청 처리 실적을 한 문서로 만듭니다. 재계약 협의 자료로 씁니다.</p><div class="row"><button class="btn bw" data-bd="docx">Word</button><button class="btn bp" data-bd="pptx">PPT</button><button class="btn bf" data-bd="pdf">PDF</button><button class="btn" data-bd="all" style="background:#0B1F8A">3종 ZIP</button></div></div>
    <div class="rcard" style="--c:#1D6F42"><h3>📊 월별 실적표</h3><p>12개월 지표를 엑셀 한 장으로 받습니다. 업무 항목별 실적 시트가 함께 들어갑니다.</p><div class="row"><button class="btn bx" id="arX">엑셀</button></div></div>
    <div class="rcard" style="--c:#7A2E8E"><h3>📑 제안서 제작시스템으로</h3><p>실적 요약과 인원 구성을 제안서 보관함에 넣습니다. 금액은 넣지 않습니다.</p><div class="row"><button class="btn" id="arP" style="background:#7A2E8E">보내기</button></div></div></div>`;
  bindSiteBar(host, RENDER.arc); host.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { UI.ym = b.dataset.m; saveUI(); setTab('rep'); });
  if ($('#arcC')) drawBar($('#arcC'), { labels: okR.map(r => +r.ym.slice(5) + '월'), bars: [{ name: '서비스 이행률(%)', data: okR.map(r => +(slaOf(r.d, r.on).v || 0).toFixed(1)), color: '#2F6FD0' }], max: 100, val: v => v.toFixed(1) });
  const need = f => () => okR.length ? f() : toast('승인하거나 공개한 리포트가 있어야 합니다');
  host.querySelectorAll('[data-bd]').forEach(b => b.onclick = need(() => outBundle(s, okR, b.dataset.bd))); $('#arX').onclick = need(() => outYearXlsx(s, okR));
  $('#arP').onclick = need(async () => { try { await sendToProposal(s.key, okR); toast(s.sample ? '예시 자료라 이 기기의 제안서 보관함에만 넣었습니다' : '제안서 보관함에 넣었습니다 — 제안서 제작시스템의 견적 연동 목록에서 고르세요', 4200); } catch (e) { toast('보내지 못했습니다: ' + (e.message || e), 4500); } });
};

/* =====================================================================
 * ⚙ 사업장 · 설정
 * ===================================================================== */
RENDER.set = function () {
  const host = $('#p-set'), s = curSite(), c = (s && CP.cfg[s.key]) || {}, cl = c.client || {}, ct = c.contact || {}, on = s ? siteOn(s.key) : defOn(), D = defOn();
  const TG = SECS.map(([k, ic, n]) => [k, `${ic} ${n}`]).concat([['csat', '😊 만족도 점수'], ['law', '⚖ 법령 기준 확인 건수(건수만)'], ['mask', '🙈 근무자 이름 가리기 (홍○○)']]), tg = (o, a) => `<div class="cards2" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${TG.map(([k, n]) => `<label class="chk"><input type="checkbox" data-${a}="${k}" ${o[k] !== false ? 'checked' : ''}> ${n}</label>`).join('')}</div>`;
  host.innerHTML = siteBarHtml() + `<div class="two"><div>${s ? `<div class="card" style="--c:#0B1F8A"><h2>🏢 ${esc(s.name)}</h2><div class="body">
      <div class="field"><label>소속 회사 · 조직</label><select id="sOu" data-outree>${ouOptions(siteOu(s), '조직을 고르세요')}</select></div>
      <div class="field"><label>업종</label><div class="chips">${Object.entries(JOBS).map(([k, j]) => `<button type="button" class="chip g" data-sj="${k}" aria-pressed="${s.jobs.includes(k)}">${j.ic} ${j.n}</button>`).join('')}</div></div>
      <h3 class="ph3">고객사 담당자</h3><div class="grid2"><div class="field"><label for="cCo">고객사 이름</label><input id="cCo" value="${esc(cl.co || s.name)}"></div><div class="field"><label for="cNm">담당자</label><input id="cNm" value="${esc(cl.name || '')}"></div></div><div class="field"><label for="cPo">직책 · 부서</label><input id="cPo" value="${esc(cl.pos || '')}"></div>
      <h3 class="ph3">고객사에 보일 에스텍 담당자</h3><div class="row"><button class="btn sm" id="ctMe">내 정보로 채우기</button></div><div class="grid2" style="margin-top:6px"><div class="field"><label for="tNm">이름</label><input id="tNm" value="${esc(ct.name || '')}"></div><div class="field"><label for="tTi">직책</label><input id="tTi" value="${esc(ct.title || '')}"></div><div class="field"><label for="tOr">소속</label><input id="tOr" value="${esc(ct.org || siteOrgLabel(s))}"></div><div class="field"><label for="tTe">연락처</label><input id="tTe" value="${esc(ct.tel || '')}" inputmode="tel"></div></div>
      <h3 class="ph3">이 사업장 새 리포트의 공개 항목</h3>${tg(on, 'so')}<label class="chk"><input type="checkbox" id="cTg" ${c.target ? 'checked' : ''}> 매월 리포트를 만드는 사업장으로 표시</label>
      <div class="mrow"><button class="btn pri" id="sSave">💾 저장</button></div></div></div>` : needSite('사업장마다 고객사 담당자와 공개 항목을 정합니다.')}
    <div class="card" style="--c:#1B7A34"><h2>➕ 목록에 없는 사업장</h2><div class="body"><div class="grid2"><div class="field"><label for="aName">사업장 이름</label><input id="aName"></div><div class="field"><label for="aJob">업종</label><select id="aJob">${Object.entries(JOBS).map(([k, j]) => `<option value="${k}">${j.n}</option>`).join('')}</select></div></div><div class="field"><label>소속 회사 · 조직</label><select id="aOu" data-outree>${ouOptions(UI.F.ou || '', '조직을 고르세요')}</select></div><button class="btn" id="aNew">추가</button></div></div></div>
  <div><div class="card" style="--c:#C0392B"><h2>🔐 고객사 접속 <span class="r">${portalOn() ? '켜짐' : '꺼짐'}</span></h2><div class="body"><p class="hint" style="margin-top:0">꺼 두면 고객사는 이 프로그램에 접속할 수 없고, 에스텍이 저장한 파일로만 리포트를 받습니다. 켜면 「고객사 화면 · 요청·만족도 · 고객사 접속」 메뉴가 나타납니다.</p><label class="chk"><input type="checkbox" id="ptOn" ${portalOn() ? 'checked' : ''}> 고객사 접속 기능 사용</label></div></div>
  <div class="card" style="--c:#7A2E8E"><h2>📢 공개 항목 기본값</h2><div class="body"><p class="hint" style="margin-top:0">새 리포트를 만들 때 쓰는 기본값입니다. 급여 · 단가 · 견적 · 손익 · 불만 대응방안 · 법률 검토 내용은 켜고 끌 수 없이 항상 비공개입니다.</p>${tg(D, 'do')}</div></div>
    <div class="card" style="--c:#0E4C7A"><h2>☁ 공유 서버</h2><div class="body"><p class="hint" style="margin-top:0">${esc(shareText())}</p><div class="row"><button class="btn" id="shPush">이 기기 리포트 올리기</button><button class="btn" id="shPull">서버에서 받기</button></div></div></div>
    <div class="card" style="--c:#E8750A"><h2>💾 백업 · 예시 자료</h2><div class="body"><p class="hint" style="margin-top:0">이 기기 저장량 ${nf(storeBytes() / 1024)} KB · 리포트 ${nf(Object.keys(CP.rep).length + Object.keys(CP.cus).length)}건</p><div class="row"><button class="btn" id="bkOut">⬇ 백업 받기</button><label class="btn">⬆ 백업 복원<input type="file" id="bkIn" accept=".json,application/json" hidden></label></div><div class="row" style="margin-top:8px"><button class="btn" id="dmIn">🧪 예시 자료 넣기</button><button class="btn warn" id="dmOut">예시 자료 지우기</button></div><p class="hint">예시는 가상 사업장 2곳에만 들어가고 서버에는 올라가지 않습니다.</p></div></div></div></div>`;
  bindSiteBar(host, RENDER.set);
  if (s) { const jobs = new Set(s.jobs); host.querySelectorAll('[data-sj]').forEach(b => b.onclick = () => { const k = b.dataset.sj; jobs.has(k) ? jobs.delete(k) : jobs.add(k); b.setAttribute('aria-pressed', String(jobs.has(k))); });
    $('#ctMe').onclick = () => { const m = UI.manager || {}; $('#tNm').value = m.name || ''; $('#tTi').value = m.title || ''; $('#tOr').value = m.org || ''; $('#tTe').value = m.phone || ''; };
    $('#sSave').onclick = () => { if (!jobs.size) return toast('업종을 하나 이상 고르세요'); if (roBlock(s.key)) return; const v = i => $(i).value.trim(), o = {}; host.querySelectorAll('[data-so]').forEach(i => o[i.dataset.so] = i.checked);
      CP.cfg[s.key] = Object.assign({}, c, { ou: $('#sOu').value || c.ou || '', jobs: [...jobs], on: o, target: $('#cTg').checked, client: { co: v('#cCo'), name: v('#cNm'), pos: v('#cPo') }, contact: { name: v('#tNm'), title: v('#tTi'), org: v('#tOr'), tel: v('#tTe') }, at: new Date().toISOString() }); saveCP(); queueShare('cfg_' + s.key); buildSites(); demoSites(); toast('저장했습니다'); RENDER.set(); }; }
  $('#ptOn').onchange = e => { if (e.target.checked && !confirmBox('고객사가 전용 주소로 접속하는 기능을 켭니다. 공개한 리포트를 고객사가 직접 보게 됩니다. 계속할까요?')) { e.target.checked = false; return; } CP.portal = e.target.checked; saveCP(); renderAll(); toast(CP.portal ? '고객사 접속 메뉴를 켰습니다' : '고객사 접속 메뉴를 껐습니다'); };
  host.querySelectorAll('[data-do]').forEach(i => i.onchange = () => { CP.def[i.dataset.do] = i.checked; saveCP(); toast('기본값을 바꿨습니다'); });
  $('#aNew').onclick = () => { const n = $('#aName').value.trim(), ou = $('#aOu').value; if (!n) return toast('사업장 이름을 넣으세요'); if (!ou) return toast('소속 회사 · 조직을 고르세요'); if (SITE_LIST.some(x => nmEq(x.name, n))) return toast('같은 이름의 사업장이 이미 있습니다'); const co = ouCompany(ou), z = ouChain(ou).find(o => o.kind === '지사'), key = 'u_' + nameKey(n); CP.usites.push({ key, name: n, ou, org: co && co.id === 'O01' ? 'best' : (Object.keys(OU_MAP).find(k => OU_MAP[k] === (co && co.id)) || 'u'), br: co && co.id === 'O01' && z ? z.name.replace(/지사$/, '') : '', orgN: ouLabel(ou), ind: indOf(n), jobs: [$('#aJob').value] }); saveCP(); buildSites(); demoSites(); UI.site = key; saveUI(); toast('추가했습니다'); RENDER.set(); };
  $('#shPush').onclick = async () => { if (!sbClient()) return toast('로그인한 뒤 올릴 수 있습니다'); busy(true, '올리는 중…'); await pushAllShare(); busy(false); toast(SHARE.ok ? '올렸습니다' : '공유 서버가 아직 준비되지 않았습니다'); RENDER.set(); };
  $('#shPull').onclick = async () => { busy(true, '받는 중…'); const n = await pullShare(); busy(false); if (SHARE.ok) toast(`${n}건을 받았습니다`); renderAll(); };
  $('#bkOut').onclick = () => download(new Blob([JSON.stringify(CP)], { type: 'application/json' }), `${fileStamp()}_에스텍_고객사포털_백업.json`);
  $('#bkIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (!o || typeof o.rep !== 'object') throw 0; if (!confirmBox('백업 파일로 바꿉니다. 이 기기의 리포트는 덮어씁니다. 계속할까요?')) return; CP = Object.assign(CP, o); saveCP(); renderAll(); toast('복원했습니다'); } catch (x) { toast('백업 파일이 아닙니다'); } };
  $('#dmIn').onclick = () => { loadDemo(); renderAll(); toast('예시 자료를 넣었습니다'); }; $('#dmOut').onclick = () => { clearDemo(); renderAll(); toast('예시 자료를 지웠습니다'); };
};

/* ---------- 시작 ---------- */
function drawCharts() { if (UI.tab === 'dash') RENDER.dash(); else if (UI.tab === 'arc') RENDER.arc(); else if (UI.tab === 'pv') RENDER.pv(); }
function openGuide() { return openManual('user'); }
async function init() {
  $('#appIcon').src = ASSET.icon; $('#gateLogo').src = ASSET.icon; $('#heroImg').src = ASSET.hero; $('#mainIc').src = ASSET.icon; $('#lkTiles').innerHTML = Object.entries(LINKS).map(([c, L]) => `<a href="${L.url}" target="_blank" rel="noopener" style="--c:${L.c}"><i>${L.ic}</i><span><b>${L.n}</b><small>${L.get.split(' → ')[0].replace(/\(.*\)/, '')}</small></span></a>`).join(''); $('#ver').textContent = APP.version;
  $('#mgrCard').onclick = openMgr; $('#qrCard').onclick = openQR; $('#refCard').onclick = openRef; $('#btnGuide').onclick = e => { e.preventDefault(); openGuide(); };
  $$('[data-theme-set]').forEach(b => b.onclick = () => applyTheme(b.dataset.themeSet)); $$('.tabs button').forEach(b => b.onclick = () => setTab(b.dataset.tab));
  $$('[data-go]').forEach(b => b.onclick = () => { setTab(b.dataset.go); $('.tabs').scrollIntoView({ behavior: 'smooth' }); });
  if (!UI.F || typeof UI.F !== 'object') UI.F = {}; UI.ym = '';
  buildSites(); demoSites(); applyTheme(UI.theme); renderHeader(); showGate(); initPlayer(); renderAll(); renderShareState();
  let got = false; const first = async () => { if (got || !sbClient()) return; got = true; RAW.clear(); V.C = null; await pullShare(true); renderAll(); };
  window.addEventListener('app-access', () => { renderAll(); first(); });
  const ouGo = () => ouRefresh().then(ch => { if (ch) { renderAll(); toast(`에스텍 그룹 회사 · 조직 ${OU.length}개를 최신으로 반영했습니다`); } }); setTimeout(ouGo, 1500); setTimeout(ouGo, 8000);
  window.addEventListener('resize', () => { clearTimeout(V.rt); V.rt = setTimeout(drawCharts, 250); });
  setInterval(() => { renderShareState(); first(); }, 5000);
  document.addEventListener('visibilitychange', async () => { if (document.hidden || !got || Date.now() - (V.pl || 0) < 60000) return; V.pl = Date.now(); const n = await pullShare(true); renderHeroStats(); if (n && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName) && ['dash', 'req'].includes(UI.tab)) RENDER[UI.tab](); });
  await buildSignature(kstNow()); $('#sigImg').src = VS.sig;
}
window.addEventListener('DOMContentLoaded', init);
