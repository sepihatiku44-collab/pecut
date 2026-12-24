-- Untuk pembangun sahaja, dijalankan dalam SQL Editor: select public.speed_dev_reset('email pemain');
-- Memberi password sementara dan melog keluar pemain dari semua telefon. Tidak boleh dipanggil dari game.
create function public.speed_dev_reset(p_email text) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  u uuid;
  huruf constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  b bytea := extensions.gen_random_bytes(12);
  baharu text := '';
begin
  select id into u from auth.users where lower(email) = lower(btrim(p_email));
  if u is null then raise exception 'Tiada akaun dengan email itu'; end if;
  for i in 0..11 loop
    baharu := baharu || substr(huruf, 1 + get_byte(b, i) % length(huruf), 1) || case when i in (3, 7) then '-' else '' end;
  end loop;
  update auth.users set encrypted_password = extensions.crypt(baharu, extensions.gen_salt('bf', 10)), updated_at = now() where id = u;
  delete from auth.sessions where user_id = u;
  return baharu;
end $$;
revoke all on function public.speed_dev_reset(text) from public, anon, authenticated;
