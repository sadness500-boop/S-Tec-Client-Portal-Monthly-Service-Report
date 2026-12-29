/* =====================================================================
 * 고객사 담당자 전용 화면(client.html) — 로그인 계정 없이 「전용 주소 + 확인번호 6자리」로 열람
 *  · 서버는 cp_open · cp_client_post 두 함수만 부름(공개 승인된 리포트의 공개본만 받음)
 *  · 주소의 # 뒤 값은 서버 접속 기록에 남지 않음 · 확인번호는 저장하지 않고 이 창이 열려 있는 동안만 씀
 * Designed & Developed by Rat Rae Choi
 * ===================================================================== */
const SBU = /*SBCFG*/{ url: '', key: '' }/*END*/;
let TOK = (location.hash.match(/c=([0-9a-f]{40,80})/) || [])[1] || '', PIN = '', DATA = null;
async function crpc(fn, body) { const r = await fetch(`${SBU.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SBU.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('서버 연결 오류'); return r.json(); }
const WHY = { none: '주소가 올바르지 않습니다. 받은 주소를 끝까지 복사했는지 확인해 주세요.', fail: '확인번호가 맞지 않습니다.', locked: '확인번호를 여러 번 틀려 30분 동안 잠겼습니다. 잠시 후 다시 시도해 주세요.', expired: '사용 기한이 지났거나 중지된 주소입니다. 에스텍 담당자에게 새 주소를 요청해 주세요.', many: '하루에 보낼 수 있는 횟수를 넘었습니다. 담당자에게 전화해 주세요.', bad: '입력한 내용을 다시 확인해 주세요.' };
async function openClient() {
  const x = await crpc('cp_open', { p_token: TOK, p_pin: PIN }); if (!x || !x.ok) return (x && x.reason) || 'none';
  DATA = x; draw(); return '';
}
function draw() {
  $('#cGate').classList.add('hidden'); $('#cMain').classList.remove('hidden');
  renderPortal($('#cBody'), Object.assign({}, DATA, { post: async (kind, site, data) => {
    try { const r = await crpc('cp_client_post', { p_token: TOK, p_pin: PIN, p_kind: kind, p_site: site, p_data: data }); if (!r.ok) { toast(WHY[r.reason] || '보내지 못했습니다', 4000); return false; } const y = await crpc('cp_open', { p_token: TOK, p_pin: PIN }); if (y && y.ok) Object.assign(DATA, y); setTimeout(draw, 0); return true; }
    catch (e) { toast('보내지 못했습니다. 인터넷 연결을 확인해 주세요', 4000); return false; } } }));
}
async function cInit() {
  $$('[data-ic]').forEach(i => i.src = ASSET.icon); $('#cHero').src = ASSET.hero; document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const err = t => { $('#cErr').textContent = t || ''; }; if (!TOK) { err(WHY.none); $('#cPin').disabled = $('#cGo').disabled = true; }
  const go = async () => { PIN = $('#cPin').value.trim(); if (!/^\d{6}$/.test(PIN)) return err('확인번호 6자리를 넣어 주세요'); $('#cGo').disabled = true; err('확인하는 중…'); try { const w = await openClient(); err(w ? WHY[w] || WHY.none : ''); } catch (e) { err('서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요'); } $('#cGo').disabled = false; };
  $('#cGo').onclick = go; $('#cPin').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#cOut').onclick = () => { PIN = ''; DATA = null; $('#cBody').innerHTML = ''; $('#cPin').value = ''; $('#cMain').classList.add('hidden'); $('#cGate').classList.remove('hidden'); };
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (DATA && PV.tab === 'sum') draw(); }, 250); });
  await buildSignature(kstNow());
}
addEventListener('DOMContentLoaded', cInit);
