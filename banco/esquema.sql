-- Progresso do mapa. Cada linha é um documento de uma pessoa. Só ela lê, grava e apaga.
create table if not exists public.progresso (
  dono  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  col   text not null check (col in ('p', 'c')),                 -- p: progresso; c: cópias dos dias anteriores
  id    text not null check (id ~ '^[A-Za-z0-9_-]{1,80}$'),
  d     jsonb not null check (jsonb_typeof(d) = 'object' and octet_length(d::text) <= 300000),
  v     integer not null default 1,
  mudou timestamptz not null default clock_timestamp(),
  primary key (dono, col, id)
);
create index if not exists progresso_mudou on public.progresso (dono, col, mudou);
alter table public.progresso enable row level security;
alter table public.progresso force row level security;

drop policy if exists "le o que e seu" on public.progresso;
drop policy if exists "cria o que e seu" on public.progresso;
drop policy if exists "muda o que e seu" on public.progresso;
drop policy if exists "apaga o que e seu" on public.progresso;
create policy "le o que e seu"    on public.progresso for select to authenticated using ((select auth.uid()) = dono);
create policy "cria o que e seu"  on public.progresso for insert to authenticated with check ((select auth.uid()) = dono);
create policy "muda o que e seu"  on public.progresso for update to authenticated using ((select auth.uid()) = dono) with check ((select auth.uid()) = dono);
create policy "apaga o que e seu" on public.progresso for delete to authenticated using ((select auth.uid()) = dono);

revoke all on public.progresso from anon, authenticated;
grant select, insert, update, delete on public.progresso to authenticated;

-- Hora do servidor e limite por pessoa (150 documentos, 6 MB)
create or replace function public.progresso_antes() returns trigger language plpgsql security invoker set search_path = '' as $$
declare n integer; t bigint;
begin
  new.mudou := clock_timestamp();
  select count(*), coalesce(sum(octet_length(p.d::text)), 0) into n, t from public.progresso p where p.dono = new.dono and not (p.col = new.col and p.id = new.id);
  if n >= 150 or t + octet_length(new.d::text) > 6000000 then raise exception 'limite da conta'; end if;
  return new;
end $$;
drop trigger if exists progresso_antes on public.progresso;
create trigger progresso_antes before insert or update on public.progresso for each row execute function public.progresso_antes();

-- Grava só se a versão que a pessoa conhece ainda é a última. Se não for, devolve a que está no banco, para o mapa juntar as duas.
create or replace function public.grava(p_col text, p_id text, p_d jsonb, p_v integer)
returns table (ok boolean, d jsonb, v integer) language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
declare n integer;
begin
  if coalesce(p_v, 0) = 0 then
    insert into public.progresso as t (dono, col, id, d) values (auth.uid(), p_col, p_id, p_d) on conflict (dono, col, id) do nothing returning t.v into n;
  else
    update public.progresso t set d = p_d, v = t.v + 1 where t.dono = auth.uid() and t.col = p_col and t.id = p_id and t.v = p_v returning t.v into n;
  end if;
  if n is not null then return query select true, null::jsonb, n; return; end if;
  return query select false, t.d, t.v from public.progresso t where t.dono = auth.uid() and t.col = p_col and t.id = p_id;
  if not found then -- foi apagado no outro aparelho: cria de novo
    insert into public.progresso as t (dono, col, id, d) values (auth.uid(), p_col, p_id, p_d) returning t.v into n;
    return query select true, null::jsonb, n;
  end if;
end $$;

-- A própria pessoa apaga a conta; o progresso vai junto (on delete cascade)
create or replace function public.apaga_conta() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke all on function public.grava(text, text, jsonb, integer), public.apaga_conta(), public.progresso_antes() from public, anon;
grant execute on function public.grava(text, text, jsonb, integer), public.apaga_conta() to authenticated;
