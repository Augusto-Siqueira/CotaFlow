-- CotaFlow — Documentos para os motoristas (PDF), no app do motorista.
--
-- O admin cadastra os PDFs (procedimentos, fichas de emergência, licenças...)
-- e todos os motoristas veem no app, que guarda os arquivos no celular para
-- abrir sem internet. Cada documento pode ter validade: vencido some do app do
-- motorista e fica marcado para o admin; perto de vencer, o admin é avisado.
--
-- Acesso:
--   admin     : tudo (tabela e arquivos);
--   motorista : lê os documentos ativos e não vencidos, e baixa os arquivos;
--   cliente do portal e inspetor: nada (zz_deny_*).

create table if not exists driver_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 2 and 120),
  description text,
  file_path text not null unique,
  file_name text,
  file_size integer,
  valid_until date,
  active boolean not null default true,
  position integer not null default 0,
  created_by uuid default auth.uid(),
  created_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists driver_documents_active_idx on driver_documents (active, position, title);

alter table driver_documents enable row level security;

drop policy if exists driver_documents_admin on driver_documents;
create policy driver_documents_admin on driver_documents for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists driver_documents_driver_read on driver_documents;
create policy driver_documents_driver_read on driver_documents for select to authenticated
  using (public.is_driver() and active and (valid_until is null or valid_until >= current_date));
drop policy if exists zz_deny_portal_client on driver_documents;
create policy zz_deny_portal_client on driver_documents as restrictive for all to authenticated
  using (not public.is_portal_client()) with check (not public.is_portal_client());
drop policy if exists zz_deny_inspector on driver_documents;
create policy zz_deny_inspector on driver_documents as restrictive for all to authenticated
  using (not public.is_inspector()) with check (not public.is_inspector());

-- Arquivos (bucket privado, só PDF, até 20 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('driver-docs', 'driver-docs', false, 20971520, array['application/pdf'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "driver_docs_admin" on storage.objects;
create policy "driver_docs_admin" on storage.objects for all to authenticated
  using (bucket_id = 'driver-docs' and public.is_admin())
  with check (bucket_id = 'driver-docs' and public.is_admin());
drop policy if exists "driver_docs_driver_read" on storage.objects;
create policy "driver_docs_driver_read" on storage.objects for select to authenticated
  using (
    bucket_id = 'driver-docs'
    and public.is_driver()
    and exists (
      select 1 from driver_documents d
      where d.file_path = storage.objects.name
        and d.active
        and (d.valid_until is null or d.valid_until >= current_date)
    )
  );

notify pgrst, 'reload schema';
