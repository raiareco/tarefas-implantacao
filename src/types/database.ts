export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      anexos: {
        Row: {
          autor_id: string | null
          caminho: string
          criado_em: string | null
          id: string
          nome_arquivo: string
          tamanho_bytes: number | null
          tarefa_id: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          caminho: string
          criado_em?: string | null
          id?: string
          nome_arquivo: string
          tamanho_bytes?: number | null
          tarefa_id: string
        }
        Update: {
          autor_id?: string | null
          caminho?: string
          criado_em?: string | null
          id?: string
          nome_arquivo?: string
          tamanho_bytes?: number | null
          tarefa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anexos_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anexos_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anexos_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas_completas"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_itens: {
        Row: {
          criado_em: string | null
          feito: boolean | null
          id: string
          ordem: number | null
          tarefa_id: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          feito?: boolean | null
          id?: string
          ordem?: number | null
          tarefa_id: string
          texto: string
        }
        Update: {
          criado_em?: string | null
          feito?: boolean | null
          id?: string
          ordem?: number | null
          tarefa_id?: string
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_itens_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_itens_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas_completas"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          contato_email: string | null
          contato_nome: string | null
          contato_telefone: string | null
          criado_em: string | null
          id: string
          nome: string
          observacoes: string | null
          plano: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          criado_em?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          plano?: string | null
          status?: string | null
        }
        Update: {
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          criado_em?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          plano?: string | null
          status?: string | null
        }
        Relationships: []
      }
      colunas: {
        Row: {
          cor: string | null
          criado_em: string | null
          e_concluida: boolean | null
          id: string
          nome: string
          ordem: number
          projeto_id: string
        }
        ComputedFields: never
        Insert: {
          cor?: string | null
          criado_em?: string | null
          e_concluida?: boolean | null
          id?: string
          nome: string
          ordem: number
          projeto_id: string
        }
        Update: {
          cor?: string | null
          criado_em?: string | null
          e_concluida?: boolean | null
          id?: string
          nome?: string
          ordem?: number
          projeto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "colunas_projeto_id_fkey"
            columns: ["projeto_id"]
            isOneToOne: false
            referencedRelation: "projetos"
            referencedColumns: ["id"]
          },
        ]
      }
      comentarios: {
        Row: {
          autor_id: string | null
          criado_em: string | null
          id: string
          tarefa_id: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          criado_em?: string | null
          id?: string
          tarefa_id: string
          texto: string
        }
        Update: {
          autor_id?: string | null
          criado_em?: string | null
          id?: string
          tarefa_id?: string
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas_completas"
            referencedColumns: ["id"]
          },
        ]
      }
      etiquetas: {
        Row: {
          cor: string | null
          criado_em: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          cor?: string | null
          criado_em?: string | null
          id?: string
          nome: string
        }
        Update: {
          cor?: string | null
          criado_em?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      feriados: {
        Row: {
          criado_em: string | null
          data: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          data: string
          id?: string
          nome: string
        }
        Update: {
          criado_em?: string | null
          data?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      historico: {
        Row: {
          acao: string
          autor_id: string | null
          criado_em: string | null
          detalhes: Json | null
          id: string
          tarefa_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          autor_id?: string | null
          criado_em?: string | null
          detalhes?: Json | null
          id?: string
          tarefa_id?: string | null
        }
        Update: {
          acao?: string
          autor_id?: string | null
          criado_em?: string | null
          detalhes?: Json | null
          id?: string
          tarefa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "historico_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas_completas"
            referencedColumns: ["id"]
          },
        ]
      }
      lojas: {
        Row: {
          cidade: string | null
          cliente_id: string
          criado_em: string | null
          id: string
          nome: string
          status_implantacao: string | null
        }
        ComputedFields: never
        Insert: {
          cidade?: string | null
          cliente_id: string
          criado_em?: string | null
          id?: string
          nome: string
          status_implantacao?: string | null
        }
        Update: {
          cidade?: string | null
          cliente_id?: string
          criado_em?: string | null
          id?: string
          nome?: string
          status_implantacao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lojas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lojas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "tarefas_completas"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      modelo_colunas: {
        Row: {
          cor: string | null
          criado_em: string | null
          e_concluida: boolean | null
          id: string
          modelo_id: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          cor?: string | null
          criado_em?: string | null
          e_concluida?: boolean | null
          id?: string
          modelo_id: string
          nome: string
          ordem: number
        }
        Update: {
          cor?: string | null
          criado_em?: string | null
          e_concluida?: boolean | null
          id?: string
          modelo_id?: string
          nome?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "modelo_colunas_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      modelo_tarefas: {
        Row: {
          checklist: Json | null
          coluna_ordem: number | null
          criado_em: string | null
          descricao: string | null
          du_fim: number
          du_inicio: number
          duracao_min: number | null
          hora_padrao: string | null
          id: string
          modelo_id: string
          ordem: number | null
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          checklist?: Json | null
          coluna_ordem?: number | null
          criado_em?: string | null
          descricao?: string | null
          du_fim: number
          du_inicio: number
          duracao_min?: number | null
          hora_padrao?: string | null
          id?: string
          modelo_id: string
          ordem?: number | null
          tipo?: string
          titulo: string
        }
        Update: {
          checklist?: Json | null
          coluna_ordem?: number | null
          criado_em?: string | null
          descricao?: string | null
          du_fim?: number
          du_inicio?: number
          duracao_min?: number | null
          hora_padrao?: string | null
          id?: string
          modelo_id?: string
          ordem?: number | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "modelo_tarefas_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      modelos: {
        Row: {
          criado_em: string | null
          descricao: string | null
          id: string
          nome: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          descricao?: string | null
          id?: string
          nome: string
          tipo: string
        }
        Update: {
          criado_em?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          tipo?: string
        }
        Relationships: []
      }
      perfis: {
        Row: {
          ativo: boolean | null
          criado_em: string | null
          email: string
          id: string
          nome: string | null
          papel: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          criado_em?: string | null
          email: string
          id?: string
          nome?: string | null
          papel?: string
          user_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          criado_em?: string | null
          email?: string
          id?: string
          nome?: string | null
          papel?: string
          user_id?: string | null
        }
        Relationships: []
      }
      projetos: {
        Row: {
          cliente_id: string
          criado_em: string | null
          data_inicio: string | null
          id: string
          loja_id: string | null
          modelo_id: string | null
          nome: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          criado_em?: string | null
          data_inicio?: string | null
          id?: string
          loja_id?: string | null
          modelo_id?: string | null
          nome: string
          tipo: string
        }
        Update: {
          cliente_id?: string
          criado_em?: string | null
          data_inicio?: string | null
          id?: string
          loja_id?: string | null
          modelo_id?: string | null
          nome?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "projetos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projetos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "tarefas_completas"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "projetos_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projetos_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "progresso_lojas"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "projetos_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "tarefas_completas"
            referencedColumns: ["loja_id"]
          },
          {
            foreignKeyName: "projetos_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas: {
        Row: {
          atualizado_em: string | null
          coluna_id: string | null
          criado_em: string | null
          data_inicio: string | null
          descricao: string | null
          etiquetas: string[] | null
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          link_reuniao: string | null
          ordem: number | null
          prazo: string | null
          prioridade: string | null
          projeto_id: string
          responsavel_id: string | null
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          coluna_id?: string | null
          criado_em?: string | null
          data_inicio?: string | null
          descricao?: string | null
          etiquetas?: string[] | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          link_reuniao?: string | null
          ordem?: number | null
          prazo?: string | null
          prioridade?: string | null
          projeto_id: string
          responsavel_id?: string | null
          tipo?: string
          titulo: string
        }
        Update: {
          atualizado_em?: string | null
          coluna_id?: string | null
          criado_em?: string | null
          data_inicio?: string | null
          descricao?: string | null
          etiquetas?: string[] | null
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          link_reuniao?: string | null
          ordem?: number | null
          prazo?: string | null
          prioridade?: string | null
          projeto_id?: string
          responsavel_id?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_coluna_id_fkey"
            columns: ["coluna_id"]
            isOneToOne: false
            referencedRelation: "colunas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_projeto_id_fkey"
            columns: ["projeto_id"]
            isOneToOne: false
            referencedRelation: "projetos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      progresso_lojas: {
        Row: {
          atrasadas: number | null
          cliente_id: string | null
          cliente_nome: string | null
          concluidas: number | null
          loja_id: string | null
          loja_nome: string | null
          percentual: number | null
          status_implantacao: string | null
          total: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "lojas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lojas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "tarefas_completas"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      tarefas_completas: {
        Row: {
          atualizado_em: string | null
          cliente_id: string | null
          cliente_nome: string | null
          coluna_id: string | null
          coluna_nome: string | null
          criado_em: string | null
          data_inicio: string | null
          descricao: string | null
          e_concluida: boolean | null
          etiquetas: string[] | null
          hora_fim: string | null
          hora_inicio: string | null
          id: string | null
          link_reuniao: string | null
          loja_id: string | null
          loja_nome: string | null
          ordem: number | null
          prazo: string | null
          prioridade: string | null
          projeto_id: string | null
          projeto_nome: string | null
          projeto_tipo: string | null
          responsavel_id: string | null
          responsavel_nome: string | null
          tipo: string | null
          titulo: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "tarefas_coluna_id_fkey"
            columns: ["coluna_id"]
            isOneToOne: false
            referencedRelation: "colunas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_projeto_id_fkey"
            columns: ["projeto_id"]
            isOneToOne: false
            referencedRelation: "projetos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      aplicar_modelo: {
        Args: {
          p_cliente_id: string
          p_data_inicio: string
          p_loja_ids: string[]
          p_modelo_id: string
          p_nome?: string
        }
        Returns: string[]
      }
      somar_dias_uteis: {
        Args: { p_data: string; p_dias: number }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

