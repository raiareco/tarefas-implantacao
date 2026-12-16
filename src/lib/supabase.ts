import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL as string
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string

if (!url || !chave) {
  console.error('Faltam VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY')
}

export const supabase = createClient<Database>(url, chave, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tarefas-implantacao-auth' },
})
