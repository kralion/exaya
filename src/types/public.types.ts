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
    PostgrestVersion: "12.2.3"
  }
  public: {
    Tables: {
      Boleto: {
        Row: {
          asiento: number
          codigo: string
          destino: string
          estado: Database["public"]["Enums"]["BoletoEstado"]
          fechaRegistro: string
          id: string
          metodoPago: string
          pasajeroApellidos: string
          pasajeroDni: string
          pasajeroNombres: string
          precio: number
          tenantId: string
          usuarioId: string
          viajeId: string
        }
        ComputedFields: never
        Insert: {
          asiento: number
          codigo: string
          destino?: string
          estado?: Database["public"]["Enums"]["BoletoEstado"]
          fechaRegistro?: string
          id: string
          metodoPago: string
          pasajeroApellidos: string
          pasajeroDni: string
          pasajeroNombres: string
          precio: number
          tenantId?: string
          usuarioId: string
          viajeId: string
        }
        Update: {
          asiento?: number
          codigo?: string
          destino?: string
          estado?: Database["public"]["Enums"]["BoletoEstado"]
          fechaRegistro?: string
          id?: string
          metodoPago?: string
          pasajeroApellidos?: string
          pasajeroDni?: string
          pasajeroNombres?: string
          precio?: number
          tenantId?: string
          usuarioId?: string
          viajeId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Boleto_tenantId_fkey"
            columns: ["tenantId"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Boleto_usuarioId_fkey"
            columns: ["usuarioId"]
            isOneToOne: false
            referencedRelation: "Usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Boleto_viajeId_fkey"
            columns: ["viajeId"]
            isOneToOne: false
            referencedRelation: "Viaje"
            referencedColumns: ["id"]
          },
        ]
      }
      Bus: {
        Row: {
          asientos: number
          fechaRegistro: string
          foto: string
          id: string
          modelo: string
          placa: string
          tenantId: string
        }
        ComputedFields: never
        Insert: {
          asientos: number
          fechaRegistro?: string
          foto?: string
          id: string
          modelo?: string
          placa: string
          tenantId?: string
        }
        Update: {
          asientos?: number
          fechaRegistro?: string
          foto?: string
          id?: string
          modelo?: string
          placa?: string
          tenantId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Bus_tenantId_fkey"
            columns: ["tenantId"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      Conductor: {
        Row: {
          apellidos: string
          claseLicencia: string
          conductorDni: string
          disponibilidad: boolean
          foto: string
          id: string
          nombres: string
          numeroLicencia: string
          telefono: string
          tenantId: string
          viajeId: string | null
        }
        ComputedFields: never
        Insert: {
          apellidos: string
          claseLicencia: string
          conductorDni: string
          disponibilidad?: boolean
          foto?: string
          id: string
          nombres: string
          numeroLicencia: string
          telefono: string
          tenantId?: string
          viajeId?: string | null
        }
        Update: {
          apellidos?: string
          claseLicencia?: string
          conductorDni?: string
          disponibilidad?: boolean
          foto?: string
          id?: string
          nombres?: string
          numeroLicencia?: string
          telefono?: string
          tenantId?: string
          viajeId?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "Conductor_tenantId_fkey"
            columns: ["tenantId"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Conductor_viajeId_fkey"
            columns: ["viajeId"]
            isOneToOne: false
            referencedRelation: "Viaje"
            referencedColumns: ["id"]
          },
        ]
      }
      Encomienda: {
        Row: {
          codigoRastreo: string
          descripcion: string
          destinatarioApellidos: string
          destinatarioDni: string
          destinatarioNombres: string
          destino: string
          factura: boolean
          fechaEnvio: string
          fechaRecepcion: string
          id: string
          numero: number
          pagado: boolean
          precio: number
          razonSocial: string | null
          remitenteApellidos: string
          remitenteDni: string
          remitenteNombres: string
          ruc: string | null
          serie: Database["public"]["Enums"]["SerieEncomienda"]
          tenantId: string
          usuarioId: string
          viajeId: string
        }
        ComputedFields: never
        Insert: {
          codigoRastreo?: string
          descripcion: string
          destinatarioApellidos: string
          destinatarioDni: string
          destinatarioNombres: string
          destino: string
          factura?: boolean
          fechaEnvio: string
          fechaRecepcion?: string
          id: string
          numero?: number
          pagado?: boolean
          precio: number
          razonSocial?: string | null
          remitenteApellidos: string
          remitenteDni: string
          remitenteNombres: string
          ruc?: string | null
          serie: Database["public"]["Enums"]["SerieEncomienda"]
          tenantId?: string
          usuarioId: string
          viajeId: string
        }
        Update: {
          codigoRastreo?: string
          descripcion?: string
          destinatarioApellidos?: string
          destinatarioDni?: string
          destinatarioNombres?: string
          destino?: string
          factura?: boolean
          fechaEnvio?: string
          fechaRecepcion?: string
          id?: string
          numero?: number
          pagado?: boolean
          precio?: number
          razonSocial?: string | null
          remitenteApellidos?: string
          remitenteDni?: string
          remitenteNombres?: string
          ruc?: string | null
          serie?: Database["public"]["Enums"]["SerieEncomienda"]
          tenantId?: string
          usuarioId?: string
          viajeId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Encomienda_tenantId_fkey"
            columns: ["tenantId"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Encomienda_usuarioId_fkey"
            columns: ["usuarioId"]
            isOneToOne: false
            referencedRelation: "Usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Encomienda_viajeId_fkey"
            columns: ["viajeId"]
            isOneToOne: false
            referencedRelation: "Viaje"
            referencedColumns: ["id"]
          },
        ]
      }
      GastoViaje: {
        Row: {
          categoria: string
          descripcion: string | null
          fechaGasto: string
          id: string
          monto: number
          tenantId: string
          viajeId: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          descripcion?: string | null
          fechaGasto?: string
          id: string
          monto: number
          tenantId?: string
          viajeId: string
        }
        Update: {
          categoria?: string
          descripcion?: string | null
          fechaGasto?: string
          id?: string
          monto?: number
          tenantId?: string
          viajeId?: string
        }
        Relationships: [
          {
            foreignKeyName: "GastoViaje_tenantId_fkey"
            columns: ["tenantId"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "GastoViaje_viaje_tenant_fkey"
            columns: ["viajeId", "tenantId"]
            isOneToOne: false
            referencedRelation: "Viaje"
            referencedColumns: ["id", "tenantId"]
          },
        ]
      }
      Ruta: {
        Row: {
          ciudadDestino: string
          ciudadOrigen: string
          duracionEstimada: number
          id: string
          tenantId: string
          terminalDestino: string
          terminalOrigen: string
        }
        ComputedFields: never
        Insert: {
          ciudadDestino: string
          ciudadOrigen: string
          duracionEstimada: number
          id?: string
          tenantId?: string
          terminalDestino: string
          terminalOrigen: string
        }
        Update: {
          ciudadDestino?: string
          ciudadOrigen?: string
          duracionEstimada?: number
          id?: string
          tenantId?: string
          terminalDestino?: string
          terminalOrigen?: string
        }
        Relationships: [
          {
            foreignKeyName: "Ruta_tenantId_fkey"
            columns: ["tenantId"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      Sede: {
        Row: {
          agencia: string
          agenciaUbicacion: string
          contadorBoletos: number
          contadorFacturas: number
          id: string
          serieBoleto: Database["public"]["Enums"]["SerieBoleto"]
          serieFactura: Database["public"]["Enums"]["SerieFactura"]
          tenantId: string
        }
        ComputedFields: never
        Insert: {
          agencia: string
          agenciaUbicacion: string
          contadorBoletos: number
          contadorFacturas: number
          id: string
          serieBoleto: Database["public"]["Enums"]["SerieBoleto"]
          serieFactura: Database["public"]["Enums"]["SerieFactura"]
          tenantId?: string
        }
        Update: {
          agencia?: string
          agenciaUbicacion?: string
          contadorBoletos?: number
          contadorFacturas?: number
          id?: string
          serieBoleto?: Database["public"]["Enums"]["SerieBoleto"]
          serieFactura?: Database["public"]["Enums"]["SerieFactura"]
          tenantId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Sede_tenantId_fkey"
            columns: ["tenantId"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          estado: string
          id: string
          nombre: string
          plan_id: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estado?: string
          id: string
          nombre: string
          plan_id?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          estado?: string
          id?: string
          nombre?: string
          plan_id?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      Usuario: {
        Row: {
          apellidos: string
          email: string
          foto: string
          id: string
          id_auth: string | null
          isDeleted: boolean
          nombres: string
          rol: Database["public"]["Enums"]["Rol"]
          sedeId: string
          telefono: string
          tenantId: string
          usuarioDni: string
        }
        ComputedFields: never
        Insert: {
          apellidos: string
          email: string
          foto?: string
          id: string
          id_auth?: string | null
          isDeleted?: boolean
          nombres: string
          rol?: Database["public"]["Enums"]["Rol"]
          sedeId: string
          telefono: string
          tenantId?: string
          usuarioDni: string
        }
        Update: {
          apellidos?: string
          email?: string
          foto?: string
          id?: string
          id_auth?: string | null
          isDeleted?: boolean
          nombres?: string
          rol?: Database["public"]["Enums"]["Rol"]
          sedeId?: string
          telefono?: string
          tenantId?: string
          usuarioDni?: string
        }
        Relationships: [
          {
            foreignKeyName: "Usuario_sedeId_fkey"
            columns: ["sedeId"]
            isOneToOne: false
            referencedRelation: "Sede"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Usuario_tenantId_fkey"
            columns: ["tenantId"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      Viaje: {
        Row: {
          busId: string
          completadoAt: string | null
          estado: Database["public"]["Enums"]["ViajeEstado"]
          id: string
          rutaId: string
          salida: string
          salidaReal: string | null
          tarifaGeneral: number
          tarifas: number[] | null
          tenantId: string
          usuarioId: string
        }
        ComputedFields: never
        Insert: {
          busId: string
          completadoAt?: string | null
          estado?: Database["public"]["Enums"]["ViajeEstado"]
          id: string
          rutaId: string
          salida: string
          salidaReal?: string | null
          tarifaGeneral: number
          tarifas?: number[] | null
          tenantId?: string
          usuarioId: string
        }
        Update: {
          busId?: string
          completadoAt?: string | null
          estado?: Database["public"]["Enums"]["ViajeEstado"]
          id?: string
          rutaId?: string
          salida?: string
          salidaReal?: string | null
          tarifaGeneral?: number
          tarifas?: number[] | null
          tenantId?: string
          usuarioId?: string
        }
        Relationships: [
          {
            foreignKeyName: "Viaje_busId_fkey"
            columns: ["busId"]
            isOneToOne: false
            referencedRelation: "Bus"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Viaje_rutaId_fkey"
            columns: ["rutaId"]
            isOneToOne: false
            referencedRelation: "Ruta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Viaje_tenantId_fkey"
            columns: ["tenantId"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Viaje_usuarioId_fkey"
            columns: ["usuarioId"]
            isOneToOne: false
            referencedRelation: "Usuario"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      initialize_session: { Args: Record<PropertyKey, never>; Returns: Json }
      sede_contador_ajustar: {
        Args: { p_campo: string; p_delta: number; p_sede_id: string }
        Returns: undefined
      }
    }
    Enums: {
      BoletoEstado: "DISPONIBLE" | "RESERVADO" | "PAGADO"
      Rol: "ADMIN" | "USER" | "GUEST" | "OWNER"
      SerieBoleto: "B001" | "B002" | "B003" | "B004"
      SerieEncomienda: "B001" | "F001"
      SerieFactura: "F001" | "F002" | "F003" | "F004"
      ViajeEstado: "DISPONIBLE" | "CANCELADO" | "LLENO"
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
    Enums: {
      BoletoEstado: ["DISPONIBLE", "RESERVADO", "PAGADO"],
      Rol: ["ADMIN", "USER", "GUEST", "OWNER"],
      SerieBoleto: ["B001", "B002", "B003", "B004"],
      SerieEncomienda: ["B001", "F001"],
      SerieFactura: ["F001", "F002", "F003", "F004"],
      ViajeEstado: ["DISPONIBLE", "CANCELADO", "LLENO"],
    },
  },
} as const
