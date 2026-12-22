-- JingleBox MVP test. Run in Supabase SQL Editor, in a NEW test project.
create table if not exists public.mvp_admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table if not exists public.mvp_matches(id text primary key check(id ~ '^[A-Za-z0-9_-]{3,60}$'), home text not null, away text not null, match_date text, prize text, sponsor text, logo text, players jsonb not null, open boolean not null default false, created_at timestamptz default now());
create table if not exists public.mvp_votes(match_id text not null references public.mvp_matches(id), voter_token text not null, player_id text not null, created_at timestamptz default now(), primary key(match_id,voter_token));
alter table public.mvp_admins enable row level security;
alter table public.mvp_matches enable row level security;
alter table public.mvp_votes enable row level security;
revoke all on public.mvp_admins,public.mvp_matches,public.mvp_votes from anon,authenticated;
-- Public read of matches exposes only match details and players, not votes or admin accounts.
grant select on public.mvp_matches to anon,authenticated;
create policy "read match information" on public.mvp_matches for select to anon,authenticated using(true);
create or replace function public.mvp_is_admin() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.mvp_admins a where a.user_id=(select auth.uid()))$$;
create or replace function public.mvp_create(p_id text,p_home text,p_away text,p_date text,p_prize text,p_sponsor text,p_logo text,p_players jsonb) returns void language plpgsql security definer set search_path='' as $$begin
 if not public.mvp_is_admin() then raise exception 'Geen beheerder';end if;
 if p_id !~ '^[A-Za-z0-9_-]{3,60}$' or jsonb_typeof(p_players) <> 'array' or jsonb_array_length(p_players) not between 1 and 200 then raise exception 'Ongeldige wedstrijd';end if;
 insert into public.mvp_matches(id,home,away,match_date,prize,sponsor,logo,players) values(p_id,left(p_home,120),left(p_away,120),left(p_date,40),left(p_prize,160),left(p_sponsor,120),left(p_logo,700000),p_players);
end$$;
create or replace function public.mvp_set_open(p_id text,p_open boolean) returns void language plpgsql security definer set search_path='' as $$begin
 if not public.mvp_is_admin() then raise exception 'Geen beheerder';end if;
 update public.mvp_matches set open=p_open where id=p_id;
 if not found then raise exception 'Wedstrijd niet gevonden';end if;
end$$;
create or replace function public.mvp_cast_vote(p_id text,p_token text,p_player text) returns text language plpgsql security definer set search_path='' as $$declare m public.mvp_matches%rowtype;begin
 select * into m from public.mvp_matches where id=p_id;
 if not found or not m.open then raise exception 'Stemming niet geopend';end if;
 if p_token !~ '^[a-f0-9]{64}$' then raise exception 'Ongeldige stemcode';end if;
 if not exists(select 1 from jsonb_array_elements(m.players) p where p->>'id'=p_player) then raise exception 'Ongeldige speler';end if;
 insert into public.mvp_votes(match_id,voter_token,player_id) values(p_id,p_token,p_player);
 return 'Stem geregistreerd';
exception when unique_violation then raise exception 'Met deze browser is al gestemd';end$$;
create or replace function public.mvp_results(p_id text) returns jsonb language plpgsql security definer set search_path='' as $$declare r jsonb;begin
 if not public.mvp_is_admin() then raise exception 'Geen beheerder';end if;
 select coalesce(jsonb_agg(jsonb_build_object('player_id',player_id,'votes',n)),'[]'::jsonb) into r from (select player_id,count(*) n from public.mvp_votes where match_id=p_id group by player_id) x;
 return r;
end$$;
revoke all on function public.mvp_is_admin(),public.mvp_create(text,text,text,text,text,text,text,jsonb),public.mvp_set_open(text,boolean),public.mvp_cast_vote(text,text,text),public.mvp_results(text) from public,anon,authenticated;
grant execute on function public.mvp_is_admin(),public.mvp_create(text,text,text,text,text,text,text,jsonb),public.mvp_set_open(text,boolean),public.mvp_results(text) to authenticated;
grant execute on function public.mvp_cast_vote(text,text,text) to anon,authenticated;
-- AFTER creating an email/password user in Supabase Auth, replace UUID and run once:
-- insert into public.mvp_admins(user_id) values ('YOUR-AUTH-USER-UUID');
