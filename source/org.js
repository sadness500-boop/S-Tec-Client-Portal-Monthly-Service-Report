/* =====================================================================
 * S-Tec Client Portal & Monthly Service Report — 에스텍 그룹 사업장 · 회사·조직 · 관리범위(15개 프로그램과 같은 표)
 * Designed & Developed by Rat Rae Choi
 * ===================================================================== */
const JOBS = {
  sec:  { n: '보안·경비', s: '보안', ic: '🛡️', color: '#1B2A86' },
  cln:  { n: '미화·환경', s: '미화', ic: '🧹', color: '#1B7A34' },
  fac:  { n: '시설관리', s: '시설', ic: '🔧', color: '#C2410C' },
  prk:  { n: '주차관리', s: '주차', ic: '🅿️', color: '#0E7C86' },
  info: { n: '안내·리셉션', s: '안내', ic: '💁', color: '#7A2E8E' },
  cook: { n: '조리·급식', s: '조리', ic: '🍳', color: '#B45309' }
};

/* ---------- 산업(사업 유형) — 성과관리와 같은 구분 ---------- */
const INDS = {
  mfg:    { n: '제조·플랜트(공장)', s: '공장', ic: '🏭', kw: ['공장', '제조', '플랜트', '화학', '제철', '제지', '산업', '정밀', '중공업', '전자', '타이어', '모빌리티', '메탈'] },
  logi:   { n: '물류·유통센터', s: '물류', ic: '📦', kw: ['물류', '센터', '택배', '창고', '대한통운'] },
  hosp:   { n: '병원·의료시설', s: '병원', ic: '🏥', kw: ['병원', '의료', '의원', '메디컬', '요양', '성모', '세브란스'] },
  univ:   { n: '대학·교육시설', s: '대학교', ic: '🎓', kw: ['대학', '학교', '교정', '캠퍼스', '기숙사'] },
  office: { n: '오피스·업무빌딩', s: '오피스/빌딩', ic: '🏢', kw: ['빌딩', '타워', '사옥', '본사', '오피스'] },
  mixed:  { n: '복합건물·상업시설', s: '복합건물', ic: '🏬', kw: ['에비뉴', '시티', '몰', '복합', '백화점', '마트', '상가'] },
  apt:    { n: '아파트·주거', s: '아파트', ic: '🏘️', kw: ['아파트', '자이', '힐스테이트', '래미안', '사택', '주택'] },
  hotel:  { n: '호텔·리조트', s: '리조트', ic: '🏨', kw: ['호텔', '리조트', '연수원', '아난티'] },
  metro:  { n: '지하철·교통시설', s: '지하철', ic: '🚇', kw: ['지하철', '신분당선', '호선', '메트로', '역사', '고속도로'] },
  pub:    { n: '공공기관·관공서', s: '공공', ic: '🏛️', kw: ['청', '공단', '공사', '시청', '구청', '관공서', '공원'] },
  energy: { n: '발전·항만·에너지', s: '발전/항만', ic: '⚡', kw: ['발전', '항만', '에너지', '부두'] },
  embassy:{ n: '외국공관', s: '공관', ic: '🏳️', kw: ['영사관', '대사관', '총영사관'] }
};

