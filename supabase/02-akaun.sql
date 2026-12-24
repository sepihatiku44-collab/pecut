-- Kemajuan setiap akaun. Pemilik sahaja boleh membacanya.
create table public.speed_simpanan (
  pengguna uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 20000),
  versi integer not null default 1,
  dikemas timestamptz not null default now()
);
comment on table public.speed_simpanan is 'Kemajuan setiap akaun. Pemilik sahaja boleh membacanya; tulisan melalui speed_simpan.';
alter table public.speed_simpanan enable row level security;
revoke all on public.speed_simpanan from anon, authenticated;
grant select on public.speed_simpanan to authenticated;
create policy "baca simpanan sendiri" on public.speed_simpanan for select to authenticated using ((select auth.uid()) = pengguna);

-- Tulis hanya jika versi yang dilihat masih terkini. Pulangkan versi baharu, atau 0 jika telefon lain menulis dahulu.
create function public.speed_simpan(p_versi integer, p_data jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare v integer; u uuid := auth.uid();
begin
  if u is null then raise exception 'perlu_log_masuk' using errcode = '42501'; end if;
  if p_versi = 0 then
    insert into public.speed_simpanan (pengguna, data) values (u, p_data) on conflict do nothing returning versi into v;
  else
    update public.speed_simpanan s set data = p_data, versi = s.versi + 1, dikemas = now() where s.pengguna = u and s.versi = p_versi returning s.versi into v;
  end if;
  return coalesce(v, 0);
end $$;

-- Padam akaun sendiri bersama simpanan dan rekod papan skornya.
create function public.speed_padam_akaun() returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); k text;
begin
  if u is null then raise exception 'perlu_log_masuk' using errcode = '42501'; end if;
  select data #>> '{papan,kunci}' into k from public.speed_simpanan where pengguna = u;
  if k is not null then delete from public.speed_skor where kunci = sha256(convert_to(k, 'UTF8')); end if;
  delete from auth.users where id = u;
end $$;
revoke all on function public.speed_simpan(integer, jsonb), public.speed_padam_akaun() from public, anon, authenticated;
grant execute on function public.speed_simpan(integer, jsonb), public.speed_padam_akaun() to authenticated;
