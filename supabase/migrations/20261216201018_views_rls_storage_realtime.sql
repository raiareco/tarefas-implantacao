-- Views
create view public.tarefas_completas with (security_invoker = true) as
select t.*,
  p.nome as projeto_nome, p.tipo as projeto_tipo,
  l.id as loja_id, l.nome as loja_nome,
  c.id as cliente_id, c.nome as cliente_nome,
  col.nome as coluna_nome, coalesce(col.e_concluida, false) as e_concluida,
  coalesce(pf.nome, pf.email) as responsavel_nome
from public.tarefas t
join public.projetos p on p.id = t.projeto_id
join public.clientes c on c.id = p.cliente_id
left join public.lojas l on l.id = p.loja_id
left join public.colunas col on col.id = t.coluna_id
left join public.perfis pf on pf.id = t.responsavel_id;

create view public.progresso_lojas with (security_invoker = true) as
select l.id as loja_id, l.nome as loja_nome, l.cliente_id, c.nome as cliente_nome, l.status_implantacao,
  count(t.id)::int as total,
  count(t.id) filter (where col.e_concluida)::int as concluidas,
  case when count(t.id) = 0 then 0
       else round(100.0 * count(t.id) filter (where col.e_concluida) / count(t.id))::int end as percentual,
  count(t.id) filter (where t.prazo < (now() at time zone 'America/Fortaleza')::date
                      and not coalesce(col.e_concluida, false))::int as atrasadas
from public.lojas l
join public.clientes c on c.id = l.cliente_id
left join public.projetos p on p.loja_id = l.id and p.tipo = 'cronograma'
left join public.tarefas t on t.projeto_id = p.id
left join public.colunas col on col.id = t.coluna_id
group by l.id, l.nome, l.cliente_id, c.nome, l.status_implantacao;

-- RLS
do $$
declare tb text;
begin
  foreach tb in array array['clientes','lojas','projetos','colunas','tarefas','checklist_itens','comentarios',
    'anexos','modelos','modelo_colunas','modelo_tarefas','feriados','etiquetas','historico'] loop
    execute format('alter table public.%I enable row level security', tb);
    execute format('create policy "usuarios leem" on public.%I for select to authenticated using ((select public.e_usuario()))', tb);
    execute format('create policy "admin insere" on public.%I for insert to authenticated with check ((select public.e_admin()))', tb);
    execute format('create policy "admin altera" on public.%I for update to authenticated using ((select public.e_admin())) with check ((select public.e_admin()))', tb);
    execute format('create policy "admin apaga" on public.%I for delete to authenticated using ((select public.e_admin()))', tb);
  end loop;
end $$;

alter table public.perfis enable row level security;
create policy "le proprio perfil ou usuarios leem" on public.perfis for select to authenticated
  using (user_id = (select auth.uid()) or (select public.e_usuario()));
create policy "admin insere" on public.perfis for insert to authenticated with check ((select public.e_admin()));
create policy "admin altera" on public.perfis for update to authenticated using ((select public.e_admin())) with check ((select public.e_admin()));
create policy "admin apaga" on public.perfis for delete to authenticated using ((select public.e_admin()));

-- Storage: anexos privados, 20 MB
insert into storage.buckets (id, name, public, file_size_limit)
values ('anexos', 'anexos', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = 20971520;

create policy "anexos: usuarios leem" on storage.objects for select to authenticated
  using (bucket_id = 'anexos' and (select public.e_usuario()));
create policy "anexos: admin envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'anexos' and (select public.e_admin()));
create policy "anexos: admin altera" on storage.objects for update to authenticated
  using (bucket_id = 'anexos' and (select public.e_admin()));
create policy "anexos: admin apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'anexos' and (select public.e_admin()));

-- Realtime
alter publication supabase_realtime add table public.tarefas;
