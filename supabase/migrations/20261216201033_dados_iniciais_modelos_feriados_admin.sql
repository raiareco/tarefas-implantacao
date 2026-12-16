-- Primeiro administrador
insert into public.perfis (email, nome, papel, ativo)
values ('raiarmarketing@gmail.com', 'Raiar Marketing', 'admin', true)
on conflict (email) do update set papel = 'admin', ativo = true;

-- Feriados nacionais
insert into public.feriados (data, nome) values
 ('2026-12-25','Natal'),
 ('2027-01-01','Confraternização Universal'),
 ('2027-02-08','Carnaval'),
 ('2027-02-09','Carnaval'),
 ('2027-03-26','Sexta-feira Santa'),
 ('2027-04-21','Tiradentes'),
 ('2027-05-01','Dia do Trabalho'),
 ('2027-05-27','Corpus Christi'),
 ('2027-09-07','Independência'),
 ('2027-10-12','Nossa Senhora Aparecida'),
 ('2027-11-02','Finados'),
 ('2027-11-15','Proclamação da República'),
 ('2027-11-20','Consciência Negra'),
 ('2027-12-25','Natal')
on conflict (data) do nothing;

-- Modelos prontos
do $$
declare m1 uuid; m2 uuid;
begin
  insert into public.modelos (nome, tipo, descricao)
  values ('Cronograma de implantação', 'cronograma', 'Implantação do CRM de atendimento em 11 dias úteis, com dois encontros.')
  returning id into m1;

  insert into public.modelo_colunas (modelo_id, nome, ordem, cor, e_concluida) values
   (m1, 'A fazer', 0, '#94A3B8', false),
   (m1, 'Em andamento', 1, '#F97316', false),
   (m1, 'Aguardando cliente', 2, '#1E3A5F', false),
   (m1, 'Concluído', 3, '#16A34A', true);

  insert into public.modelo_tarefas (modelo_id, tipo, titulo, du_inicio, du_fim, hora_padrao, duracao_min, coluna_ordem, checklist, ordem) values
   (m1, 'tarefa',  'Enviar boas-vindas, formulário e lista de acessos', 0, 0, null, null, 0,
      '["Mensagem enviada","Formulário enviado","Lista de acessos enviada"]', 1),
   (m1, 'tarefa',  'Receber o formulário respondido', 1, 1, null, null, 0,
      '["Usuários e papéis","Perguntas frequentes","Etapas do funil"]', 2),
   (m1, 'reuniao', 'Encontro 1 — Kickoff, acessos e treinamento do gerente', 2, 2, '09:00', 105, 0,
      '["WhatsApp conectado","Gerente como administrador","Convites enviados"]', 3),
   (m1, 'tarefa',  'Configurar a conta no Chat', 3, 4, null, null, 0,
      '["Caixas de entrada","Agentes","Etiquetas","Respostas prontas","Kanban"]', 4),
   (m1, 'reuniao', 'Encontro 2 — Treinamento dos atendentes', 5, 5, '09:00', 45, 0,
      '["Atendimento de teste feito","Gravação enviada"]', 5),
   (m1, 'tarefa',  'Virada', 6, 6, null, null, 0,
      '["Equipe atendendo só pelo Chat"]', 6),
   (m1, 'tarefa',  'Check-in por mensagem', 8, 8, null, null, 0,
      '["Conversas sem responsável","Dúvidas dos atendentes"]', 7),
   (m1, 'tarefa',  'Encerramento', 11, 11, null, null, 0,
      '["Resumo dos relatórios","Cliente passa para o suporte"]', 8);

  insert into public.modelos (nome, tipo, descricao)
  values ('Board de CRM', 'board', 'Funil de vendas em Kanban.')
  returning id into m2;

  insert into public.modelo_colunas (modelo_id, nome, ordem, cor, e_concluida) values
   (m2, 'Novo lead', 0, '#94A3B8', false),
   (m2, 'Em atendimento', 1, '#F97316', false),
   (m2, 'Proposta', 2, '#FB923C', false),
   (m2, 'Negociação', 3, '#1E3A5F', false),
   (m2, 'Ganho', 4, '#16A34A', true),
   (m2, 'Perdido', 5, '#DC2626', false);
end $$;

-- Etiquetas iniciais
insert into public.etiquetas (nome, cor) values
 ('Urgente', '#DC2626'), ('Cliente', '#1E3A5F'), ('Interno', '#F97316')
on conflict (nome) do nothing;
