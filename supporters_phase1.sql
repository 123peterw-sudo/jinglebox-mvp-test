-- JingleBox Supporters Challenge FASE 1 - uitsluitend testproject.
-- De bestaande MVP-tabellen en stemmen blijven ongewijzigd.
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.mvp_supporter_entries (
  match_id text not null references public.mvp_matches(id),
  voter_token text not null,
  entry_code text not null unique,
  created_at timestamptz not null default now(),
  primary key(match_id,voter_token)
);
alter table public.mvp_supporter_entries enable row level security;
revoke all on public.mvp_supporter_entries from public,anon,authenticated;

create or replace function public.mvp_join_supporters(p_id text,p_token text)
returns text language plpgsql security definer set search_path=''
as $$
declare v_code text; v_open boolean;
begin
  if p_id !~ '^[A-Za-z0-9_-]{3,60}$' or p_token !~ '^[a-f0-9]{64}$' then
    raise exception 'Ongeldige wedstrijd of stemcode';
  end if;
  select open into v_open from public.mvp_matches where id=p_id;
  if v_open is distinct from true then raise exception 'Deelnemen is gesloten'; end if;
  if not exists (select 1 from public.mvp_votes where match_id=p_id and voter_token=p_token) then
    raise exception 'Breng eerst je MVP-stem uit in deze browser';
  end if;
  select entry_code into v_code from public.mvp_supporter_entries
    where match_id=p_id and voter_token=p_token;
  if v_code is not null then return v_code; end if;
  -- Random nummer, niet oplopend: andere deelnemers kunnen de deelnamevolgorde niet afleiden.
  for i in 1..5 loop
    v_code := 'SC-' || upper(encode(extensions.gen_random_bytes(6),'hex'));
    begin
      insert into public.mvp_supporter_entries(match_id,voter_token,entry_code)
      values(p_id,p_token,v_code);
      return v_code;
    exception when unique_violation then
      select entry_code into v_code from public.mvp_supporter_entries
       where match_id=p_id and voter_token=p_token;
      if v_code is not null then return v_code; end if;
    end;
  end loop;
  raise exception 'Deelnamenummer kon niet worden aangemaakt';
end$$;
revoke all on function public.mvp_join_supporters(text,text) from public,anon,authenticated;
grant execute on function public.mvp_join_supporters(text,text) to anon,authenticated;

-- Beheerderscontrole van aantal deelnemers; geen namen of e-mails opgeslagen.
create or replace function public.mvp_supporter_count(p_id text)
returns integer language plpgsql security definer set search_path=''
as $$
begin
 if not public.mvp_is_admin() then raise exception 'Geen beheerder';end if;
 return (select count(*)::integer from public.mvp_supporter_entries where match_id=p_id);
end$$;
revoke all on function public.mvp_supporter_count(text) from public,anon,authenticated;
grant execute on function public.mvp_supporter_count(text) to authenticated;