/* ---------- 위험성 추정: 빈도·강도법(가능성 1~5 × 중대성 1~4) ---------- */
const ORGS = [
  { k: 'best', n: '에스텍베스트', sub: ['동부지사', '서부지사', '남부지사', '중부지사'] },
  { k: 'ace', n: '에스텍에이스' }, { k: 'first', n: '에스텍퍼스트' }, { k: 'safe', n: '에스텍세이프' },
  { k: 'am', n: '자산관리사업본부' }, { k: 'busan', n: '부산본부' }
];
/* 에스텍 그룹 미화 사업장(성과관리 시스템과 같은 목록 · 연락처 없음) — [조직, 사업장, 산업, 현장 책임자, 인원] */
const GROUP_SITES = [
  ['am', '인스파이어 리조트', 'hotel', '김기영 소장', 182], ['am', '은평성모병원', 'hosp', '박선철 소장', 149], ['am', '성의교정', 'univ', '신성휴 소장', 90],
  ['am', '의정부성모병원', 'hosp', '박성규 소장', 79], ['am', '광주삼성전자', 'mfg', '이서진 소장', 56], ['am', '롯데리조트 김해', 'hotel', '황유영 소장', 45],
  ['am', '삼육서울병원', 'hosp', '김잉심 소장', 41], ['am', '하이브(빅히트)', 'office', '장형석 팀장', 31], ['am', 'KT&G세종타워 P2', 'office', '김태완 팀장', 23],
  ['am', '대명루첸타워', 'office', '이상훈 팀장', 26], ['am', 'KT&G세종타워 P3', 'office', '이경수 팀장', 14],
  ['ace', '고려대학교', 'univ', '최준기 소장', 217], ['ace', '대구 계명대동산병원', 'hosp', '최형탁 소장', 160], ['ace', '성빈센트병원', 'hosp', '김기석 소장', 136],
  ['ace', '이대목동병원', 'hosp', '강영란 소장', 90], ['ace', '한남대학교', 'univ', '윤상하 소장', 63], ['ace', '신분당선 1,3구역 미화', 'metro', '최정원 팀장', 56],
  ['ace', '해성1, 2빌딩', 'office', '정택성 소장', 50], ['ace', '신분당선 1,2구역 미화', 'metro', '이우춘 팀장', 47], ['ace', '아주대학교 기숙사', 'univ', '최세문 소장', 29],
  ['ace', '현대병원', 'hosp', '윤용진 소장', 25], ['safe', '금호타이어 광주공장', 'mfg', '장봉수 소장', 32], ['safe', '금호타이어 곡성공장', 'mfg', '최락건 소장', 41],
  ['first', '안산사랑의병원', 'hosp', '차달봉 소장', 26], ['first', '인천사랑병원', 'hosp', '유도삼 소장', 26], ['busan', '고려아연', 'mfg', '권영호 소장', 37]
];

/* ---------- 에스텍 그룹 회사 · 조직(통합관리 시스템 「회사·조직」 표 — 서버 public_org_list) ----------
 * 로그인하면 서버의 최신 표로 바꿔 씁니다(이 목록은 서버에 닿지 않을 때 쓰는 사본 — 2026.12.01 조직개편(2027 전사 조직도) 반영). [id, 이름, 종류, 상위 id] */
