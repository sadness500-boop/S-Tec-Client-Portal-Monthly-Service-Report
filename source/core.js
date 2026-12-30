/* =====================================================================
 * S-Tec Client Portal & Monthly Service Report — 공용 도구(메인 프로그램 · 고객사 화면이 함께 씀)
 * Designed & Developed by Rat Rae Choi
 * ===================================================================== */
const APP = {
  name: 'S-Tec Client Portal & Monthly Service Report',
  ko: '고객사 포털·월간 서비스 리포트',
  code: 'stcp',
  version: 'v1.1.1',
  build: '2026-12-30',
  shareUrl: 'https://sadness500-boop.github.io/S-Tec-Client-Portal-Monthly-Service-Report/',
  clientUrl: 'https://sadness500-boop.github.io/S-Tec-Client-Portal-Monthly-Service-Report/client.html',
  apkUrl: 'https://github.com/sadness500-boop/S-Tec-Client-Portal-Monthly-Service-Report/releases/download/app-latest/stcp-latest.apk',
  pcUrl: 'https://github.com/sadness500-boop/S-Tec-Client-Portal-Monthly-Service-Report/releases/download/pc-latest/S-Tec-Client-Portal-PC-Setup.exe',
  repo: 'https://github.com/sadness500-boop/S-Tec-Client-Portal-Monthly-Service-Report',
  mainUrl: 'https://sadness500-boop.github.io/S-Tec-Operations-and-Sales-Integrated-Management-System/',
  maker: 'Rat Rae Choi',
  org: '에스텍 그룹',
  branch: '에스텍베스트 동부지사'
};

/* ---------- 유틸 ---------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
const WKK = ['일', '월', '화', '수', '목', '금', '토'];
function kstNow() { const d = new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 540) * 60000); }
function isoD(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function parseD(s) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function addMonths(s, n) { const d = parseD(s); if (!d) return ''; const x = new Date(d.getFullYear(), d.getMonth() + n, d.getDate()); return isoD(x); }
function fmtD(d) { if (typeof d === 'string') d = parseD(d); return d ? `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}(${WKK[d.getDay()]})` : '-'; }
function fmtDs(d) { if (typeof d === 'string') d = parseD(d); return d ? `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}` : '-'; }
const today = () => isoD(kstNow());
const nowHM = () => { const d = kstNow(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dayDiff = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
const nf = (n, dg = 0) => (n == null || isNaN(n)) ? '-' : Number(n).toLocaleString('ko-KR', { maximumFractionDigits: dg, minimumFractionDigits: 0 });
const pct = n => (n == null || isNaN(n)) ? '-' : nf(n, 1) + '%';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function toast(msg, ms = 2600) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), ms); }
function busy(on, msg) { const b = $('#busy'); if (!b) return; b.classList.toggle('on', !!on); if (msg) $('#busyMsg').textContent = msg; }
function safeName(s) { return String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 50); }
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
function b64ToU8(b64) { const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
const dataUrlB64 = u => String(u).split(',')[1];
const maskName = n => { n = String(n || ''); return n.length <= 1 ? n : n[0] + '○'.repeat(Math.min(2, n.length - 1)); };
async function download(blob, name) {
  if (window.__CAPTURE) { window.__CAPTURE(blob, name); return; }   // 시험용(자동 출력 확인)
  const P = window.Capacitor && window.Capacitor.Plugins;
  if (P && P.Filesystem) {
    try {
      const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
      const w = await P.Filesystem.writeFile({ path: name, data: b64, directory: 'CACHE' });
      if (P.Share) await P.Share.share({ title: name, files: [w.uri], dialogTitle: '파일 저장·보내기' }); else toast('파일을 만들었습니다: ' + name);
      return;
    } catch (e) { if (e && /cancel/i.test(String(e.message || e))) return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
/* 사진: 긴 변 560px · JPEG 0.62로 줄여 저장(기기·서버 용량 절약) — 얼굴·차량번호가 찍히지 않게 촬영 */
function shrinkPhoto(file, max = 560) {
  return new Promise((res, rej) => {
    const rd = new FileReader();
    rd.onload = () => { const im = new Image(); im.onload = () => { const r = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .62)); }; im.onerror = rej; im.src = rd.result; };
    rd.onerror = rej; rd.readAsDataURL(file);
  });
}
async function sha256(obj) {
  try { const b = new TextEncoder().encode(typeof obj === 'string' ? obj : JSON.stringify(obj)); const h = await crypto.subtle.digest('SHA-256', b); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { return ''; }
}

const isTouch = () => matchMedia("(max-width:760px)").matches;
/* ---------- 모달 ---------- */
function closeModal() { $$('.modal-bg').forEach(n => n.remove()); }
function openModal(html, bind, wide) {
  closeModal(); const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal${wide ? ' wide' : ''}${wide === 2 ? ' xwide' : ''}" role="dialog" aria-modal="true">${html}<div class="m-sign">Designed &amp; Developed by Rat Rae Choi</div></div>`;
  bg.addEventListener('click', e => { if (e.target === bg) closeModal(); }); bg.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  document.body.appendChild(bg); const md = bg.querySelector('.modal'); bind && bind(md); return md;
}
function copyText(t, ok) {
  const done = () => toast(ok || '복사했습니다');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
  function fallback() { const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('복사하지 못했습니다'); } x.remove(); }
}
function confirmBox(msg) { return window.confirm(msg); }

