-- Satu proyek untuk satu pasangan. Aman dijalankan ulang tanpa mengosongkan ruang.
begin;

create table if not exists public.refleksi_ruang (
  id smallint primary key check (id = 1),
  revisi bigint not null default 0 check (revisi >= 0),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  diperbarui timestamptz not null default now()
);
create table if not exists public.refleksi_cadangan (
  revisi bigint primary key,
  data jsonb not null,
  dibuat timestamptz not null default now()
);

alter table public.refleksi_ruang enable row level security;
alter table public.refleksi_cadangan enable row level security;
revoke all on public.refleksi_ruang, public.refleksi_cadangan from public, anon, authenticated, service_role;
grant select, update (data, revisi) on public.refleksi_ruang to service_role;
grant insert on public.refleksi_cadangan to service_role;

insert into public.refleksi_ruang (id) values (1) on conflict (id) do nothing;

-- Salinan dan reset berada dalam transaksi yang sama. Jika salinan gagal, reset batal.
create or replace function public.refleksi_sebelum_ubah()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.revisi <> old.revisi + 1 then
    raise exception 'Revisi ruang tidak valid';
  end if;
  if old.revisi > 0 and (old.data -> 'generasi') is distinct from (new.data -> 'generasi') then
    insert into public.refleksi_cadangan (revisi, data)
      values (old.revisi, old.data - 'sesi' - 'kodeSalah');
  end if;
  new.diperbarui := now();
  return new;
end;
$$;
revoke execute on function public.refleksi_sebelum_ubah() from public, anon, authenticated;
drop trigger if exists refleksi_jaga_data on public.refleksi_ruang;
create trigger refleksi_jaga_data before update on public.refleksi_ruang
  for each row execute function public.refleksi_sebelum_ubah();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('refleksi-foto', 'refleksi-foto', false, 3145728, array['image/jpeg'])
  on conflict (id) do nothing;
do $$
begin
  if exists (select 1 from storage.buckets where id = 'refleksi-foto' and public) then
    raise exception 'Bucket refleksi-foto harus privat';
  end if;
end;
$$;

notify pgrst, 'reload schema';
commit;
