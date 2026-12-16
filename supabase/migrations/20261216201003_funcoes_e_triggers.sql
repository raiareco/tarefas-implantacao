-- Quem está logado
create or replace function public.e_usuario() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where user_id = auth.uid() and ativo);
$$;

create or replace function public.e_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where user_id = auth.uid() and ativo and papel = 'admin');
$$;

-- Liga o login (auth.users) ao perfil pelo e-mail
create or replace function public.ligar_usuario_ao_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.perfis set user_id = new.id where email = lower(new.email);
  return new;
end $$;

create trigger ao_criar_usuario_auth
after insert on auth.users
for each row execute function public.ligar_usuario_ao_perfil();

-- Dias úteis: DU 0 = dia de início (ou o próximo dia útil)
create or replace function public.somar_dias_uteis(p_data date, p_dias int) returns date
language plpgsql stable set search_path = public as $$
declare
  d date := p_data;
  n int := 0;
begin
  if p_data is null then return null; end if;
  while extract(isodow from d) in (6,7) or exists (select 1 from public.feriados f where f.data = d) loop
    d := d + 1;
  end loop;
  while n < coalesce(p_dias, 0) loop
    d := d + 1;
    if extract(isodow from d) not in (6,7) and not exists (select 1 from public.feriados f where f.data = d) then
      n := n + 1;
    end if;
  end loop;
  return d;
end $$;

-- Aplica um modelo em uma ou várias lojas (ou no cliente inteiro)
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
  item record;
  v_coluna uuid;
  v_hora_fim time;
begin
  if not public.e_admin() then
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

-- atualizado_em
create or replace function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = public as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create trigger tarefas_atualizado_em
before update on public.tarefas
for each row execute function public.tocar_atualizado_em();

-- Histórico das tarefas
create or replace function public.registrar_historico() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_autor uuid;
  v_det jsonb := '{}'::jsonb;
begin
  select id into v_autor from public.perfis where user_id = auth.uid();

  if tg_op = 'INSERT' then
    insert into public.historico (tarefa_id, autor_id, acao, detalhes)
    values (new.id, v_autor, 'criou', jsonb_build_object('titulo', new.titulo));
    return new;

  elsif tg_op = 'UPDATE' then
    if new.titulo is distinct from old.titulo then
      v_det := v_det || jsonb_build_object('titulo', jsonb_build_object('de', old.titulo, 'para', new.titulo));
    end if;
    if new.coluna_id is distinct from old.coluna_id then
      v_det := v_det || jsonb_build_object('coluna', jsonb_build_object(
        'de', (select nome from public.colunas where id = old.coluna_id),
        'para', (select nome from public.colunas where id = new.coluna_id)));
    end if;
    if new.prazo is distinct from old.prazo then
      v_det := v_det || jsonb_build_object('prazo', jsonb_build_object('de', old.prazo, 'para', new.prazo));
    end if;
    if new.data_inicio is distinct from old.data_inicio then
      v_det := v_det || jsonb_build_object('data_inicio', jsonb_build_object('de', old.data_inicio, 'para', new.data_inicio));
    end if;
    if new.responsavel_id is distinct from old.responsavel_id then
      v_det := v_det || jsonb_build_object('responsavel', jsonb_build_object(
        'de', (select coalesce(nome, email) from public.perfis where id = old.responsavel_id),
        'para', (select coalesce(nome, email) from public.perfis where id = new.responsavel_id)));
    end if;
    if v_det <> '{}'::jsonb then
      insert into public.historico (tarefa_id, autor_id, acao, detalhes)
      values (new.id, v_autor, 'alterou', v_det);
    end if;
    return new;

  else
    -- a tarefa deixa de existir, então o registro fica sem tarefa_id
    insert into public.historico (tarefa_id, autor_id, acao, detalhes)
    values (null, v_autor, 'excluiu', jsonb_build_object('tarefa_id', old.id, 'titulo', old.titulo, 'projeto_id', old.projeto_id));
    return old;
  end if;
end $$;

create trigger tarefas_historico
after insert or update or delete on public.tarefas
for each row execute function public.registrar_historico();

-- Permissões das funções
revoke execute on function public.e_usuario(), public.e_admin(),
  public.aplicar_modelo(uuid, uuid, uuid[], date, text),
  public.somar_dias_uteis(date, int) from public, anon;
grant execute on function public.e_usuario(), public.e_admin(),
  public.aplicar_modelo(uuid, uuid, uuid[], date, text),
  public.somar_dias_uteis(date, int) to authenticated;
revoke execute on function public.ligar_usuario_ao_perfil(), public.tocar_atualizado_em(),
  public.registrar_historico() from public, anon, authenticated;