async function buildSignature(date) {
  try {
    const ff = new FontFace('DancingSig', `url(data:font/woff2;base64,${ASSET.dancing})`); await ff.load(); document.fonts.add(ff);
    const base = await loadImg(ASSET.sigBase);
    const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const txt = `${M[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`, S = 4, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    ctx.font = `${72 * S}px DancingSig`; const tw = ctx.measureText(txt).width / S, W = Math.ceil(1389 + tw + 24), H = 210;
    cv.width = W * S; cv.height = H * S; ctx.drawImage(base, 0, 0, base.width * S, base.height * S);
    ctx.font = `${72 * S}px DancingSig`; ctx.fillStyle = '#8A1C34'; ctx.fillText(txt, 1389 * S, 138 * S);
    const out = document.createElement('canvas'); out.width = W; out.height = H; const o = out.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(cv, 0, 0, W, H);
    VS.sig = out.toDataURL('image/png'); VS.sigPx = W;
  } catch (e) { VS.sig = ASSET.sigBase; VS.sigPx = 1860; }
}
const VS = { sig: '', sigPx: 1860 };
/* =====================================================================
 * 차트 — 캔버스에 직접 그림(라이브러리 없음). 화면용(HiDPI)과 보고서용(PNG) 같은 함수
 * ===================================================================== */