const OU_BASE = [["G000","에스텍 그룹","그룹",""],["G164","지원파트","파트","G067"],["G165","영업파트","파트","G067"],["G105","AI시스템연구센터","센터","G081"],["G048","KT&G지사","지사","G047"],["G067","RS사업팀","팀","G066"],["G100","경영관리팀","팀","G157"],["G124","경영지원팀","팀","O01"],["G126","경영지원팀","팀","G125"],["G134","경영지원팀","팀","G133"],["G142","경영지원팀","팀","G141"],["G119","경영지원팀","팀","G118"],["G108","경영지원팀","팀","G107"],["G145","경영지원팀","팀","G144"],["G030","구미지사","지사","G029"],["G040","도곡지사","지사","G039"],["G020","동경기지사","지사","G019"],["G014","동부의료지사","지사","G013"],["G136","동부지사","지사","G135"],["G072","마케팅팀","팀","G071"],["G051","메디칼지사","지사","G050"],["G089","법무파트","파트","G087"],["G025","부산지사","지사","G024"],["G096","서울/경기파트","파트","G095"],["G005","서초지사","지사","G004"],["G071","소방사업본부","본부","G070"],["G053","수도권센터","센터","G052"],["G002","시큐리티사업부문","부문","G001"],["G001","에스텍시스템","회사","G000"],["G147","영업1팀","팀","G146"],["G151","영업팀","팀","G150"],["G086","인사지원팀","팀","G156"],["G061","자산운영팀","팀","G060"],["G160","정보보호파트","파트","G158"],["G068","중앙센터","센터","G067"],["G143","중앙지사","지사","G167"],["G010","중앙지사","지사","G009"],["G003","지원팀","팀","G002"],["G075","지원팀","팀","G074"],["G154","지원팀","팀","G153"],["G046","지원팀","팀","G045"],["G035","천안지사","지사","G034"],["G163","쿠팡지사","지사","G162"],["G092","회계파트","파트","G091"],["G064","LM팀","팀","G060"],["G066","RS사업부","사업부","G058"],["G073","SCM센터","센터","G071"],["G135","TS사업본부","본부","G133"],["G006","강동지사","지사","G004"],["G011","강서지사","지사","G009"],["G054","경기센터","센터","G052"],["G031","경북지사","지사","G029"],["G159","구매·총무파트","파트","G087"],["O02","동부지사","지사","O01"],["G076","마케팅1본부","본부","G074"],["G041","메트로지사","지사","G039"],["G109","미화지원팀","팀","G107"],["G026","사천지사","지사","G024"],["G155","사회공헌사업본부","본부","G153"],["G152","생산팀","팀","G150"],["G015","서부의료지사","지사","G013"],["G137","서부지사","지사","G135"],["G004","서울본부","본부","G002"],["G107","에스텍에이스","회사","G000"],["G069","영남센터","센터","G067"],["G148","영업2팀","팀","G146"],["G021","용인지사","지사","G019"],["G084","인사팀","팀","G156"],["G045","인프라사업부문","부문","G001"],["G093","자금파트","파트","G091"],["G047","자산관리1본부","본부","G045"],["G146","자원순환사업본부","본부","G144"],["G091","재무팀","팀","G157"],["G120","중앙지사","지사","G118"],["G112","중앙지사","지사","G110"],["G127","중앙지사","지사","G125"],["G161","진단파트","파트","G158"],["G168","창원지사","지사","G167"],["G097","충청/호남파트","파트","G095"],["G036","충청지사","지사","G034"],["G167","특경본부","본부","G141"],["G140","HR팀","팀","G133"],["G138","HS지사","지사","G135"],["G055","경남센터","센터","G052"],["G099","경영정보팀","팀","G157"],["G009","경인본부","본부","G002"],["G016","남부의료지사","지사","G013"],["G032","대구지사","지사","G029"],["G121","동부지사","지사","G118"],["G077","마케팅2본부","본부","G074"],["G022","서경기지사","지사","G019"],["O06","서부지사","지사","O01"],["G128","서부지사","지사","G125"],["G115","서울지사","지사","G110"],["G042","센트럴지사","지사","G039"],["G007","송파지사","지사","G004"],["G118","에스텍퍼스트","회사","G000"],["G098","영남파트","파트","G095"],["G149","운영팀","팀","G146"],["G090","인재개발팀","팀","G156"],["G012","인천지사","지사","G009"],["G050","자산관리2본부","본부","G045"],["G110","자산관리사업본부","본부","G107"],["G150","재활용사업본부","본부","G144"],["G027","창원지사","지사","G024"],["G037","탕정지사","지사","G034"],["G065","투자자문팀","팀","G060"],["G058","환경사업부문","부문","G001"],["G162","자산관리3본부","본부","G045"],["G028","거제지사","지사","G024"],["G043","경기지사","지사","G039"],["G056","경북센터","센터","G052"],["G088","공시·IR팀","팀","G157"],["G023","남경기지사","지사","G019"],["O07","남부지사","지사","O01"],["G008","동대문지사","지사","G004"],["G129","동부지사","지사","G125"],["G078","마케팅3본부","본부","G074"],["G013","메디칼본부","본부","G002"],["G052","방제사업본부","본부","G045"],["G087","법무팀","팀","G156"],["G139","북부지사","지사","G135"],["G122","서부지사","지사","G118"],["G070","소방사업부문","부문","G001"],["G104","소방연구센터","센터","G071"],["O01","에스텍베스트","회사","G000"],["G033","울산지사","지사","G029"],["G116","중부지사","지사","G110"],["G017","중앙의료지사","지사","G013"],["G038","호남지사","지사","G034"],["G166","C&C지사","지사","G135"],["G060","PM사업본부","본부","G045"],["G113","경기의료지사","지사","G110"],["G018","경기의료지사","지사","G013"],["G019","경원본부","본부","G002"],["G123","남부지사","지사","G118"],["G074","마케팅부문","부문","G001"],["G057","서부센터","센터","G052"],["G044","서부지사","지사","G039"],["G125","에스텍세이프","회사","G000"],["G158","준법경영팀","팀","G156"],["O08","중부지사","지사","O01"],["G131","남부지사","지사","G125"],["G117","대구지사","지사","G110"],["G103","방제연구소","연구소","G052"],["G024","부경본부","본부","G002"],["G133","에스텍플러스","회사","G000"],["G156","인사법무지원그룹","실","G001"],["G082","전략영업본부","본부","G074"],["G080","AI융합1본부","본부","G074"],["G132","HS지사","지사","G125"],["G157","경영지원그룹","실","G001"],["G029","경울본부","본부","G002"],["G141","에스텍프라임","회사","G000"],["G081","AI융합2본부","본부","G074"],["G034","서부본부","본부","G002"],["G095","안전환경그룹","실","G001"],["G144","에스텍에코","회사","G000"],["G039","PS본부","본부","G002"],["G153","어울림에프","회사","G000"],["G101","전략기획팀","팀","G001"],["G106","해외사업부","사업부","G001"]];
const OU_MAP = { best: { '동부': 'O02', '서부': 'O06', '남부': 'O07', '중부': 'O08', '': 'O01' }, ace: 'G107', first: 'G118', safe: 'G125', am: 'G045', busan: 'G024' };
const nameKey = s => String(s || '').toLowerCase().replace(/주식회사|\(주\)|㈜/g, '').replace(/[\s()（）·.\-_\/]/g, '');
/* =====================================================================
 * 사업장 레지스트리 — 에스텍 그룹 전체(사업장 지도 151곳 + 그룹 미화 26곳 + 직접 추가)
 * ===================================================================== */
