-- =====================================================================
--  S-Tec Client Portal & Monthly Service Report(고객사 포털·월간 서비스 리포트) — 통합 로그인 서버 작업
--  Designed & Developed by Rat Rae Choi
--
--  ● 어디에 실행하나요?  통합 로그인 Supabase 프로젝트(mnsuebexlzhvomxhrear) → SQL Editor → 이 파일 전체 붙여넣기 → Run
--  ● 무엇을 하나요?
--    1) 통합관리 시스템 「프로그램 등록부」(program_registry)에 고객사 포털(stcp)을 「성과 관리 시스템」 다음 카드로 등록
--    2) cp_records  월간 리포트 · 사업장 설정 — 관리범위(조직별 수정/보기) 안에서만 읽고 씀. 공개본(pub)은 cp_publish 로만 바뀜
--    3) cp_links    고객사 담당자 접속 권한(주소 + 확인번호 6자리) — 원문은 저장하지 않고 SHA-256 해시만, 기한 · 즉시 중지 · 10회 틀리면 30분 잠금
--    4) cp_inbox    고객사가 포털에서 직접 넣은 요청 · 만족도 · 열람 확인
--    5) cp_cases    고객 불만처리(stcr) · 법률 대응(stlr)에서 발생한 사안을 자동으로 모음(user_data 저장 순간 트리거)
--                   법률 대응은 사업장 · 날짜 · 분류만 모으고 검토 내용은 옮기지 않습니다
--    6) cp_open · cp_client_post  고객사 화면 전용 함수(로그인 없이) — 공개된 리포트의 공개본만 돌려줌
--  ● 고객사 담당자에게는 회사 로그인 계정을 만들지 않습니다. 계정이 있으면 다른 프로그램의 공용 함수까지 부를 수 있기 때문입니다.
--  ● 기존 자료는 지우지 않습니다. 다시 실행해도 안전합니다.
--  ● 되돌리기: server/supabase_stcp_rollback.sql (연동 트리거만 끕니다. 자료는 그대로)
-- =====================================================================
do $$
declare c record;
begin
  if to_regclass('public.program_registry') is not null then
    insert into public.program_registry (code, name, full_name, url, icon, color, sort, uses_access, version, note)
    values ('stcp', '고객사 포털·월간 서비스 리포트', 'S-Tec Client Portal & Monthly Service Report',
            'https://sadness500-boop.github.io/S-Tec-Client-Portal-Monthly-Service-Report/',
            'https://sadness500-boop.github.io/S-Tec-Client-Portal-Monthly-Service-Report/icons/icon-192.png', '#0E4C7A', 101, true, '1.0.1',
            '성과 · 안전 · 출입 · 불만 연동 월간 리포트 · 지사 승인 후 고객사 공개 · 고객사 요청 접수')
    on conflict (code) do update set name = excluded.name, url = excluded.url, icon = excluded.icon, full_name = excluded.full_name,
      color = excluded.color, note = excluded.note, uses_access = excluded.uses_access, version = excluded.version;
  end if;
  if to_regclass('public.app_access') is not null then
    for c in select conname from pg_constraint where conrelid = 'public.app_access'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%(app = ANY%'
    loop execute format('alter table public.app_access drop constraint %I', c.conname); end loop;
  end if;
end $$;

-- ---------------------------------------------------------------- 표
create table if not exists public.cp_records (
  id         text primary key,                  -- rep_사업장_2026-12 · cfg_사업장
  kind       text not null check (kind in ('rep','cfg')),
  site_key   text not null default '',
  site_name  text not null default '',
  ou         text not null default '',          -- 회사·조직 번호(O02 동부지사 …)
  ym         text not null default '',
  data       jsonb not null,                    -- 내부 작성본
  pub        jsonb,                             -- 고객사 공개본(공개 승인 때만 저장)
  pub_at     timestamptz,
  pub_by     text not null default '',
  rv         int not null default 0,
  owner      uuid not null default auth.uid(),
  updated_at timestamptz not null default now()
);
create index if not exists cp_records_ym_idx on public.cp_records (kind, ym);
create index if not exists cp_records_site_idx on public.cp_records (site_key, ym);

create table if not exists public.cp_links (
  id          uuid primary key default gen_random_uuid(),
  token_hash  text not null unique,
  pin_hash    text not null,
  company     text not null default '',
  label       text not null default '',         -- 고객사 담당자 이름 · 직책
  sites       jsonb not null default '[]'::jsonb, -- [{k:사업장키, n:이름, ou:조직}]
  expires_at  date,
  active      boolean not null default true,
  fails       int not null default 0,
  locked_until timestamptz,
  uses        int not null default 0,
  last_at     timestamptz,
  created_by  uuid not null default auth.uid(),
  by_name     text not null default '',
  created_at  timestamptz not null default now()
);
create table if not exists public.cp_access_log (
  id      bigserial primary key,
  link_id uuid references public.cp_links(id) on delete cascade,
  ev      text not null,                        -- open · fail · locked · expired · post
  ip      text not null default '',
  ua      text not null default '',
  at      timestamptz not null default now()
);
create index if not exists cp_access_log_idx on public.cp_access_log (link_id, at desc);
create table if not exists public.cp_inbox (
  id         text primary key,
  kind       text not null check (kind in ('req','sat','ack')),
  link_id    uuid,
  site_key   text not null default '',
  site_name  text not null default '',
  ou         text not null default '',
  who        text not null default '',
  d          date not null default ((now() at time zone 'Asia/Seoul')::date),
  data       jsonb not null,                    -- req {cat,title,body} · sat {ym,sc:[],memo} · ack {ym,rv}
  st         text not null default 'new',       -- new 접수 · prog 처리 중 · done 완료 · hold 보류
  reply      text not null default '',          -- 고객사에 보이는 답변
  done_d     date,
  to_stcr    boolean not null default false,    -- 고객 불만처리로 넘김
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cp_inbox_idx on public.cp_inbox (site_key, d);
create table if not exists public.cp_cases (
  id         text primary key,
  app        text not null check (app in ('stcr','stlr')),
  user_id    uuid,
  site_id    text not null default '',
  client     text not null default '',
  d          date,
  data       jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists cp_cases_d_idx on public.cp_cases (app, d);

alter table public.cp_records    enable row level security;
alter table public.cp_links      enable row level security;
alter table public.cp_access_log enable row level security;
alter table public.cp_inbox      enable row level security;
alter table public.cp_cases      enable row level security;
-- 표에 직접 접근하는 정책은 두지 않습니다. 아래 함수로만 읽고 씁니다.
revoke all on public.cp_records, public.cp_links, public.cp_access_log, public.cp_inbox, public.cp_cases from anon, authenticated;

-- ---------------------------------------------------------------- 권한 도우미
create or replace function public._cp_hash(p text) returns text language sql immutable as $$
  select encode(sha256(convert_to(coalesce(p, ''), 'UTF8')), 'hex')
$$;
-- 이 사람이 고객사 포털에서 이 조직을: 'edit' | 'view' | null  (제작자·관리자는 전체 · 조직 관리자는 맡은 조직 · 그 밖은 프로그램별 관리범위)
create or replace function public._cp_perm(p_ou text) returns text
language plpgsql stable security definer set search_path = public as $$
declare pr public.profiles; r text;
begin
  select * into pr from public.profiles where id = auth.uid();
  if not found or pr.status <> 'active' then return null; end if;
  if pr.role in ('owner','admin') then return 'edit'; end if;
  if to_regprocedure('public._roster_perm(text,text)') is null then return null; end if;
  execute 'select public._roster_perm($1, $2)' into r using 'stcp', coalesce(p_ou, '');
  return r;
end $$;
create or replace function public._cp_me() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(name, ''), email, '') from public.profiles where id = auth.uid()
$$;

-- ---------------------------------------------------------------- 리포트 저장 · 목록 · 공개
create or replace function public.cp_put(p_rows jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare r jsonb; n int := 0; skip int := 0; cur public.cp_records;
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다'; end if;
  if jsonb_typeof(p_rows) <> 'array' then raise exception '목록 형식이 아닙니다'; end if;
  if octet_length(p_rows::text) > 8000000 then raise exception '한 번에 올리는 자료가 너무 큽니다(8MB 초과)'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    select * into cur from public.cp_records where id = r->>'id';
    if public._cp_perm(r->>'ou') is distinct from 'edit' or (cur.id is not null and public._cp_perm(cur.ou) is distinct from 'edit') then skip := skip + 1; continue; end if;
    insert into public.cp_records (id, kind, site_key, site_name, ou, ym, data)
    values (r->>'id', r->>'kind', coalesce(r->>'site_key',''), left(coalesce(r->>'site_name',''),120), coalesce(r->>'ou',''), coalesce(r->>'ym',''), r->'data')
    on conflict (id) do update set site_name = excluded.site_name, ou = excluded.ou, data = excluded.data, updated_at = now()
      where coalesce(public.cp_records.data->>'at','') <= coalesce(excluded.data->>'at','');   -- 다른 기기에서 더 늦게 고친 내용은 덮지 않음
    n := n + 1;
  end loop;
  return json_build_object('ok', true, 'count', n, 'skip', skip);
end $$;

create or replace function public.cp_list(p_from text, p_to text)
returns table (id text, kind text, site_key text, site_name text, ou text, ym text, data jsonb, pub jsonb, pub_at timestamptz, pub_by text, rv int, perm text)
language sql stable security definer set search_path = public as $$
  select r.id, r.kind, r.site_key, r.site_name, r.ou, r.ym, r.data, r.pub, r.pub_at, r.pub_by, r.rv, p.perm
    from public.cp_records r cross join lateral (select public._cp_perm(r.ou) perm) p
   where (r.kind = 'cfg' or r.ym between p_from and p_to) and p.perm is not null
   order by r.ym desc limit 20000
$$;

create or replace function public.cp_delete(p_ids text[]) returns json
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.cp_records where id = any(p_ids) and pub is null and public._cp_perm(ou) = 'edit';   -- 공개한 리포트는 지우지 않음(공개 취소 후 가능)
  get diagnostics n = row_count; return json_build_object('ok', true, 'count', n);
end $$;

-- 공개: 작성본이 「승인」 상태여야 하고, 수정 권한이 있는 사람만
create or replace function public.cp_publish(p_id text, p_pub jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare r public.cp_records;
begin
  select * into r from public.cp_records where id = p_id for update;
  if not found or r.kind <> 'rep' then raise exception '리포트가 없습니다 — 먼저 저장하세요'; end if;
  if public._cp_perm(r.ou) is distinct from 'edit' then raise exception '이 사업장 리포트를 공개할 권한이 없습니다'; end if;
  if coalesce(r.data->>'st','') not in ('ok','pub') then raise exception '승인된 리포트만 공개할 수 있습니다'; end if;
  if p_pub is null or jsonb_typeof(p_pub) <> 'object' or p_pub ? 'internal' then raise exception '공개본 형식이 아닙니다'; end if;
  update public.cp_records set pub = p_pub, pub_at = now(), pub_by = public._cp_me(), rv = rv + 1, updated_at = now() where id = p_id returning * into r;
  return json_build_object('ok', true, 'rv', r.rv, 'pub_at', r.pub_at, 'pub_by', r.pub_by);
end $$;
create or replace function public.cp_unpublish(p_id text) returns json
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.cp_records set pub = null, pub_at = null, pub_by = '', updated_at = now() where id = p_id and public._cp_perm(ou) = 'edit';
  get diagnostics n = row_count; if n = 0 then raise exception '권한이 없거나 리포트가 없습니다'; end if;
  return json_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- 고객사 담당자 접속 권한
create or replace function public._cp_sites_ok(p_sites jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select jsonb_typeof(p_sites) = 'array' and jsonb_array_length(p_sites) between 1 and 50
     and not exists (select 1 from jsonb_array_elements(p_sites) s where public._cp_perm(s->>'ou') is distinct from 'edit' or coalesce(s->>'k','') = '')
$$;
create or replace function public.cp_link_create(p_company text, p_label text, p_sites jsonb, p_expires date) returns json
language plpgsql security definer set search_path = public as $$
declare tok text; pin text; nid uuid;
begin
  if not public._cp_sites_ok(p_sites) then raise exception '수정 권한이 있는 사업장만 묶을 수 있습니다'; end if;
  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  pin := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 7))::bit(28)::int % 1000000)::text, 6, '0');
  insert into public.cp_links (token_hash, pin_hash, company, label, sites, expires_at, by_name)
  values (public._cp_hash(tok), public._cp_hash(tok || ':' || pin), left(coalesce(p_company,''),80), left(ltrim(coalesce(p_label,''),'#'),60), p_sites, p_expires, public._cp_me()) returning id into nid;
  return json_build_object('ok', true, 'id', nid, 'token', tok, 'pin', pin);   -- 원문은 지금 한 번만 돌려줌
end $$;
create or replace function public.cp_link_list() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', l.id, 'company', l.company, 'label', l.label, 'sites', l.sites, 'expires_at', l.expires_at, 'active', l.active,
      'locked', coalesce(l.locked_until > now(), false), 'uses', l.uses, 'last_at', l.last_at, 'by', l.by_name, 'created_at', l.created_at,
      'log', (select coalesce(json_agg(json_build_object('ev', g.ev, 'ip', g.ip, 'ua', left(g.ua, 60), 'at', g.at) order by g.at desc), '[]'::json)
                from (select * from public.cp_access_log a where a.link_id = l.id order by a.at desc limit 20) g)) order by l.created_at desc), '[]'::json)
    from public.cp_links l
   where not exists (select 1 from jsonb_array_elements(l.sites) s where public._cp_perm(s->>'ou') is null)
