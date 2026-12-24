-- Game Speed: papan skor, tiket bertanda tangan, tapisan nama, cabaran harian.
-- Fungsi baharu tidak terbuka kepada umum melainkan dibenarkan dengan jelas.
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

create table public.speed_skor (
  id uuid primary key default gen_random_uuid(),
  kunci bytea not null unique,
  nama text not null check (char_length(nama) between 1 and 12),
  skor integer check (skor between 1 and 5000000),
  kereta text not null check (char_length(kereta) <= 20),
  dicipta timestamptz not null default now(),
  dicapai timestamptz not null default now(),
  dihantar timestamptz not null default now()
);
comment on table public.speed_skor is 'Rekod terbaik setiap pemain. kunci = sha256 rahsia dalam pelayar pemain. Hanya boleh dicapai melalui fungsi speed_*.';
create index speed_skor_susunan on public.speed_skor (skor desc, dicapai);
create index speed_skor_dicipta on public.speed_skor (dicipta);

create table public.speed_harian (
  hari date not null,
  pemain uuid not null references public.speed_skor(id) on delete cascade,
  skor integer not null check (skor between 1 and 5000000),
  dicapai timestamptz not null default now(),
  primary key (hari, pemain)
);
create index speed_harian_susunan on public.speed_harian (hari, skor desc, dicapai);
create index speed_harian_pemain on public.speed_harian (pemain);

