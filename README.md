# Tarefas de Implantação

Sistema interno para organizar a implantação do CRM de atendimento nos clientes: clientes (grupos), lojas, projetos de cronograma e Kanban, tarefas, reuniões, calendário e modelos prontos com datas em dias úteis.

**No ar:** https://raiareco.github.io/tarefas-implantacao/

Feito com Vite, React, TypeScript, Tailwind, componentes no estilo shadcn/ui, Supabase (banco, login por código, storage e realtime) e GitHub Pages.

## Rodar localmente

```bash
npm install
npm run dev
```

Abra http://localhost:5173/tarefas-implantacao/. As variáveis ficam em `.env.development` e `.env.production` (só a URL do projeto e a chave **publishable**, que é pública por natureza; a `service_role` nunca vai para o repositório).

## Publicar

Todo push na `main` publica sozinho pelo GitHub Actions (`.github/workflows/deploy.yml`). Também dá para rodar manualmente em **Actions › Publicar no GitHub Pages › Run workflow**.

## Adicionar usuários

1. Entre como administrador e abra **Usuários**.
2. Clique em **Adicionar usuário**, informe nome, e-mail e papel (Administrador ou Visualizador).
3. A pessoa abre o sistema, digita o e-mail e entra com o código de 6 dígitos que chega por e-mail.

Para tirar o acesso, clique em **Desativar** na mesma tela.

## Banco de dados

As migrations estão em `supabase/migrations` e a função de adicionar usuários em `supabase/functions/adicionar-usuario`. Os tipos do banco ficam em `src/types/database.ts`.
