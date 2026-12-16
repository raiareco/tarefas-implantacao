import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGENS_PERMITIDAS = [
  "https://raiareco.github.io",
  "http://localhost:5173",
  "http://localhost:4173",
];

function cabecalhosCors(origem: string | null) {
  const permitida = origem && ORIGENS_PERMITIDAS.includes(origem) ? origem : ORIGENS_PERMITIDAS[0];
  return {
    "Access-Control-Allow-Origin": permitida,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function responder(corpo: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  const cors = cabecalhosCors(req.headers.get("Origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return responder({ erro: "Método não permitido" }, 405, cors);

  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(url, serviceRole, { auth: { persistSession: false, autoRefreshToken: false } });

  // Quem está chamando?
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: quem, error: erroQuem } = await admin.auth.getUser(token);
  if (erroQuem || !quem?.user) return responder({ erro: "Sessão inválida" }, 401, cors);

  const { data: perfilChamador } = await admin
    .from("perfis")
    .select("papel, ativo")
    .eq("user_id", quem.user.id)
    .maybeSingle();
  if (!perfilChamador || !perfilChamador.ativo || perfilChamador.papel !== "admin") {
    return responder({ erro: "Apenas administradores podem adicionar usuários" }, 403, cors);
  }

  let corpo: { email?: string; nome?: string; papel?: string };
  try {
    corpo = await req.json();
  } catch {
    return responder({ erro: "Corpo inválido" }, 400, cors);
  }

  const email = (corpo.email ?? "").trim().toLowerCase();
  const nome = (corpo.nome ?? "").trim() || null;
  const papel = corpo.papel === "admin" ? "admin" : "visualizador";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return responder({ erro: "E-mail inválido" }, 400, cors);
  }

  // Perfil
  const { data: perfil, error: erroPerfil } = await admin
    .from("perfis")
    .upsert({ email, nome, papel, ativo: true }, { onConflict: "email" })
    .select()
    .single();
  if (erroPerfil) return responder({ erro: erroPerfil.message }, 400, cors);

  // Usuário no Auth (o trigger liga ao perfil)
  const { data: criado, error: erroCriar } = await admin.auth.admin.createUser({ email, email_confirm: true });

  let userId = criado?.user?.id ?? null;
  if (erroCriar) {
    // Já existe: procura e só liga o user_id
    let pagina = 1;
    while (!userId) {
      const { data: lista, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 1000 });
      if (error) return responder({ erro: error.message }, 400, cors);
      const achado = lista.users.find((u) => (u.email ?? "").toLowerCase() === email);
      if (achado) userId = achado.id;
      if (lista.users.length < 1000) break;
      pagina++;
    }
    if (!userId) return responder({ erro: erroCriar.message }, 400, cors);
  }

  await admin.from("perfis").update({ user_id: userId }).eq("id", perfil.id);

  return responder({ ok: true, perfil: { ...perfil, user_id: userId } }, 200, cors);
});
