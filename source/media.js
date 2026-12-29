/* =====================================================================
 * 현장 영상 플레이어 (메인 화면) · 차트(화면·보고서 공용)
 *  - 5편 연속 재생: 끝나면 자연스럽게 다음 영상(살짝 어두워졌다 밝아짐) · 재생/정지 · 이전/다음 · 음량 · 소리 켜기
 * Designed & Developed by Rat Rae Choi
 * ===================================================================== */
const VIDEOS = [
  { id: 'v01', t: '근무 중 침입 절도범 검거', job: 'sec', note: '출입통제·순찰 — 무단침입·도난 예방' },
  { id: 'v02', t: '화재 현장 인명 대피 유도', job: 'sec', note: '비상대응 — 연기 속 직원 대피' },
  { id: 'v03', t: '초기 화재 진압(소화기)', job: 'sec', note: '화재·재난 예방 — 초기 진압' },
  { id: 'v04', t: '방문객 안내·짐 들어 드리기', job: 'info', note: '고객 서비스 — 친절 응대' },
  { id: 'v05', t: '응급환자 CPR 초기 대응', job: 'sec', note: '긴급 대응 — 심폐소생술' }
];
function mediaUrl(rel) { return location.protocol === 'file:' ? APP.shareUrl + rel : rel; }
const PLY = { i: 0, el: null, fading: false };
function initPlayer() {
  const v = $('#vid'); PLY.el = v;
  $('#vList').innerHTML = VIDEOS.map((x, i) => `<button type="button" data-i="${i}" title="${esc(x.t)}"><img src="${ASSET.thumbs[x.id] || ''}" alt=""><span>${i + 1}. ${esc(x.t)}</span></button>`).join('');
  $('#vList').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i, true); };
  v.volume = UI.vol != null ? UI.vol : 0.6; v.muted = UI.muted !== false; $('#vVol').value = v.volume;
  const syncMute = () => { $('#vMute').textContent = v.muted || v.volume === 0 ? '🔇' : v.volume < .5 ? '🔉' : '🔊'; };
  const syncPlay = () => { $('#vPlay').textContent = v.paused ? '▶' : '⏸'; };
  const fmt = s => isFinite(s) ? `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}` : '0:00';
  function load(i) {
    PLY.i = (i + VIDEOS.length) % VIDEOS.length; const x = VIDEOS[PLY.i];
    v.src = mediaUrl(`media/video/${x.id}.mp4`); v.poster = ASSET.thumbs[x.id] || '';
    $('#vTitle').textContent = `${PLY.i + 1}/${VIDEOS.length} · ${x.t}`;
    $$('#vList button').forEach((b, k) => b.classList.toggle('on', k === PLY.i));
  }
  function go(i, play) {
    v.style.transition = 'opacity .35s'; v.style.opacity = .15;
    setTimeout(() => { load(i); if (play) v.play().catch(() => { }); v.style.opacity = 1; }, 260);
  }
  PLY.go = go;
  $('#vPlay').onclick = () => { if (v.paused) v.play().catch(() => toast('영상을 재생할 수 없습니다(인터넷 연결 확인)')); else v.pause(); };
  $('#vStop').onclick = () => { v.pause(); v.currentTime = 0; };
  $('#vPrev').onclick = () => go(PLY.i - 1, true);
  $('#vNext').onclick = () => go(PLY.i + 1, true);
  $('#vMute').onclick = () => { v.muted = !v.muted; if (!v.muted && v.volume === 0) { v.volume = .6; $('#vVol').value = .6; } UI.muted = v.muted; saveUI(); syncMute(); };
  $('#vVol').oninput = e => { v.volume = +e.target.value; v.muted = v.volume === 0; UI.vol = v.volume; UI.muted = v.muted; saveUI(); syncMute(); };
  $('#vProg').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); if (v.duration) v.currentTime = (e.clientX - r.left) / r.width * v.duration; };
  v.addEventListener('timeupdate', () => { $('#vProg i').style.width = (v.duration ? v.currentTime / v.duration * 100 : 0) + '%'; $('#vTime').textContent = `${fmt(v.currentTime)} / ${fmt(v.duration)}`; });
  v.addEventListener('play', syncPlay); v.addEventListener('pause', syncPlay);
  v.addEventListener('ended', () => { if ($('#vAuto').checked) go(PLY.i + 1, true); else syncPlay(); });
  v.addEventListener('click', () => $('#vPlay').click());
  v.addEventListener('volumechange', syncMute);
  load(0); syncMute(); syncPlay();
  // 화면에 보이면 자동 재생(소리는 꺼진 상태로 시작 — 브라우저 정책), 안 보이면 멈춤
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { if (v.paused && !PLY.userPaused) v.play().catch(() => { }); } else if (!v.paused) { v.pause(); } }), { threshold: .35 }).observe($('#player'));
  $('#vPlay').addEventListener('click', () => { PLY.userPaused = !v.paused; });
}