$$;
create or replace function public.cp_link_set(p_id uuid, p_active boolean, p_expires date) returns json
language plpgsql security definer set search_path = public as $$
declare l public.cp_links;
begin
  select * into l from public.cp_links where id = p_id;
  if not found or not public._cp_sites_ok(l.sites) then raise exception '권한이 없습니다'; end if;
  update public.cp_links set active = p_active, expires_at = p_expires, fails = 0, locked_until = null where id = p_id;
  return json_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- 고객사 화면(로그인 없음 · 주소 토큰 + 확인번호)
create or replace function public._cp_link(p_token text, p_pin text, p_ev text) returns public.cp_links
language plpgsql security definer set search_path = public as $$
declare l public.cp_links; h json; ip text := ''; ua text := '';
begin
  begin h := nullif(current_setting('request.headers', true), '')::json;
    ip := left(coalesce(split_part(h->>'x-forwarded-for', ',', 1), ''), 60); ua := left(coalesce(h->>'user-agent', ''), 200); exception when others then null; end;
  select * into l from public.cp_links where token_hash = public._cp_hash(p_token) for update;
  if not found then return null; end if;
  if l.locked_until > now() then insert into public.cp_access_log(link_id, ev, ip, ua) values (l.id, 'locked', ip, ua); l.label := '#locked'; return l; end if;
  if not l.active or (l.expires_at is not null and l.expires_at < (now() at time zone 'Asia/Seoul')::date) then
    insert into public.cp_access_log(link_id, ev, ip, ua) values (l.id, 'expired', ip, ua); l.label := '#expired'; return l; end if;
  if l.pin_hash <> public._cp_hash(p_token || ':' || coalesce(p_pin, '')) then
    update public.cp_links set fails = case when fails + 1 >= 10 then 0 else fails + 1 end,
      locked_until = case when fails + 1 >= 10 then now() + interval '30 minutes' else null end where id = l.id;
    insert into public.cp_access_log(link_id, ev, ip, ua) values (l.id, 'fail', ip, ua); l.label := '#fail'; return l;
  end if;
  update public.cp_links set fails = 0, locked_until = null, uses = uses + (p_ev = 'open')::int, last_at = now() where id = l.id;
  insert into public.cp_access_log(link_id, ev, ip, ua) values (l.id, p_ev, ip, ua);
  return l;
