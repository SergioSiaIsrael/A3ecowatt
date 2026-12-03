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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      alerta: {
        Row: {
          data_hora: string
          data_hora_resolucao: string | null
          id_alerta: number
          id_equipamento: number
          id_funcionario: number | null
          id_medicao: number | null
          mensagem: string
          resolucao: string | null
          status: string
          tipo_alerta: string
        }
        Insert: {
          data_hora?: string
          data_hora_resolucao?: string | null
          id_alerta?: number
          id_equipamento: number
          id_funcionario?: number | null
          id_medicao?: number | null
          mensagem: string
          resolucao?: string | null
          status?: string
          tipo_alerta: string
        }
        Update: {
          data_hora?: string
          data_hora_resolucao?: string | null
          id_alerta?: number
          id_equipamento?: number
          id_funcionario?: number | null
          id_medicao?: number | null
          mensagem?: string
          resolucao?: string | null
          status?: string
          tipo_alerta?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerta_id_equipamento_fkey"
            columns: ["id_equipamento"]
            isOneToOne: false
            referencedRelation: "equipamento"
            referencedColumns: ["id_equipamento"]
          },
          {
            foreignKeyName: "alerta_id_funcionario_fkey"
            columns: ["id_funcionario"]
            isOneToOne: false
            referencedRelation: "funcionario"
            referencedColumns: ["id_funcionario"]
          },
          {
            foreignKeyName: "alerta_id_medicao_fkey"
            columns: ["id_medicao"]
            isOneToOne: false
            referencedRelation: "medicao"
            referencedColumns: ["id_medicao"]
          },
        ]
      }
      equipamento: {
        Row: {
          data_cadastro: string
          id_equipamento: number
          id_local: number
          nome: string
          potencia: number
          tipo: string
        }
        Insert: {
          data_cadastro?: string
          id_equipamento?: number
          id_local: number
          nome: string
          potencia: number
          tipo: string
        }
        Update: {
          data_cadastro?: string
          id_equipamento?: number
          id_local?: number
          nome?: string
          potencia?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipamento_id_local_fkey"
            columns: ["id_local"]
            isOneToOne: false
            referencedRelation: "locais"
            referencedColumns: ["id_local"]
          },
        ]
      }
      funcionario: {
        Row: {
          cargo: string
          data_cadastro: string
          email: string
          id_funcionario: number
          nome: string
          user_id: string | null
        }
        Insert: {
          cargo?: string
          data_cadastro?: string
          email: string
          id_funcionario?: number
          nome: string
          user_id?: string | null
        }
        Update: {
          cargo?: string
          data_cadastro?: string
          email?: string
          id_funcionario?: number
          nome?: string
          user_id?: string | null
        }
        Relationships: []
      }
      leituras_medidores: {
        Row: {
          consumo_kwh: number
          data_hora: string
          id_leitura: number
          id_medidor: number
          origem: string
        }
        Insert: {
          consumo_kwh: number
          data_hora?: string
          id_leitura?: number
          id_medidor: number
          origem?: string
        }
        Update: {
          consumo_kwh?: number
          data_hora?: string
          id_leitura?: number
          id_medidor?: number
          origem?: string
        }
        Relationships: [
          {
            foreignKeyName: "leituras_medidores_id_medidor_fkey"
            columns: ["id_medidor"]
            isOneToOne: false
            referencedRelation: "medidores"
            referencedColumns: ["id_medidor"]
          },
        ]
      }
      locais: {
        Row: {
          data_cadastro: string
          descricao: string | null
          id_local: number
          nome: string
        }
        Insert: {
          data_cadastro?: string
          descricao?: string | null
          id_local?: number
          nome: string
        }
        Update: {
          data_cadastro?: string
          descricao?: string | null
          id_local?: number
          nome?: string
        }
        Relationships: []
      }
      medicao: {
        Row: {
          consumo_kwh: number
          data_hora: string
          id_equipamento: number
          id_medicao: number
        }
        Insert: {
          consumo_kwh: number
          data_hora?: string
          id_equipamento: number
          id_medicao?: number
        }
        Update: {
          consumo_kwh?: number
          data_hora?: string
          id_equipamento?: number
          id_medicao?: number
        }
        Relationships: [
          {
            foreignKeyName: "medicao_id_equipamento_fkey"
            columns: ["id_equipamento"]
            isOneToOne: false
            referencedRelation: "equipamento"
            referencedColumns: ["id_equipamento"]
          },
        ]
      }
      medidores: {
        Row: {
          ativo: boolean
          data_cadastro: string
          id_local: number
          id_medidor: number
          nome: string
          origem: string
          potencia_simulada_w: number
          ultima_simulacao: string
        }
        Insert: {
          ativo?: boolean
          data_cadastro?: string
          id_local: number
          id_medidor?: number
          nome: string
          origem?: string
          potencia_simulada_w?: number
          ultima_simulacao?: string
        }
        Update: {
          ativo?: boolean
          data_cadastro?: string
          id_local?: number
          id_medidor?: number
          nome?: string
          origem?: string
          potencia_simulada_w?: number
          ultima_simulacao?: string
        }
        Relationships: [
          {
            foreignKeyName: "medidores_id_local_fkey"
            columns: ["id_local"]
            isOneToOne: true
            referencedRelation: "locais"
            referencedColumns: ["id_local"]
          },
        ]
      }
      meta_consumo: {
        Row: {
          consumo_maximo: number
          data_cadastro: string
          id_funcionario: number | null
          id_local: number
          id_meta: number
          periodo: string
        }
        Insert: {
          consumo_maximo: number
          data_cadastro?: string
          id_funcionario?: number | null
          id_local: number
          id_meta?: number
          periodo: string
        }
        Update: {
          consumo_maximo?: number
          data_cadastro?: string
          id_funcionario?: number | null
          id_local?: number
          id_meta?: number
          periodo?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_consumo_id_funcionario_fkey"
            columns: ["id_funcionario"]
            isOneToOne: false
            referencedRelation: "funcionario"
            referencedColumns: ["id_funcionario"]
          },
          {
            foreignKeyName: "meta_consumo_id_local_fkey"
            columns: ["id_local"]
            isOneToOne: false
            referencedRelation: "locais"
            referencedColumns: ["id_local"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_morador: { Args: { _uid: string }; Returns: boolean }
      simular_medidores: { Args: never; Returns: number }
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