create table public.speed_rahsia (satu boolean primary key default true check (satu), kunci bytea not null);
comment on table public.speed_rahsia is 'Kunci tanda tangan tiket. Jangan kongsi.';
insert into public.speed_rahsia (kunci) values (sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')));

create table public.speed_larangan (kata text primary key check (kata ~ '^[a-z]{3,12}$'), penuh boolean not null default false);
comment on table public.speed_larangan is 'Perkataan yang tidak dibenarkan dalam nickname. penuh = hanya jika seluruh satu perkataan.';
-- Senarai perkataan tidak disimpan di sini. Tambah dalam Table Editor, huruf kecil sahaja:
-- insert into public.speed_larangan (kata, penuh) values ('contoh', true);

alter table public.speed_skor enable row level security;
alter table public.speed_harian enable row level security;
alter table public.speed_rahsia enable row level security;
alter table public.speed_larangan enable row level security;
revoke all on public.speed_skor, public.speed_harian, public.speed_rahsia, public.speed_larangan from anon, authenticated;

create function public.speed_tanda(p_masa bigint) returns text
language sql stable security definer set search_path = '' as $$
  select left(encode(sha256(kunci || sha256(kunci || convert_to(p_masa::text, 'UTF8'))), 'hex'), 32) from public.speed_rahsia
$$;
create function public.speed_nama_bersih(p_nama text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v text := btrim(left(btrim(regexp_replace(regexp_replace(coalesce(p_nama, ''), '[^[:alnum:] ._-]', '', 'g'), '\s+', ' ', 'g')), 12));
  k text := translate(lower(v), '013457@$', 'oieastas');
  rapat text := regexp_replace(k, '[^a-z]', '', 'g');
begin
  if v = '' then raise exception 'data_tidak_sah' using errcode = '22023'; end if;
  if exists (
    select 1 from public.speed_larangan l
    where case when l.penuh then rapat = l.kata or l.kata = any (regexp_split_to_array(k, '[^a-z]+')) else strpos(rapat, l.kata) > 0 end
  ) then raise exception 'nama_ditolak' using errcode = '22023'; end if;
  return v;
end $$;
create function public.speed_mula() returns text
language sql volatile security definer set search_path = '' as $$
  select m::text || '.' || public.speed_tanda(m) from (select floor(extract(epoch from clock_timestamp()))::bigint as m) q
$$;
create function public.speed_rekod(
  p_kunci uuid, p_nama text, p_tiket text, p_skor integer, p_kereta text, p_masa real, p_jarak real,
  p_nyaris integer, p_rempuh integer, p_syiling integer, p_hari date default null)
returns table (id uuid, kedudukan bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_kunci bytea := sha256(convert_to(p_kunci::text, 'UTF8'));
  v_nama text;
  v_mula bigint;
  v_kini timestamptz := clock_timestamp();
  v_hari date := (v_kini at time zone 'Asia/Kuala_Lumpur')::date;
  v public.speed_skor;
  h public.speed_harian;
begin
  if num_nulls(p_kunci, p_tiket, p_skor, p_masa, p_jarak, p_nyaris, p_rempuh, p_syiling) > 0
     or p_skor not between 1 and 5000000 or not (p_masa between 1 and 21600) or not (p_jarak between 1 and 2800000)
     or least(p_nyaris, p_rempuh, p_syiling) < 0 or greatest(p_nyaris, p_rempuh, p_syiling) > 1000000 then
    raise exception 'data_tidak_sah' using errcode = '22023';
  end if;
  if p_tiket !~ '^[0-9]{10}\.[0-9a-f]{32}$' then raise exception 'tiket_tidak_sah' using errcode = '22023'; end if;
  v_mula := split_part(p_tiket, '.', 1)::bigint;
  if split_part(p_tiket, '.', 2) <> public.speed_tanda(v_mula) or extract(epoch from v_kini) - v_mula > 172800 then
    raise exception 'tiket_tidak_sah' using errcode = '22023';
  end if;
  if p_masa > extract(epoch from v_kini) - v_mula + 3
     or p_jarak > p_masa * 126 + 60
     or p_nyaris > p_masa * 1.3 + 5
     or p_rempuh > p_masa * 5 + 10
     or p_syiling > p_masa * 40 + 600
     or p_skor > p_jarak * 6 + 50.0 * p_nyaris * (p_nyaris + 5) + 1500.0 * p_rempuh + 10.0 * p_syiling + 5000.0 * floor(p_jarak / 4900) + 2000.0 * floor(p_jarak / 2200) + 1000 then
    raise exception 'skor_mustahil' using errcode = '22023';
  end if;
  if p_hari is not null and p_hari <> v_hari and p_hari <> ((v_kini - interval '1 hour') at time zone 'Asia/Kuala_Lumpur')::date then
    raise exception 'hari_tamat' using errcode = '22023';
  end if;
  v_nama := public.speed_nama_bersih(p_nama);
  select * into v from public.speed_skor s where s.kunci = v_kunci for update;
  if found then
    if v.dihantar > v_kini - interval '3 seconds' then raise exception 'terlalu_kerap' using errcode = '54000'; end if;
  elsif (select count(*) from public.speed_skor s where s.dicipta > v_kini - interval '1 minute') >= 60 then
    raise exception 'terlalu_kerap' using errcode = '54000';
  end if;
  insert into public.speed_skor as s (kunci, nama, skor, kereta, dihantar)
  values (v_kunci, v_nama, case when p_hari is null then p_skor end, left(regexp_replace(coalesce(p_kereta, ''), '[^[:alnum:] ]', '', 'g'), 20), v_kini)
  on conflict (kunci) do update set
    nama = excluded.nama,
    dihantar = excluded.dihantar,
    kereta = case when excluded.skor > coalesce(s.skor, 0) then excluded.kereta else s.kereta end,
    dicapai = case when excluded.skor > coalesce(s.skor, 0) then v_kini else s.dicapai end,
    skor = greatest(s.skor, excluded.skor)
  returning s.* into v;
  if p_hari is null then
    return query select v.id, 1 + (select count(*) from public.speed_skor s where s.skor > v.skor or (s.skor = v.skor and s.dicapai < v.dicapai));
  else
    delete from public.speed_harian d where d.hari < v_hari - 30;
    insert into public.speed_harian as d (hari, pemain, skor, dicapai) values (p_hari, v.id, p_skor, v_kini)
    on conflict (hari, pemain) do update set
      dicapai = case when excluded.skor > d.skor then excluded.dicapai else d.dicapai end,
      skor = greatest(d.skor, excluded.skor)
    returning d.* into h;
    return query select v.id, 1 + (select count(*) from public.speed_harian d where d.hari = h.hari and (d.skor > h.skor or (d.skor = h.skor and d.dicapai < h.dicapai)));
  end if;
end $$;
create function public.speed_tukar_nama(p_kunci uuid, p_nama text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_nama text := public.speed_nama_bersih(p_nama);
begin
  update public.speed_skor s set nama = v_nama where s.kunci = sha256(convert_to(p_kunci::text, 'UTF8'));
  return v_nama;
end $$;
create function public.speed_teratas_harian(p_had integer default 20)
returns table (id uuid, nama text, skor integer)
language sql stable security definer set search_path = '' as $$
  select s.id, s.nama, d.skor from public.speed_harian d join public.speed_skor s on s.id = d.pemain
  where d.hari = (now() at time zone 'Asia/Kuala_Lumpur')::date
  order by d.skor desc, d.dicapai limit least(greatest(coalesce(p_had, 20), 1), 50)
$$;
create function public.speed_teratas(p_had integer default 20)
returns table (id uuid, nama text, skor integer, kereta text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.nama, s.skor, s.kereta from public.speed_skor s where s.skor is not null
  order by s.skor desc, s.dicapai limit least(greatest(coalesce(p_had, 20), 1), 50)
$$;
revoke all on function public.speed_tanda(bigint), public.speed_nama_bersih(text), public.speed_mula(), public.speed_tukar_nama(uuid, text), public.speed_teratas_harian(integer), public.speed_teratas(integer),
  public.speed_rekod(uuid, text, text, integer, text, real, real, integer, integer, integer, date) from public, anon, authenticated;
grant execute on function public.speed_mula(), public.speed_tukar_nama(uuid, text), public.speed_teratas_harian(integer), public.speed_teratas(integer),
  public.speed_rekod(uuid, text, text, integer, text, real, real, integer, integer, integer, date) to anon, authenticated;