end $$;
create or replace function public.cp_open(p_token text, p_pin text) returns json
language plpgsql security definer set search_path = public as $$
declare l public.cp_links; ks text[];
begin
  l := public._cp_link(p_token, p_pin, 'open');
  if l.id is null then return json_build_object('ok', false, 'reason', 'none'); end if;
  if l.label like '#%' then return json_build_object('ok', false, 'reason', substr(l.label, 2)); end if;
  select array_agg(s->>'k') into ks from jsonb_array_elements(l.sites) s;
  return json_build_object('ok', true, 'company', l.company, 'label', l.label, 'expires_at', l.expires_at,
    'sites', (select json_agg(json_build_object('k', s->>'k', 'n', s->>'n')) from jsonb_array_elements(l.sites) s),
    'reports', coalesce((select json_agg(json_build_object('site', r.site_key, 'ym', r.ym, 'rv', r.rv, 'pub_at', r.pub_at, 'pub', r.pub) order by r.ym desc)
                 from (select * from public.cp_records where kind = 'rep' and pub is not null and site_key = any(ks) order by ym desc limit 200) r), '[]'::json),
    'inbox', coalesce((select json_agg(json_build_object('id', i.id, 'kind', i.kind, 'site', i.site_key, 'd', i.d, 'data', i.data, 'st', i.st, 'reply', i.reply, 'done_d', i.done_d, 'who', i.who) order by i.created_at desc)
                 from (select * from public.cp_inbox where site_key = any(ks) order by created_at desc limit 300) i), '[]'::json));
