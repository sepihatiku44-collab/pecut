-- Papan skor untuk game Speed. Sudah dijalankan dalam projek Supabase sebagai migrasi speed_papan_skor.
-- Projek itu dikongsi dengan game lain, jadi semua nama di sini bermula dengan speed_.
create table public.speed_skor (
  id uuid primary key default gen_random_uuid(),
  kunci bytea not null unique,
  nama text not null check (char_length(nama) between 1 and 12),
  skor integer not null check (skor between 1 and 5000000),
  kereta text not null check (char_length(kereta) <= 20),
  dicipta timestamptz not null default now(),
  dicapai timestamptz not null default now()
);
comment on table public.speed_skor is 'Game Speed: rekod terbaik setiap pemain. kunci = sha256 rahsia dalam pelayar pemain. Hanya boleh dicapai melalui fungsi speed_*.';
create index speed_skor_susunan on public.speed_skor (skor desc, dicapai);
create index speed_skor_dicipta on public.speed_skor (dicipta);
alter table public.speed_skor enable row level security;
revoke all on public.speed_skor from anon, authenticated;

create function public.speed_hantar(p_kunci uuid, p_nama text, p_skor integer, p_kereta text)
returns table (id uuid, kedudukan bigint)
language plpgsql security definer set search_path = ''
as $$
declare
  v_kunci bytea := sha256(convert_to(p_kunci::text, 'UTF8'));
  v_nama text := left(btrim(regexp_replace(regexp_replace(coalesce(p_nama, ''), '[^[:alnum:] ._-]', '', 'g'), '\s+', ' ', 'g')), 12);
  v public.speed_skor;
begin
  if p_kunci is null or v_nama = '' or p_skor is null or p_skor not between 1 and 5000000 then
    raise exception 'data tidak sah' using errcode = '22023';
  end if;
  if not exists (select 1 from public.speed_skor s where s.kunci = v_kunci)
     and (select count(*) from public.speed_skor s where s.dicipta > now() - interval '1 minute') >= 60 then
    raise exception 'terlalu banyak pemain baharu, cuba sebentar lagi' using errcode = '54000';
  end if;
  insert into public.speed_skor as s (kunci, nama, skor, kereta)
  values (v_kunci, v_nama, p_skor, left(coalesce(p_kereta, ''), 20))
  on conflict (kunci) do update set
    nama = excluded.nama,
    kereta = case when excluded.skor > s.skor then excluded.kereta else s.kereta end,
    dicapai = case when excluded.skor > s.skor then now() else s.dicapai end,
    skor = greatest(s.skor, excluded.skor)
  returning s.* into v;
  return query select v.id, 1 + (select count(*) from public.speed_skor s where s.skor > v.skor or (s.skor = v.skor and s.dicapai < v.dicapai));
end $$;

create function public.speed_teratas(p_had integer default 20)
returns table (id uuid, nama text, skor integer, kereta text)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.nama, s.skor, s.kereta from public.speed_skor s
  order by s.skor desc, s.dicapai limit least(greatest(coalesce(p_had, 20), 1), 50)
$$;

revoke all on function public.speed_hantar(uuid, text, integer, text) from public;
revoke all on function public.speed_teratas(integer) from public;
grant execute on function public.speed_hantar(uuid, text, integer, text) to anon, authenticated;
grant execute on function public.speed_teratas(integer) to anon, authenticated;
