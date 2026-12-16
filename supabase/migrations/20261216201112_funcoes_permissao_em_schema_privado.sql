create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;
alter function public.e_usuario() set schema privado;
alter function public.e_admin() set schema privado;

-- aplicar_modelo passa a chamar privado.e_admin()
create or replace function public.aplicar_modelo(
  p_modelo_id uuid, p_cliente_id uuid, p_loja_ids uuid[], p_data_inicio date, p_nome text default null
) returns uuid[]
language plpgsql security definer set search_path = public as $$
declare
  v_modelo public.modelos%rowtype;
  v_alvos uuid[];
  v_loja uuid;
  v_projeto uuid;
  v_ids uuid[] := '{}';
  v_tarefa uuid;
  mt record;
  v_coluna uuid;
  v_hora_fim time;
begin
  if not privado.e_admin() then
    raise exception 'Apenas administradores podem aplicar modelos' using errcode = '42501';
  end if;
  select * into v_modelo from public.modelos where id = p_modelo_id;
  if not found then raise exception 'Modelo não encontrado'; end if;
  if p_data_inicio is null then raise exception 'Informe a data de início'; end if;

  if p_loja_ids is null or cardinality(p_loja_ids) = 0 then
    v_alvos := array[null::uuid];
  else
    v_alvos := p_loja_ids;
    if exists (select 1 from unnest(p_loja_ids) l(id)
               where not exists (select 1 from public.lojas where id = l.id and cliente_id = p_cliente_id)) then
      raise exception 'Loja não pertence ao cliente';
    end if;
  end if;

  foreach v_loja in array v_alvos loop
    insert into public.projetos (cliente_id, loja_id, nome, tipo, data_inicio, modelo_id)
    values (p_cliente_id, v_loja, coalesce(nullif(trim(p_nome), ''), v_modelo.nome), v_modelo.tipo, p_data_inicio, v_modelo.id)
    returning id into v_projeto;

    insert into public.colunas (projeto_id, nome, ordem, cor, e_concluida)
    select v_projeto, nome, ordem, cor, e_concluida from public.modelo_colunas where modelo_id = v_modelo.id;

    for mt in select * from public.modelo_tarefas where modelo_id = v_modelo.id order by ordem loop
      v_coluna := null;
      select id into v_coluna from public.colunas where projeto_id = v_projeto and ordem = coalesce(mt.coluna_ordem, 0);
      if v_coluna is null then
        select id into v_coluna from public.colunas where projeto_id = v_projeto order by ordem limit 1;
      end if;
      v_hora_fim := case when mt.hora_padrao is not null and mt.duracao_min is not null
                         then mt.hora_padrao + make_interval(mins => mt.duracao_min) else null end;
      insert into public.tarefas (projeto_id, coluna_id, tipo, titulo, descricao, data_inicio, prazo, hora_inicio, hora_fim, ordem)
      values (v_projeto, v_coluna, mt.tipo, mt.titulo, mt.descricao,
              public.somar_dias_uteis(p_data_inicio, mt.du_inicio),
              public.somar_dias_uteis(p_data_inicio, mt.du_fim),
              case when mt.tipo = 'reuniao' then mt.hora_padrao end,
              case when mt.tipo = 'reuniao' then v_hora_fim end,
              mt.ordem)
      returning id into v_tarefa;

      insert into public.checklist_itens (tarefa_id, texto, ordem)
      select v_tarefa, t.texto, (t.n - 1)::int
      from jsonb_array_elements_text(coalesce(mt.checklist, '[]'::jsonb)) with ordinality as t(texto, n);
    end loop;

    if v_loja is not null and v_modelo.tipo = 'cronograma' then
      update public.lojas set status_implantacao = 'em_andamento'
      where id = v_loja and status_implantacao = 'nao_iniciada';
    end if;

    v_ids := v_ids || v_projeto;
  end loop;
  return v_ids;
end $$;
revoke execute on function public.aplicar_modelo(uuid, uuid, uuid[], date, text) from public, anon;
grant execute on function public.aplicar_modelo(uuid, uuid, uuid[], date, text) to authenticated;