function indOf(name, type) {
  const t = (type || '') + ' ' + (name || '');
  const map = [['공장', 'mfg'], ['병원', 'hosp'], ['대학', 'univ'], ['학교', 'univ'], ['아파트', 'apt'], ['영사관', 'embassy'], ['물류', 'logi'], ['빌딩', 'office'], ['관공서', 'pub'], ['호텔', 'hotel'], ['리조트', 'hotel']];
  const f = map.find(([k]) => t.includes(k)); if (f) return f[1];
  for (const [k, v] of Object.entries(INDS)) if (v.kw.some(w => t.includes(w))) return k;
  return 'office';
}
function jobsOf(work, st) {
  const w = work || '', out = [];
  if (/보안|경비/.test(w) || (st && st.sec)) out.push('sec'); if (/미화/.test(w) || (st && st.cln)) out.push('cln');
  if (/시설/.test(w)) out.push('fac'); if (/주차/.test(w)) out.push('prk'); if (/안내/.test(w)) out.push('info'); if (/조리|급식|식당/.test(w)) out.push('cook');
  return out.length ? [...new Set(out)] : ['sec'];
}
const orgName = k => (ORGS.find(o => o.k === k) || { n: k }).n;
let SITE_LIST = [], SITE = {};
function buildSites() {
  const a = [];
  SITES.forEach(s => { const og = (s.company && !/베스트/.test(s.company)) ? ((ORGS.find(o => o.n === s.company) || {}).k || 'best') : 'best'; a.push({ key: s._master ? 'm_' + nameKey(s.name) : 'b' + s.id, name: s.name, org: og, br: s.br, ind: indOf(s.name, s.type), jobs: jobsOf(s.work, s), total: s.total || 0, hc: { sec: s.sec || 0, cln: s.cln || 0, etc: s.etc || 0 }, addr: s.addr || '', head: [s.pos, s.mgr].filter(Boolean).join(' '), shift: s.shift || '', work: s.work || '' }); });
  GROUP_SITES.forEach((g, i) => a.push({ key: 'g' + i, name: g[1], org: g[0], br: '', ind: g[2], jobs: ['cln'], total: g[4], hc: { cln: g[4] }, addr: '', head: g[3], work: '미화', shift: '주간' }));
  (CP.usites || []).forEach(u => a.push(Object.assign({ jobs: ['sec'], total: 0, addr: '', head: '', shift: '' }, u, { user: true })));
  a.forEach(s => { const c = CP.cfg[s.key]; if (c) { if (c.jobs && c.jobs.length) s.jobs = c.jobs; if (c.ind) s.ind = c.ind; if (c.shift) s.shift = c.shift; if (c.client) s.client = c.client; if (c.total) s.total = +c.total; } });
  SITE_LIST = a; SITE = {}; a.forEach(s => SITE[s.key] = s);
}
/* ---------- 에스텍 그룹 회사 · 조직 트리(통합관리 시스템 「회사·조직」과 같은 표) ---------- */
const OU_KEY = 'stec_ou_list';
let OU = [], OU_ID = {}, OU_KIDS = {};
function ouBuild(list) {
  OU = (list || []).map(o => Array.isArray(o) ? { id: o[0], name: o[1], kind: o[2], parent: o[3] || '' } : { id: o.id, name: o.name, kind: o.kind || '', parent: o.parent || '' }).filter(o => o.id && o.name);
  OU_ID = {}; OU_KIDS = {}; OU.forEach(o => { OU_ID[o.id] = o; (OU_KIDS[o.parent] = OU_KIDS[o.parent] || []).push(o); });
  const rank = { '그룹': 0, '회사': 1, '부문': 2, '사업부': 3, '본부': 4, '실': 5, '센터': 6, '지사': 7, '팀': 8, '파트': 9, '연구소': 9 };
  Object.values(OU_KIDS).forEach(a => a.sort((x, y) => x.parent === 'G000' && y.parent === 'G000' ? 0 : (rank[x.kind] ?? 6) - (rank[y.kind] ?? 6) || x.name.localeCompare(y.name, 'ko')));
}
(function () { let c = null; try { c = JSON.parse(localStorage.getItem(OU_KEY) || 'null'); } catch (e) { } ouBuild(c && c.length ? c : OU_BASE); })();
/* 서버의 최신 회사·조직 표(public_org_list) — 로그인 전에도 공개 함수로 읽음 */
async function ouRefresh() {
  const sb = (window.STCP_AUTH && STCP_AUTH.client) || null; if (!sb) return false;
  try { const { data, error } = await sb.rpc('public_org_list'); if (error || !Array.isArray(data) || !data.length) return false;
    const s = JSON.stringify(data); if (s === localStorage.getItem(OU_KEY)) return false; localStorage.setItem(OU_KEY, s); ouBuild(data); return true; } catch (e) { return false; }
}
function ouRoots() { return (OU_KIDS[''] || []).length ? OU_KIDS[''] : OU.filter(o => !OU_ID[o.parent]); }
function ouChain(id) { const out = []; let o = OU_ID[id], n = 0; while (o && n++ < 20) { out.unshift(o); o = OU_ID[o.parent]; } return out; }
function ouUnder(id, root) { if (!root) return true; let o = OU_ID[id], n = 0; while (o && n++ < 20) { if (o.id === root) return true; o = OU_ID[o.parent]; } return false; }
function ouCompany(id) { const c = ouChain(id); return c.find(o => o.kind === '회사') || c[1] || c[0] || null; }
function ouLabel(id) { const c = ouChain(id).filter(o => o.kind !== '그룹'); return c.length ? c.map(o => o.name).join(' ') : ''; }
/* 사업장이 속한 조직 */
function siteOu(s) {
  if (!s) return ''; const c = CP.cfg[s.key]; if (c && c.ou && OU_ID[c.ou]) return c.ou; if (s.ou && OU_ID[s.ou]) return s.ou;
  const m = OU_MAP[s.org]; const id = typeof m === 'object' ? (m[s.br || ''] || m['']) : m; return id && OU_ID[id] ? id : (s.org === 'best' ? 'O01' : 'G000');
}
function siteOrgLabel(s) { if (!s) return ''; const l = ouLabel(siteOu(s)); return l || (s.org === 'best' ? `에스텍베스트 ${s.br}지사` : s.user ? (s.orgN || '직접 추가') : orgName(s.org)); }
function siteOk(s, F) {
  if (!s) return false;
  if (F.site && s.key !== F.site) return false;
  if (F.ou && !ouUnder(siteOu(s), F.ou)) return false;
  if (F.org && (F.org === 'u' ? !s.user : s.org !== F.org)) return false;
  if (F.br && s.br !== F.br) return false;
  if (F.job && !s.jobs.includes(F.job)) return false;
  if (s.sample) return true;
  const allow = appBranches().old;
  if (allow.length && s.org === 'best' && !allow.includes(s.br)) return false;
  if (sitePerm(s) === null) return false;
  return true;
}
/* v1.3.2 프로그램별 관리범위 — 서버(app_check)가 계산해 준 범위: 통합관리 콘솔 「🔐 프로그램별 권한」에서 이 프로그램만 정한 범위,
   없으면 그 사람의 공통 관리범위(근태관리 칸). perm_map {조직id:'edit'|'view'} 에 없는 조직의 사업장은 보이지 않음 */