const PAL = ['#0B1F8A', '#1B7A34', '#E8750A', '#7A2E8E', '#0E7C86', '#C0392B', '#2F6FD0', '#B8860B'];
function chartColors() { const dark = document.documentElement.getAttribute('data-theme') === 'dark'; return { ink: dark ? '#C9D0E6' : '#2C3554', mute: dark ? '#8F99B6' : '#667089', grid: dark ? '#222B47' : '#E4E8F1', bg: dark ? '#11172B' : '#ffffff' }; }
function prepCanvas(cv, w, h, scale) { const s = scale || window.devicePixelRatio || 1; cv.width = Math.round(w * s); cv.height = Math.round(h * s); const g = cv.getContext('2d'); g.setTransform(s, 0, 0, s, 0, 0); return g; }
function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
const FONT = "'Pretendard','Malgun Gothic','맑은 고딕','Apple SD Gothic Neo','Noto Sans KR',sans-serif";
/* 막대(+선) 차트: labels · bars[{name,data,color}] · line{name,data,color,max} */
function drawBar(cv, o) {
  const W = o.w || cv.clientWidth || 600, H = o.h || cv.clientHeight || 260, C = o.colors || chartColors();
  const g = prepCanvas(cv, W, H, o.scale); g.fillStyle = o.print ? '#fff' : C.bg; g.fillRect(0, 0, W, H);
  const L = 46, R = o.line ? 44 : 14, T = o.title ? 34 : 16, B = 40, pw = W - L - R, ph = H - T - B;
  if (o.title) { g.fillStyle = C.ink; g.font = `700 14px ${FONT}`; g.fillText(o.title, L, 20); }
  const n = o.labels.length || 1, stacked = o.stacked, bars = o.bars || [];
  let mx = 0; for (let i = 0; i < n; i++) { const v = stacked ? bars.reduce((a, b) => a + (+b.data[i] || 0), 0) : Math.max(0, ...bars.map(b => +b.data[i] || 0)); mx = Math.max(mx, v); }
  mx = o.max || niceMax(mx * 1.08);
  g.strokeStyle = C.grid; g.fillStyle = C.mute; g.font = `11px ${FONT}`; g.textAlign = 'right'; g.lineWidth = 1;
  for (let k = 0; k <= 4; k++) { const y = T + ph - ph * k / 4; g.beginPath(); g.moveTo(L, y); g.lineTo(W - R, y); g.stroke(); g.fillText(shortN(mx * k / 4), L - 6, y + 4); }
  const bw = pw / n, inner = Math.min(46, bw * .72), nb = stacked ? 1 : Math.max(1, bars.length), w1 = inner / nb;
  for (let i = 0; i < n; i++) {
    let acc = 0;
    bars.forEach((b, j) => {
      const v = +b.data[i] || 0, h = v / mx * ph, x = L + bw * i + (bw - inner) / 2 + (stacked ? 0 : j * w1), y = T + ph - h - (stacked ? acc / mx * ph : 0);
      g.fillStyle = b.color || PAL[j % PAL.length]; roundRect(g, x, y, Math.max(2, w1 - (stacked ? 0 : 2)), Math.max(0, h), 3); g.fill(); acc += v;
      if (o.val && v) { g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `700 11.5px ${FONT}`; g.fillText(o.val(v), x + w1 / 2, y - 5); }
    });
  }
  g.fillStyle = C.mute; g.textAlign = 'center'; g.font = `11px ${FONT}`;
  const every = Math.ceil(n / Math.max(1, Math.floor(pw / 46)));
  o.labels.forEach((lb, i) => { if (i % every) return; g.fillText(String(lb).slice(0, 8), L + bw * i + bw / 2, H - B + 16); });
  if (o.line) {
    const lm = o.line.max || niceMax(Math.max(1, ...o.line.data.map(x => +x || 0)) * 1.08);
    g.strokeStyle = o.line.color || '#E8750A'; g.lineWidth = 2.4; g.beginPath(); let st = false;
    o.line.data.forEach((v, i) => { if (v == null) return; const x = L + bw * i + bw / 2, y = T + ph - (+v / lm) * ph; st ? g.lineTo(x, y) : g.moveTo(x, y); st = true; }); g.stroke();
    g.fillStyle = o.line.color || '#E8750A'; o.line.data.forEach((v, i) => { if (v == null) return; g.beginPath(); g.arc(L + bw * i + bw / 2, T + ph - (+v / lm) * ph, 3, 0, 7); g.fill(); });
    g.textAlign = 'left'; g.fillStyle = C.mute; for (let k = 0; k <= 4; k++) g.fillText(shortN(lm * k / 4) + (o.line.unit || ''), W - R + 6, T + ph - ph * k / 4 + 4);
  }
  // 범례
  const leg = bars.map((b, j) => [b.name, b.color || PAL[j % PAL.length]]).concat(o.line ? [[o.line.name, o.line.color || '#E8750A']] : []);
  let lx = W - R; g.font = `11.5px ${FONT}`; g.textAlign = 'left';
  leg.slice().reverse().forEach(([nm, c]) => { const tw = g.measureText(nm).width; lx -= tw + 26; g.fillStyle = c; roundRect(g, lx, (o.title ? 11 : 2), 12, 10, 3); g.fill(); g.fillStyle = C.ink; g.fillText(nm, lx + 16, (o.title ? 20 : 11)); });
}
function drawDonut(cv, o) {
  const W = o.w || cv.clientWidth || 320, H = o.h || cv.clientHeight || 260, C = o.colors || chartColors();
  const g = prepCanvas(cv, W, H, o.scale); g.fillStyle = o.print ? '#fff' : C.bg; g.fillRect(0, 0, W, H);
  const tot = o.data.reduce((a, b) => a + (+b.v || 0), 0) || 1, r = Math.min(H * .38, W * .2), cx = r + 24, cy = H / 2 + (o.title ? 8 : 0);
  if (o.title) { g.fillStyle = C.ink; g.font = `700 14px ${FONT}`; g.textAlign = 'left'; g.fillText(o.title, 12, 20); }
  let a0 = -Math.PI / 2;
  o.data.forEach((d, i) => { const a = (+d.v || 0) / tot * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0, a0 + a); g.closePath(); g.fillStyle = d.c || PAL[i % PAL.length]; g.fill(); a0 += a; });
  g.beginPath(); g.arc(cx, cy, r * .58, 0, 7); g.fillStyle = o.print ? '#fff' : C.bg; g.fill();
  g.fillStyle = C.ink; g.textAlign = 'center'; g.font = `800 17px ${FONT}`; g.fillText(o.center || shortN(tot), cx, cy + 3); g.font = `11px ${FONT}`; g.fillStyle = C.mute; g.fillText(o.centerSub || '합계', cx, cy + 19);
  g.textAlign = 'left'; let y = cy - o.data.length * 11 + 8; const lx = cx + r + 22;
  o.data.forEach((d, i) => { g.fillStyle = d.c || PAL[i % PAL.length]; roundRect(g, lx, y - 9, 11, 11, 3); g.fill(); g.fillStyle = C.ink; g.font = `12px ${FONT}`; g.fillText(`${d.n}  ${shortN(d.v)} (${Math.round((+d.v || 0) / tot * 100)}%)`, lx + 17, y); y += 22; });
}
function roundRect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function shortN(v) { v = +v || 0; const a = Math.abs(v); return a >= 1e8 ? (v / 1e8).toFixed(1).replace(/\.0$/, '') + '억' : a >= 1e4 ? (v / 1e4).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + '만' : a >= 1000 ? Math.round(v).toLocaleString('ko-KR') : String(Math.round(v * 10) / 10); }
/* 보고서용 PNG */
function chartPng(kind, o, w = 1000, h = 420) { const cv = document.createElement('canvas'); const opt = Object.assign({}, o, { w, h, scale: 2, print: true, colors: { ink: '#1C2333', mute: '#5B6475', grid: '#E3E7EE', bg: '#fff' } }); (kind === 'donut' ? drawDonut : drawBar)(cv, opt); return cv.toDataURL('image/png'); }
/* 담당자 화면 · 고객사 화면 · 문서가 함께 쓰는 핵심 숫자 */
function kpisOf(P) {
  const o = [], add = (n, v, sub, u = '%') => { if (v != null) o.push({ n, v: u === '%' ? pct(v) : nf(v) + u, sub }); };
  if (P.staff) add('출근율', P.staff.rate, P.staff.sub != null ? `결원 ${nf(P.staff.off || 0)} · 대체 ${nf(P.staff.sub)}건` : '');
  const w = P.parts.find(x => x.n === '업무 수행률'); if (P.work) add('업무 수행률', w.v, `항목 ${nf(P.work.rows.length)}개${P.work.days ? ' · 기록 ' + nf(P.work.days) + '일' : ''}`);
  if (P.safe) add('안전 이행률', P.parts.find(x => x.n === '안전 이행률').v, `TBM ${nf(P.safe.tbmN || 0)}회 · 점검 ${nf(P.safe.chkN || 0)}회`);
  if (P.gate) add('출입 처리', P.gate.n, `방문자 ${nf(P.gate.ppl || 0)} · 차량 ${nf(P.gate.cars || 0)}`, '건');
  if (P.inc) add('사건 · 사고', P.inc.length, P.inc.length ? `조치 완료 ${P.inc.filter(x => x.st === 'done').length}건` : '무사고', '건');
  if (P.vox) add('요청 · 민원', P.vox.length, P.vox.length ? `처리 완료 ${P.vox.filter(x => x.st === 'done').length}건` : '접수 없음', '건');
  return o;
}
