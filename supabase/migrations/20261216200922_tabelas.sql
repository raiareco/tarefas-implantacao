create table public.perfis (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  user_id uuid unique null references auth.users on delete set null,
  email text unique not null check (email = lower(email)),
  nome text,
  papel text not null default 'visualizador' check (papel in ('admin','visualizador')),
  ativo boolean default true
);
create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  nome text not null,
  contato_nome text, contato_telefone text, contato_email text, plano text, observacoes text,
  status text default 'ativo' check (status in ('ativo','pausado','encerrado'))
);
create table public.lojas (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  cliente_id uuid not null references public.clientes on delete cascade,
  nome text not null,
  cidade text,
  status_implantacao text default 'nao_iniciada' check (status_implantacao in ('nao_iniciada','em_andamento','concluida','pausada'))
);
create table public.modelos (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  nome text not null,
  tipo text not null check (tipo in ('cronograma','board')),
  descricao text
);
create table public.modelo_colunas (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  modelo_id uuid not null references public.modelos on delete cascade,
  nome text not null, ordem int not null, cor text, e_concluida boolean default false
);
create table public.modelo_tarefas (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  modelo_id uuid not null references public.modelos on delete cascade,
  tipo text not null default 'tarefa' check (tipo in ('tarefa','reuniao')),
  titulo text not null, descricao text,
  du_inicio int not null, du_fim int not null,
  hora_padrao time, duracao_min int,
  coluna_ordem int default 0,
  checklist jsonb default '[]'::jsonb,
  ordem int default 0
);
create table public.projetos (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  cliente_id uuid not null references public.clientes on delete cascade,
  loja_id uuid null references public.lojas on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('cronograma','board')),
  data_inicio date,
  modelo_id uuid null references public.modelos on delete set null
);
create table public.colunas (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  projeto_id uuid not null references public.projetos on delete cascade,
  nome text not null, ordem int not null, cor text, e_concluida boolean default false
);
create table public.tarefas (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  projeto_id uuid not null references public.projetos on delete cascade,
  coluna_id uuid references public.colunas on delete set null,
  tipo text not null default 'tarefa' check (tipo in ('tarefa','reuniao')),
  titulo text not null, descricao text,
  responsavel_id uuid null references public.perfis on delete set null,
  data_inicio date, prazo date, hora_inicio time, hora_fim time, link_reuniao text,
  prioridade text default 'media' check (prioridade in ('baixa','media','alta')),
  etiquetas text[] default '{}',
  ordem double precision default 0,
  atualizado_em timestamptz default now()
);
create table public.checklist_itens (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  tarefa_id uuid not null references public.tarefas on delete cascade,
  texto text not null, feito boolean default false, ordem int default 0
);
create table public.comentarios (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  tarefa_id uuid not null references public.tarefas on delete cascade,
  autor_id uuid references public.perfis on delete set null,
  texto text not null
);
create table public.anexos (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  tarefa_id uuid not null references public.tarefas on delete cascade,
  autor_id uuid references public.perfis on delete set null,
  caminho text not null, nome_arquivo text not null, tamanho_bytes bigint
);
create table public.feriados (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  data date unique not null, nome text not null
);
create table public.etiquetas (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  nome text unique not null, cor text
);
create table public.historico (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz default now(),
  tarefa_id uuid references public.tarefas on delete cascade,
  autor_id uuid references public.perfis on delete set null,
  acao text not null check (acao in ('criou','alterou','excluiu')),
  detalhes jsonb
);
create index on public.lojas (cliente_id);
create index on public.modelo_colunas (modelo_id);
create index on public.modelo_tarefas (modelo_id);
create index on public.projetos (cliente_id);
create index on public.projetos (loja_id);
create index on public.projetos (modelo_id);
create index on public.colunas (projeto_id);
create index on public.tarefas (projeto_id);
create index on public.tarefas (coluna_id);
create index on public.tarefas (responsavel_id);
create index on public.tarefas (prazo);
create index on public.checklist_itens (tarefa_id);
create index on public.comentarios (tarefa_id);
create index on public.comentarios (autor_id);
create index on public.anexos (tarefa_id);
create index on public.anexos (autor_id);
create index on public.historico (tarefa_id);
create index on public.historico (autor_id);