function appBranches() {
  const A = window.APP_ACCESS || {}, sc = A.scope;
  if (sc) return { old: [], all: !!sc.all, perm: sc.all ? (sc.perm || 'edit') : null, map: A.perm_map || null };
  const b = A.branches || [], R = {}, old = [];   // 옛 서버(범위 계산 전)
  b.forEach(x => { const m = /^([ev]):(.+)$/.exec(x || ''); if (m) R[m[2]] = m[1] === 'v' ? 'view' : 'edit'; else if (x) old.push(x); });
  return { old, all: false, R, map: null, has: Object.keys(R).length > 0 };
}
function sitePerm(s) {
  const A = appBranches(); if (!s) return null; if (s.sample) return 'edit';
  if (A.all) return A.perm;
  if (A.map) return A.map[siteOu(s)] || null;
  if (!A.has) return 'edit';
  const ch = ouChain(siteOu(s)); for (let i = ch.length - 1; i >= 0; i--) { const p = A.R[ch[i].id]; if (p) return p; }
  return null;
}
function siteRO(key) { const s = SITE[key]; return !!s && sitePerm(s) === 'view'; }
function roBlock(key) { if (key && siteRO(key)) { toast('👁 이 사업장은 보기만 할 수 있습니다 — 저장하지 않았습니다 (통합관리 콘솔 › 프로그램별 권한)', 4500); return true; } return false; }

