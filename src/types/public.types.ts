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
      boletos: {
        Row: {
          asiento: number
          codigo: string
          destino: string
          estado: string
          fecha_registro: string
          id: number
          metodo_pago: string
          numero: number
          pasajero_apellidos: string
          pasajero_dni: string
          pasajero_email: string | null
          pasajero_nombres: string
          pasajero_telefono: string | null
          precio: number
          sede_id: number
          serie: string
          tenant_id: number
          usuario_id: number
          viaje_id: number
        }
        ComputedFields: never
        Insert: {
          asiento: number
          codigo: string
          destino: string
          estado?: string
          fecha_registro?: string
          id?: never
          metodo_pago: string
          numero: number
          pasajero_apellidos: string
          pasajero_dni: string
          pasajero_email?: string | null
          pasajero_nombres: string
          pasajero_telefono?: string | null
          precio: number
          sede_id: number
          serie: string
          tenant_id?: number
          usuario_id: number
          viaje_id: number
        }
        Update: {
          asiento?: number
          codigo?: string
          destino?: string
          estado?: string
          fecha_registro?: string
          id?: never
          metodo_pago?: string
          numero?: number
          pasajero_apellidos?: string
          pasajero_dni?: string
          pasajero_email?: string | null
          pasajero_nombres?: string
          pasajero_telefono?: string | null
          precio?: number
          sede_id?: number
          serie?: string
          tenant_id?: number
          usuario_id?: number
          viaje_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "boletos_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boletos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boletos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boletos_viaje_id_fkey"
            columns: ["viaje_id"]
            isOneToOne: false
            referencedRelation: "viajes"
            referencedColumns: ["id"]
          },
        ]
      }
      buses: {
        Row: {
          asientos: number
          created_at: string
          foto: string | null
          id: number
          modelo: string | null
          placa: string
          tenant_id: number
        }
        ComputedFields: never
        Insert: {
          asientos: number
          created_at?: string
          foto?: string | null
          id?: number
          modelo?: string | null
          placa: string
          tenant_id?: number
        }
        Update: {
          asientos?: number
          created_at?: string
          foto?: string | null
          id?: number
          modelo?: string | null
          placa?: string
          tenant_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "buses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      comprobante_secuencia: {
        Row: {
          sede_id: number
          serie: string
          tenant_id: number
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          sede_id: number
          serie: string
          tenant_id?: number
          ultimo?: number
        }
        Update: {
          sede_id?: number
          serie?: string
          tenant_id?: number
          ultimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "comprobante_secuencia_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comprobante_secuencia_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      conductores: {
        Row: {
          apellidos: string
          clase_licencia: string
          conductor_dni: string
          created_at: string
          disponibilidad: boolean
          foto: string | null
          id: number
          nombres: string
          numero_licencia: string
          telefono: string
          tenant_id: number
          viaje_id: number | null
        }
        ComputedFields: never
        Insert: {
          apellidos: string
          clase_licencia: string
          conductor_dni: string
          created_at?: string
          disponibilidad?: boolean
          foto?: string | null
          id?: never
          nombres: string
          numero_licencia: string
          telefono: string
          tenant_id?: number
          viaje_id?: number | null
        }
        Update: {
          apellidos?: string
          clase_licencia?: string
          conductor_dni?: string
          created_at?: string
          disponibilidad?: boolean
          foto?: string | null
          id?: never
          nombres?: string
          numero_licencia?: string
          telefono?: string
          tenant_id?: number
          viaje_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "conductores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conductores_viaje_id_fkey"
            columns: ["viaje_id"]
            isOneToOne: false
            referencedRelation: "viajes"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_whatsapp: {
        Row: {
          activo: boolean
          created_at: string
          enviar_automaticamente: boolean
          idioma: string
          numero_remitente: string | null
          phone_number_id: string | null
          plantilla: string
          tenant_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          enviar_automaticamente?: boolean
          idioma?: string
          numero_remitente?: string | null
          phone_number_id?: string | null
          plantilla?: string
          tenant_id: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          enviar_automaticamente?: boolean
          idioma?: string
          numero_remitente?: string | null
          phone_number_id?: string | null
          plantilla?: string
          tenant_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_whatsapp_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_whatsapp_secreto: {
        Row: {
          api_key: string | null
          tenant_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key?: string | null
          tenant_id: number
          updated_at?: string
        }
        Update: {
          api_key?: string | null
          tenant_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_whatsapp_secreto_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "empresa_whatsapp"
            referencedColumns: ["tenant_id"]
          },
        ]
      }
      empresas: {
        Row: {
          created_at: string
          estado: string
          id: number
          nombre: string
          plan_id: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estado?: string
          id?: never
          nombre: string
          plan_id?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          estado?: string
          id?: never
          nombre?: string
          plan_id?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      encomiendas: {
        Row: {
          anulado: boolean
          codigo_rastreo: string
          descripcion: string
          destinatario_apellidos: string
          destinatario_dni: string
          destinatario_nombres: string
          destino: string
          factura: boolean
          fecha_envio: string
          fecha_recepcion: string | null
          id: number
          numero: number
          pagado: boolean
          precio: number
          razon_social: string | null
          remitente_apellidos: string
          remitente_dni: string
          remitente_nombres: string
          ruc: string | null
          sede_id: number
          serie: string
          tenant_id: number
          usuario_id: number
          viaje_id: number | null
        }
        ComputedFields: never
        Insert: {
          anulado?: boolean
          codigo_rastreo: string
          descripcion: string
          destinatario_apellidos: string
          destinatario_dni: string
          destinatario_nombres: string
          destino: string
          factura?: boolean
          fecha_envio?: string
          fecha_recepcion?: string | null
          id?: never
          numero: number
          pagado?: boolean
          precio: number
          razon_social?: string | null
          remitente_apellidos: string
          remitente_dni: string
          remitente_nombres: string
          ruc?: string | null
          sede_id: number
          serie: string
          tenant_id?: number
          usuario_id: number
          viaje_id?: number | null
        }
        Update: {
          anulado?: boolean
          codigo_rastreo?: string
          descripcion?: string
          destinatario_apellidos?: string
          destinatario_dni?: string
          destinatario_nombres?: string
          destino?: string
          factura?: boolean
          fecha_envio?: string
          fecha_recepcion?: string | null
          id?: never
          numero?: number
          pagado?: boolean
          precio?: number
          razon_social?: string | null
          remitente_apellidos?: string
          remitente_dni?: string
          remitente_nombres?: string
          ruc?: string | null
          sede_id?: number
          serie?: string
          tenant_id?: number
          usuario_id?: number
          viaje_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "encomiendas_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encomiendas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encomiendas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encomiendas_viaje_id_fkey"
            columns: ["viaje_id"]
            isOneToOne: false
            referencedRelation: "viajes"
            referencedColumns: ["id"]
          },
        ]
      }
      entrega_eventos: {
        Row: {
          entrega_id: number | null
          evento: string
          id: number
          idempotencia: string
          payload: NonNullable<Json>
          proveedor_mensaje_id: string | null
          recibido_at: string
        }
        ComputedFields: never
        Insert: {
          entrega_id?: number | null
          evento: string
          id?: never
          idempotencia: string
          payload: NonNullable<Json>
          proveedor_mensaje_id?: string | null
          recibido_at?: string
        }
        Update: {
          entrega_id?: number | null
          evento?: string
          id?: never
          idempotencia?: string
          payload?: NonNullable<Json>
          proveedor_mensaje_id?: string | null
          recibido_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entrega_eventos_entrega_id_fkey"
            columns: ["entrega_id"]
            isOneToOne: false
            referencedRelation: "entregas"
            referencedColumns: ["id"]
          },
        ]
      }
      entregas: {
        Row: {
          boleto_id: number
          canal: string
          created_at: string
          destinatario: string
          entregado_at: string | null
          enviado_at: string | null
          error_codigo: string | null
          estado: string
          id: number
          idempotency_key: string
          intentos: number
          proveedor: string
          proveedor_mensaje_id: string | null
          tenant_id: number
          ultimo_error: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          boleto_id: number
          canal: string
          created_at?: string
          destinatario: string
          entregado_at?: string | null
          enviado_at?: string | null
          error_codigo?: string | null
          estado?: string
          id?: never
          idempotency_key: string
          intentos?: number
          proveedor?: string
          proveedor_mensaje_id?: string | null
          tenant_id?: number
          ultimo_error?: string | null
          updated_at?: string
        }
        Update: {
          boleto_id?: number
          canal?: string
          created_at?: string
          destinatario?: string
          entregado_at?: string | null
          enviado_at?: string | null
          error_codigo?: string | null
          estado?: string
          id?: never
          idempotency_key?: string
          intentos?: number
          proveedor?: string
          proveedor_mensaje_id?: string | null
          tenant_id?: number
          ultimo_error?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entregas_boleto_id_fkey"
            columns: ["boleto_id"]
            isOneToOne: false
            referencedRelation: "boletos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      gastos_viaje: {
        Row: {
          categoria: string
          created_at: string
          descripcion: string | null
          fecha_gasto: string
          id: number
          monto: number
          tenant_id: number
          viaje_id: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          descripcion?: string | null
          fecha_gasto?: string
          id?: never
          monto: number
          tenant_id?: number
          viaje_id: number
        }
        Update: {
          categoria?: string
          created_at?: string
          descripcion?: string | null
          fecha_gasto?: string
          id?: never
          monto?: number
          tenant_id?: number
          viaje_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "gastos_viaje_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gastos_viaje_viaje_id_fkey"
            columns: ["viaje_id"]
            isOneToOne: false
            referencedRelation: "viajes"
            referencedColumns: ["id"]
          },
        ]
      }
      rutas: {
        Row: {
          ciudad_destino: string
          ciudad_origen: string
          created_at: string
          duracion_estimada: number
          id: number
          tenant_id: number
          terminal_destino: string
          terminal_origen: string
        }
        ComputedFields: never
        Insert: {
          ciudad_destino: string
          ciudad_origen: string
          created_at?: string
          duracion_estimada: number
          id?: never
          tenant_id?: number
          terminal_destino: string
          terminal_origen: string
        }
        Update: {
          ciudad_destino?: string
          ciudad_origen?: string
          created_at?: string
          duracion_estimada?: number
          id?: never
          tenant_id?: number
          terminal_destino?: string
          terminal_origen?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      sedes: {
        Row: {
          agencia: string
          agencia_ubicacion: string
          created_at: string
          id: number
          serie_boleto: string
          serie_factura: string
          tenant_id: number
        }
        ComputedFields: never
        Insert: {
          agencia: string
          agencia_ubicacion: string
          created_at?: string
          id?: never
          serie_boleto: string
          serie_factura: string
          tenant_id?: number
        }
        Update: {
          agencia?: string
          agencia_ubicacion?: string
          created_at?: string
          id?: never
          serie_boleto?: string
          serie_factura?: string
          tenant_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "sedes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios: {
        Row: {
          apellidos: string
          created_at: string
          email: string
          foto: string | null
          id: number
          id_auth: string | null
          is_deleted: boolean
          nombres: string
          rol: string
          sede_id: number
          telefono: string
          tenant_id: number
          usuario_dni: string
        }
        ComputedFields: never
        Insert: {
          apellidos: string
          created_at?: string
          email: string
          foto?: string | null
          id?: never
          id_auth?: string | null
          is_deleted?: boolean
          nombres: string
          rol?: string
          sede_id: number
          telefono: string
          tenant_id?: number
          usuario_dni: string
        }
        Update: {
          apellidos?: string
          created_at?: string
          email?: string
          foto?: string | null
          id?: never
          id_auth?: string | null
          is_deleted?: boolean
          nombres?: string
          rol?: string
          sede_id?: number
          telefono?: string
          tenant_id?: number
          usuario_dni?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_sede_id_fkey"
            columns: ["sede_id"]
            isOneToOne: false
            referencedRelation: "sedes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuarios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      viajes: {
        Row: {
          bus_id: number
          completado_at: string | null
          created_at: string
          estado: string
          id: number
          ruta_id: number
          salida: string
          salida_real: string | null
          tarifa_general: number
          tarifas: number[] | null
          tenant_id: number
          usuario_id: number
        }
        ComputedFields: never
        Insert: {
          bus_id: number
          completado_at?: string | null
          created_at?: string
          estado?: string
          id?: never
          ruta_id: number
          salida: string
          salida_real?: string | null
          tarifa_general: number
          tarifas?: number[] | null
          tenant_id?: number
          usuario_id: number
        }
        Update: {
          bus_id?: number
          completado_at?: string | null
          created_at?: string
          estado?: string
          id?: never
          ruta_id?: number
          salida?: string
          salida_real?: string | null
          tarifa_general?: number
          tarifas?: number[] | null
          tenant_id?: number
          usuario_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "viajes_bus_id_fkey"
            columns: ["bus_id"]
            isOneToOne: false
            referencedRelation: "buses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viajes_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viajes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viajes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _admin_actor: {
        Args: { p_id_auth: string }
        Returns: {
          apellidos: string
          created_at: string
          email: string
          foto: string | null
          id: number
          id_auth: string | null
          is_deleted: boolean
          nombres: string
          rol: string
          sede_id: number
          telefono: string
          tenant_id: number
          usuario_dni: string
        }
        SetofOptions: {
          from: "*"
          to: "usuarios"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_actualizar_usuario: {
        Args: {
          p_actor_auth_id: string
          p_apellidos: string
          p_email: string
          p_foto?: string
          p_nombres: string
          p_rol?: string
          p_sede_id: number
          p_telefono: string
          p_user_id: number
          p_usuario_dni: string
        }
        Returns: {
          email_anterior: string
          email_nuevo: string
          id_auth: string
        }[]
      }
      admin_crear_usuario_perfil: {
        Args: {
          p_actor_auth_id: string
          p_apellidos: string
          p_email: string
          p_foto?: string
          p_id_auth: string
          p_nombres: string
          p_rol?: string
          p_sede_id: number
          p_telefono: string
          p_usuario_dni: string
        }
        Returns: number
      }
      admin_deshabilitar_usuario: {
        Args: { p_actor_auth_id: string; p_user_id: number }
        Returns: string
      }
      admin_preparar_borrado_usuario: {
        Args: { p_actor_auth_id: string; p_user_id: number }
        Returns: string
      }
      contable_resumen_periodo: {
        Args: {
          p_bus_id?: number
          p_desde: string
          p_hasta: string
          p_ruta_id?: number
          p_search?: string
          p_tenant_id?: number
        }
        Returns: {
          boletos_count: number
          boletos_total: number
          bus_placa: string
          encomiendas_count: number
          encomiendas_total: number
          id: number
          ruta_ciudad_destino: string
          ruta_ciudad_origen: string
          salida: string
          total_income: number
        }[]
      }
      crear_empresa_con_admin: {
        Args: {
          p_estado?: string
          p_id_auth?: string
          p_nombre: string
          p_plan_id?: string
          p_rol?: string
          p_sede_agencia?: string
          p_sede_ubicacion?: string
          p_serie_boleto?: string
          p_serie_factura?: string
          p_slug: string
          p_usuario_apellidos?: string
          p_usuario_dni?: string
          p_usuario_email?: string
          p_usuario_foto?: string
          p_usuario_nombres?: string
          p_usuario_telefono?: string
        }
        Returns: {
          empresa_id: number
          sede_id: number
          usuario_id: number
        }[]
      }
      current_tenant_id: { Args: Record<PropertyKey, never>; Returns: number }
      initialize_session: { Args: Record<PropertyKey, never>; Returns: Json }
      next_comprobante_numero: {
        Args: { p_serie: string; p_tipo_comprobante: string }
        Returns: number
      }
      sede_contador_ajustar: {
        Args: { p_campo: string; p_delta: number; p_sede_id: string }
        Returns: undefined
      }
      siguiente_numero_comprobante: {
        Args: { p_sede_id: number; p_serie: string; p_tenant_id: number }
        Returns: number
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
