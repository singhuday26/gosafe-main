export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          user_id: string
          full_name: string
          email: string | null
          phone_number: string | null
          role: string
          organization: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          full_name?: string
          email?: string | null
          phone_number?: string | null
          role?: string
          organization?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          full_name?: string
          email?: string | null
          phone_number?: string | null
          role?: string
          organization?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      digital_tourist_ids: {
        Row: {
          id: string
          user_id: string | null
          tourist_name: string
          email: string
          phone_number: string
          nationality: string | null
          date_of_birth: string | null
          gender: string | null
          address: string | null
          document_type: string | null
          document_number: string | null
          aadhaar_number: string | null
          passport_number: string | null
          voter_id_number: string | null
          driving_license_number: string | null
          document_front_url: string | null
          document_back_url: string | null
          blockchain_id: string
          blockchain_hash: string
          blockchain_type: string | null
          wallet_address: string | null
          backup_email: string | null
          security_pin_hash: string | null
          trip_itinerary: string
          emergency_contacts: Json
          issued_at: string | null
          valid_from: string | null
          valid_to: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          tourist_name: string
          email?: string
          phone_number?: string
          nationality?: string | null
          date_of_birth?: string | null
          gender?: string | null
          address?: string | null
          document_type?: string | null
          document_number?: string | null
          aadhaar_number?: string | null
          passport_number?: string | null
          voter_id_number?: string | null
          driving_license_number?: string | null
          document_front_url?: string | null
          document_back_url?: string | null
          blockchain_id: string
          blockchain_hash: string
          blockchain_type?: string | null
          wallet_address?: string | null
          backup_email?: string | null
          security_pin_hash?: string | null
          trip_itinerary?: string
          emergency_contacts?: Json
          issued_at?: string | null
          valid_from?: string | null
          valid_to?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          tourist_name?: string
          email?: string
          phone_number?: string
          nationality?: string | null
          date_of_birth?: string | null
          gender?: string | null
          address?: string | null
          document_type?: string | null
          document_number?: string | null
          aadhaar_number?: string | null
          passport_number?: string | null
          voter_id_number?: string | null
          driving_license_number?: string | null
          document_front_url?: string | null
          document_back_url?: string | null
          blockchain_id?: string
          blockchain_hash?: string
          blockchain_type?: string | null
          wallet_address?: string | null
          backup_email?: string | null
          security_pin_hash?: string | null
          trip_itinerary?: string
          emergency_contacts?: Json
          issued_at?: string | null
          valid_from?: string | null
          valid_to?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "digital_tourist_ids_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      sos_alerts: {
        Row: {
          id: string
          tourist_id: string | null
          user_id: string | null
          latitude: number
          longitude: number
          address: string | null
          alert_type: string
          status: string
          message: string | null
          blockchain_hash: string
          assigned_responder_id: string | null
          response_notes: string | null
          resolved_at: string | null
          timestamp: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tourist_id?: string | null
          user_id?: string | null
          latitude: number
          longitude: number
          address?: string | null
          alert_type: string
          status?: string
          message?: string | null
          blockchain_hash: string
          assigned_responder_id?: string | null
          response_notes?: string | null
          resolved_at?: string | null
          timestamp?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tourist_id?: string | null
          user_id?: string | null
          latitude?: number
          longitude?: number
          address?: string | null
          alert_type?: string
          status?: string
          message?: string | null
          blockchain_hash?: string
          assigned_responder_id?: string | null
          response_notes?: string | null
          resolved_at?: string | null
          timestamp?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sos_alerts_tourist_id_fkey"
            columns: ["tourist_id"]
            isOneToOne: false
            referencedRelation: "digital_tourist_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sos_alerts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      tourist_locations: {
        Row: {
          id: string
          tourist_id: string | null
          user_id: string | null
          latitude: number
          longitude: number
          accuracy_meters: number | null
          speed_kmh: number | null
          heading: number | null
          altitude_meters: number | null
          battery_level: number | null
          network_type: string | null
          timestamp: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tourist_id?: string | null
          user_id?: string | null
          latitude: number
          longitude: number
          accuracy_meters?: number | null
          speed_kmh?: number | null
          heading?: number | null
          altitude_meters?: number | null
          battery_level?: number | null
          network_type?: string | null
          timestamp?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tourist_id?: string | null
          user_id?: string | null
          latitude?: number
          longitude?: number
          accuracy_meters?: number | null
          speed_kmh?: number | null
          heading?: number | null
          altitude_meters?: number | null
          battery_level?: number | null
          network_type?: string | null
          timestamp?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tourist_locations_tourist_id_fkey"
            columns: ["tourist_id"]
            isOneToOne: false
            referencedRelation: "digital_tourist_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tourist_locations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      geo_fences: {
        Row: {
          id: string
          name: string
          description: string | null
          type: string
          coordinates: Json
          polygon_geojson: Json | null
          active: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          type: string
          coordinates?: Json
          polygon_geojson?: Json | null
          active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          type?: string
          coordinates?: Json
          polygon_geojson?: Json | null
          active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "geo_fences_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      anomalies: {
        Row: {
          id: string
          tourist_id: string | null
          user_id: string | null
          anomaly_type: string
          severity_score: number
          severity_level: string
          location_lat: number | null
          location_lng: number | null
          details: Json
          status: string
          notified_contacts: boolean
          escalated_to_sos: boolean
          assigned_officer_id: string | null
          timestamp: string | null
          resolved_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tourist_id?: string | null
          user_id?: string | null
          anomaly_type: string
          severity_score: number
          severity_level: string
          location_lat?: number | null
          location_lng?: number | null
          details?: Json
          status?: string
          notified_contacts?: boolean
          escalated_to_sos?: boolean
          assigned_officer_id?: string | null
          timestamp?: string | null
          resolved_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tourist_id?: string | null
          user_id?: string | null
          anomaly_type?: string
          severity_score?: number
          severity_level?: string
          location_lat?: number | null
          location_lng?: number | null
          details?: Json
          status?: string
          notified_contacts?: boolean
          escalated_to_sos?: boolean
          assigned_officer_id?: string | null
          timestamp?: string | null
          resolved_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anomalies_tourist_id_fkey"
            columns: ["tourist_id"]
            isOneToOne: false
            referencedRelation: "digital_tourist_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anomalies_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      routes: {
        Row: {
          id: string
          tourist_id: string | null
          user_id: string | null
          route_name: string
          planned_waypoints: Json
          start_date: string
          end_date: string
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tourist_id?: string | null
          user_id?: string | null
          route_name: string
          planned_waypoints?: Json
          start_date: string
          end_date: string
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tourist_id?: string | null
          user_id?: string | null
          route_name?: string
          planned_waypoints?: Json
          start_date?: string
          end_date?: string
          status?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "routes_tourist_id_fkey"
            columns: ["tourist_id"]
            isOneToOne: false
            referencedRelation: "digital_tourist_ids"
            referencedColumns: ["id"]
          },
        ]
      }
      missing_persons: {
        Row: {
          id: string
          tourist_id: string
          reported_by_user_id: string
          case_number: string
          status: string
          last_known_location: Json
          last_contact_time: string
          missing_since: string
          description: string | null
          circumstances: string | null
          physical_description: string | null
          clothing_description: string | null
          personal_belongings: string | null
          emergency_contacts: Json
          assigned_officer_id: string | null
          priority_level: string
          efir_generated: boolean
          efir_number: string | null
          efir_data: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tourist_id: string
          reported_by_user_id: string
          case_number: string
          status?: string
          last_known_location?: Json
          last_contact_time: string
          missing_since: string
          description?: string | null
          circumstances?: string | null
          physical_description?: string | null
          clothing_description?: string | null
          personal_belongings?: string | null
          emergency_contacts?: Json
          assigned_officer_id?: string | null
          priority_level?: string
          efir_generated?: boolean
          efir_number?: string | null
          efir_data?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tourist_id?: string
          reported_by_user_id?: string
          case_number?: string
          status?: string
          last_known_location?: Json
          last_contact_time?: string
          missing_since?: string
          description?: string | null
          circumstances?: string | null
          physical_description?: string | null
          clothing_description?: string | null
          personal_belongings?: string | null
          emergency_contacts?: Json
          assigned_officer_id?: string | null
          priority_level?: string
          efir_generated?: boolean
          efir_number?: string | null
          efir_data?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "missing_persons_tourist_id_fkey"
            columns: ["tourist_id"]
            isOneToOne: false
            referencedRelation: "digital_tourist_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "missing_persons_reported_by_user_id_fkey"
            columns: ["reported_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      case_updates: {
        Row: {
          id: string
          missing_person_case_id: string
          updated_by_user_id: string
          update_type: string
          title: string
          description: string
          location: Json | null
          evidence_files: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          missing_person_case_id: string
          updated_by_user_id: string
          update_type: string
          title: string
          description: string
          location?: Json | null
          evidence_files?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          missing_person_case_id?: string
          updated_by_user_id?: string
          update_type?: string
          title?: string
          description?: string
          location?: Json | null
          evidence_files?: Json | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_updates_missing_person_case_id_fkey"
            columns: ["missing_person_case_id"]
            isOneToOne: false
            referencedRelation: "missing_persons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_updates_updated_by_user_id_fkey"
            columns: ["updated_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      tourist_clusters: {
        Row: {
          id: string
          area_name: string
          center_lat: number
          center_lng: number
          radius_meters: number
          tourist_count: number
          risk_level: string
          cluster_date: string
          hourly_data: Json
          last_updated: string
          created_at: string
        }
        Insert: {
          id?: string
          area_name: string
          center_lat: number
          center_lng: number
          radius_meters?: number
          tourist_count?: number
          risk_level?: string
          cluster_date?: string
          hourly_data?: Json
          last_updated?: string
          created_at?: string
        }
        Update: {
          id?: string
          area_name?: string
          center_lat?: number
          center_lng?: number
          radius_meters?: number
          tourist_count?: number
          risk_level?: string
          cluster_date?: string
          hourly_data?: Json
          last_updated?: string
          created_at?: string
        }
        Relationships: []
      }
      risk_zones: {
        Row: {
          id: string
          name: string
          coordinates: Json
          risk_level: string
          risk_factors: Json
          incident_count: number
          last_incident_date: string | null
          recommendations: string | null
          active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          coordinates?: Json
          risk_level: string
          risk_factors?: Json
          incident_count?: number
          last_incident_date?: string | null
          recommendations?: string | null
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          coordinates?: Json
          risk_level?: string
          risk_factors?: Json
          incident_count?: number
          last_incident_date?: string | null
          recommendations?: string | null
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_chat_sessions: {
        Row: {
          id: string
          session_id: string
          user_id: string | null
          user_role: string
          language_code: string
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          session_id: string
          user_id?: string | null
          user_role?: string
          language_code?: string
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          user_id?: string | null
          user_role?: string
          language_code?: string
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_chat_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_chat_messages: {
        Row: {
          id: string
          session_id: string
          message_type: string
          content: string
          response_time_ms: number | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          message_type: string
          content: string
          response_time_ms?: number | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          message_type?: string
          content?: string
          response_time_ms?: number | null
          metadata?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "ai_chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_blockchain_hash: {
        Args: { data: Json }
        Returns: string
      }
      generate_case_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_efir_data: {
        Args: { missing_person_id: string }
        Returns: Json
      }
      get_or_create_chat_session: {
        Args: {
          p_user_id: string
          p_user_role: string
          p_language_code?: string
          p_metadata?: Json
        }
        Returns: {
          session_id: string
          id: string
        }[]
      }
      update_tourist_clusters: {
        Args: Record<PropertyKey, never>
        Returns: undefined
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

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof PublicSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof PublicSchema["CompositeTypes"]
    ? PublicSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never