/* 회사·조직 트리 고르기 — 통합관리 시스템 「회사·조직」과 같은 표(에스텍 그룹 → 회사 → 부문·본부 → 지사·팀) */
function ouOptions(sel, all = '에스텍 그룹 전체') {
  const cnt = {}; SITE_LIST.forEach(s => ouChain(siteOu(s)).forEach(o => cnt[o.id] = (cnt[o.id] || 0) + 1));
  const out = [`<option value="">${all}</option>`];
  const walk = (o, d) => { if (d > 0) out.push(`<option value="${o.id}" ${o.id === sel ? 'selected' : ''}>${'\u3000'.repeat(d - 1)}${d > 1 ? '└ ' : ''}${esc(o.name)}${o.kind && d > 1 ? ' · ' + esc(o.kind) : ''}${cnt[o.id] ? ` (${cnt[o.id]}곳)` : ''}</option>`); (OU_KIDS[o.id] || []).forEach(k => walk(k, d + 1)); };
  ouRoots().forEach(r => walk(r, 0));
  return out.join('');
}
/* 접이식 조직 트리 — 「data-outree」가 붙은 조직 선택칸을 트리 드롭다운으로 바꿈
 *  상위 조직 이름을 누르면 하위 조직이 펼쳐지고, 다시 누르면 접힘 · 「선택」 단추로 그 조직을 고름 · 이름 찾기 */