end $$;
create or replace function public.cp_client_post(p_token text, p_pin text, p_kind text, p_site text, p_data jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare l public.cp_links; s jsonb; nid text; dt jsonb;
begin
  l := public._cp_link(p_token, p_pin, 'post');
  if l.id is null or l.label like '#%' then return json_build_object('ok', false, 'reason', coalesce(substr(l.label, 2), 'none')); end if;
  select x into s from jsonb_array_elements(l.sites) x where x->>'k' = p_site;
  if s is null or p_kind not in ('req','sat','ack') or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 20000 then return json_build_object('ok', false, 'reason', 'bad'); end if;
  if (select count(*) from public.cp_inbox where link_id = l.id and created_at > now() - interval '1 day') >= 60 then return json_build_object('ok', false, 'reason', 'many'); end if;
  dt := case p_kind when 'req' then jsonb_build_object('cat', left(coalesce(p_data->>'cat',''),20), 'title', left(coalesce(p_data->>'title',''),120), 'body', left(coalesce(p_data->>'body',''),4000))
                    when 'sat' then jsonb_build_object('ym', left(coalesce(p_data->>'ym',''),7), 'sc', case when jsonb_typeof(p_data->'sc') = 'array' then p_data->'sc' else '[]'::jsonb end, 'memo', left(coalesce(p_data->>'memo',''),2000))
                    else jsonb_build_object('ym', left(coalesce(p_data->>'ym',''),7), 'rv', coalesce(p_data->>'rv','')) end;
  if p_kind = 'req' and dt->>'title' = '' then return json_build_object('ok', false, 'reason', 'bad'); end if;
  nid := case when p_kind = 'req' then 'req_' || replace(gen_random_uuid()::text, '-', '') else p_kind || '_' || l.id || '_' || p_site || '_' || (dt->>'ym') end;   -- 만족도 · 열람 확인은 월마다 한 건
  insert into public.cp_inbox (id, kind, link_id, site_key, site_name, ou, who, data)
  values (nid, p_kind, l.id, p_site, coalesce(s->>'n',''), coalesce(s->>'ou',''), l.label, dt)
  on conflict (id) do update set data = excluded.data, updated_at = now();
  return json_build_object('ok', true, 'id', nid);
end $$;

-- 담당자 화면: 접수 목록 · 처리
create or replace function public.cp_inbox_list(p_from date) returns setof public.cp_inbox
language sql stable security definer set search_path = public as $$
  select i.* from public.cp_inbox i where (i.d >= p_from or i.st in ('new','prog')) and public._cp_perm(i.ou) is not null order by i.created_at desc limit 5000
$$;
create or replace function public.cp_inbox_set(p_id text, p_st text, p_reply text, p_done date, p_to_stcr boolean) returns json
language plpgsql security definer set search_path = public as $$
declare i public.cp_inbox;
begin
  select * into i from public.cp_inbox where id = p_id;
  if not found or public._cp_perm(i.ou) is distinct from 'edit' then raise exception '권한이 없습니다'; end if;
  if p_st not in ('new','prog','done','hold') then raise exception '상태가 올바르지 않습니다'; end if;
  update public.cp_inbox set st = p_st, reply = left(coalesce(p_reply,''),2000), done_d = p_done, to_stcr = coalesce(p_to_stcr, to_stcr), updated_at = now() where id = p_id;
  return json_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- 고객 불만처리 · 법률 대응 → 자동 수집
create or replace function public._cp_date(p text) returns date language plpgsql immutable as $$
declare m text[];
begin
  m := regexp_match(coalesce(p, ''), '(20\d\d)\D{1,3}(\d{1,2})\D{1,3}(\d{1,2})'); if m is null then return null; end if;
  return make_date(m[1]::int, m[2]::int, m[3]::int);
exception when others then return null; end $$;
create or replace function public._cp_take(p_user uuid, p_k text, p_v jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare a text; h jsonb; f jsonb; n int := 0; v_d date;
begin
  a := case p_k when 'stcr_hist' then 'stcr' when 'stlr_hist' then 'stlr' end;
  if a is null or jsonb_typeof(p_v) <> 'array' then return 0; end if;
  for h in select * from jsonb_array_elements(p_v) loop
    f := coalesce(h->'f', '{}'::jsonb); v_d := coalesce(public._cp_date(f->>'recvDate'), public._cp_date(h->>'at'));
    insert into public.cp_cases (id, app, user_id, site_id, client, d, data)
    values (a || '_' || md5(coalesce(p_user::text,'') || '|' || coalesce(h->>'client','') || '|' || coalesce(f->>'recvDate', h->>'at', '') || '|' || coalesce(f->>'occur','') || '|' || coalesce((h->'names')::text,'')),
            a, p_user, coalesce(h->>'siteId',''), left(coalesce(h->>'client',''),120), v_d,
            case when a = 'stcr' then jsonb_build_object('names', h->'names', 'occur', f->>'occur', 'channel', f->>'channel', 'content', left(f->>'content',3000), 'demand', left(f->>'demand',2000), 'portalId', f->>'portalId')
                 else jsonb_build_object('n', coalesce(jsonb_array_length(case when jsonb_typeof(h->'names') = 'array' then h->'names' end), 1)) end)
    on conflict (id) do update set data = excluded.data, d = excluded.d;
    n := n + 1;
  end loop;
  return n;
end $$;
create or replace function public._cp_cases_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin perform public._cp_take(new.user_id, new.k, new.v); exception when others then null; end;   -- 수집이 실패해도 원래 저장은 막지 않음
  return new;
end $$;
drop trigger if exists cp_cases_trg on public.user_data;
create trigger cp_cases_trg after insert or update of v on public.user_data
  for each row when (new.k in ('stcr_hist','stlr_hist')) execute function public._cp_cases_trg();
select sum(public._cp_take(user_id, k, v)) as 처음_수집 from public.user_data where k in ('stcr_hist','stlr_hist');

-- 제작자·관리자 전체 · 그 밖은 자기가 작성한 것 + 관리범위 안 사업장(이름이 같은 곳)
create or replace function public.cp_case_list(p_from date, p_to date)
returns table (id text, app text, site_id text, client text, d date, data jsonb)
language plpgsql stable security definer set search_path = public as $$
declare pr public.profiles; all_ok boolean;
begin
  select * into pr from public.profiles where profiles.id = auth.uid();
  if not found or pr.status <> 'active' then return; end if;
  all_ok := pr.role in ('owner','admin');
  return query select c.id, c.app, c.site_id, c.client, c.d, c.data from public.cp_cases c
    where c.d between p_from and p_to and (all_ok or c.user_id = auth.uid()
      or exists (select 1 from public.cp_records r where r.site_name = c.client and public._cp_perm(r.ou) is not null))
    order by c.d limit 20000;
end $$;

-- ---------------------------------------------------------------- 실행 권한
do $$
declare f text;
begin
  foreach f in array array['_cp_hash(text)','_cp_perm(text)','_cp_me()','_cp_sites_ok(jsonb)','_cp_link(text,text,text)','_cp_date(text)','_cp_take(uuid,text,jsonb)','_cp_cases_trg()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; end loop;
  foreach f in array array['cp_put(jsonb)','cp_list(text,text)','cp_delete(text[])','cp_publish(text,jsonb)','cp_unpublish(text)','cp_link_create(text,text,jsonb,date)','cp_link_list()',
    'cp_link_set(uuid,boolean,date)','cp_inbox_list(date)','cp_inbox_set(text,text,text,date,boolean)','cp_case_list(date,date)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated'; end loop;
  foreach f in array array['cp_open(text,text)','cp_client_post(text,text,text,text,jsonb)'] loop
    execute 'revoke all on function public.' || f || ' from public'; execute 'grant execute on function public.' || f || ' to anon, authenticated'; end loop;
end $$;

-- 확인: stcp 한 줄이 보이면 완료
select code, name, sort from public.program_registry where code = 'stcp';
