-- 고객사 포털(stcp) 연동 끄기 — 자동 수집 트리거와 고객사 접속만 멈춥니다. 리포트 · 요청 자료는 지우지 않습니다.
-- Designed & Developed by Rat Rae Choi
drop trigger if exists cp_cases_trg on public.user_data;
update public.cp_links set active = false;
update public.program_registry set visible = false where code = 'stcp';