function ouCounts() { const cnt = {}; SITE_LIST.forEach(s => ouChain(siteOu(s)).forEach(o => cnt[o.id] = (cnt[o.id] || 0) + 1)); return cnt; }
function ouTreeMount(sel) {
  if (sel.dataset.otm) return; sel.dataset.otm = '1'; sel.style.display = 'none';
  const allTxt = sel.options[0] ? sel.options[0].text : '에스텍 그룹 전체';
  const box = document.createElement('div'); box.className = 'otree'; sel.after(box);
  const open = new Set(); ouChain(sel.value).forEach(o => open.add(o.id)); ouRoots().forEach(r => open.add(r.id));
  let q = '', cnt = null;
  const nameOf = id => { const o = OU_ID[id]; return o ? (ouLabel(o.id) || o.name) : allTxt; };
  box.innerHTML = `<button type="button" class="ot-btn" aria-haspopup="tree"><span class="ot-cur"></span><i>▾</i></button><div class="ot-pop" hidden><div class="ot-top"><input class="ot-q" placeholder="조직 이름 찾기 (예: 동부, 미화)"><button type="button" class="ot-x" data-all>모두 접기</button></div><div class="ot-list" role="tree"></div></div>`;
  const btn = box.querySelector('.ot-btn'), pop = box.querySelector('.ot-pop'), list = box.querySelector('.ot-list');
  const setCur = () => { box.querySelector('.ot-cur').textContent = nameOf(sel.value) + (cnt && cnt[sel.value] ? ` (${cnt[sel.value]}곳)` : ''); };
  const hit = o => !q || o.name.includes(q) || (o.kind || '').includes(q);
  const subHit = o => hit(o) || (OU_KIDS[o.id] || []).some(subHit);
  const draw = () => {
    cnt = cnt || ouCounts(); const out = [`<div class="ot-row ${sel.value === '' ? 'on' : ''}" style="--d:0"><span class="ot-tg"></span><button type="button" class="ot-nm" data-pick="">🏢 ${esc(allTxt)}</button></div>`];
    const walk = (o, d) => {
      if (q && !subHit(o)) return;
      const kids = OU_KIDS[o.id] || [], isOpen = q ? true : open.has(o.id);
      if (d > 0) out.push(`<div class="ot-row ${o.id === sel.value ? 'on' : ''} ${kids.length ? 'par' : ''}" style="--d:${d - 1}" role="treeitem" aria-expanded="${kids.length ? isOpen : ''}">
        <button type="button" class="ot-tg" ${kids.length ? `data-tg="${o.id}" aria-label="${isOpen ? '접기' : '펼치기'}"` : 'tabindex="-1"'}>${kids.length ? (isOpen ? '▾' : '▸') : '·'}</button>
        <button type="button" class="ot-nm" ${kids.length ? `data-tg="${o.id}"` : `data-pick="${o.id}"`}>${esc(o.name)}${o.kind ? ` <small>${esc(o.kind)}</small>` : ''}${cnt[o.id] ? ` <em>${cnt[o.id]}곳</em>` : ''}${kids.length ? ` <small class="ot-n">하위 ${kids.length}</small>` : ''}</button>
        ${kids.length ? `<button type="button" class="ot-sel" data-pick="${o.id}">선택</button>` : ''}</div>`);
      if (d === 0 || isOpen) kids.forEach(k => walk(k, d + 1));
    };
    ouRoots().forEach(r => walk(r, 0));
    list.innerHTML = out.join('') || '<div class="empty">찾는 조직이 없습니다</div>';
  };
  const close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); };
  const outside = e => { if (!box.contains(e.target)) close(); };
  btn.onclick = () => { if (!pop.hidden) return close(); draw(); pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); document.addEventListener('pointerdown', outside, true); const on = list.querySelector('.ot-row.on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
  list.onclick = e => {
    const t = e.target.closest('[data-tg],[data-pick]'); if (!t) return;
    if (t.dataset.tg != null && t.dataset.pick == null) { const id = t.dataset.tg; open.has(id) ? open.delete(id) : open.add(id); draw(); return; }
    sel.value = t.dataset.pick; close(); setCur(); sel.dispatchEvent(new Event('change', { bubbles: true }));
  };
  box.querySelector('.ot-q').oninput = e => { q = e.target.value.trim(); draw(); };
  box.querySelector('[data-all]').onclick = () => { open.clear(); ouRoots().forEach(r => open.add(r.id)); q = ''; box.querySelector('.ot-q').value = ''; draw(); };
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); btn.focus(); } });
  cnt = ouCounts(); setCur();
}
new MutationObserver(() => document.querySelectorAll('select[data-outree]:not([data-otm])').forEach(ouTreeMount)).observe(document.documentElement, { childList: true, subtree: true });
