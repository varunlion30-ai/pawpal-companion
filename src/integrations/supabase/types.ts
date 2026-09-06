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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          activity_type: string
          created_at: string
          duration_minutes: number | null
          id: string
          intensity: string | null
          log_date: string
          notes: string | null
          pet_id: string
          toy_name: string | null
        }
        Insert: {
          activity_type: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          intensity?: string | null
          log_date?: string
          notes?: string | null
          pet_id: string
          toy_name?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          intensity?: string | null
          log_date?: string
          notes?: string | null
          pet_id?: string
          toy_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      adoption_pets: {
        Row: {
          age_years: number | null
          breed: string | null
          contact_info: string | null
          created_at: string
          description: string | null
          gender: Database["public"]["Enums"]["pet_gender"] | null
          id: string
          is_available: boolean | null
          location: string | null
          name: string
          photo_url: string | null
          species: Database["public"]["Enums"]["pet_species"]
        }
        Insert: {
          age_years?: number | null
          breed?: string | null
          contact_info?: string | null
          created_at?: string
          description?: string | null
          gender?: Database["public"]["Enums"]["pet_gender"] | null
          id?: string
          is_available?: boolean | null
          location?: string | null
          name: string
          photo_url?: string | null
          species: Database["public"]["Enums"]["pet_species"]
        }
        Update: {
          age_years?: number | null
          breed?: string | null
          contact_info?: string | null
          created_at?: string
          description?: string | null
          gender?: Database["public"]["Enums"]["pet_gender"] | null
          id?: string
          is_available?: boolean | null
          location?: string | null
          name?: string
          photo_url?: string | null
          species?: Database["public"]["Enums"]["pet_species"]
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_contacts: {
        Row: {
          address: string | null
          contact_type: string
          created_at: string
          id: string
          name: string
          notes: string | null
          phone: string
          user_id: string
        }
        Insert: {
          address?: string | null
          contact_type: string
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          phone: string
          user_id: string
        }
        Update: {
          address?: string | null
          contact_type?: string
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          user_id?: string
        }
        Relationships: []
      }
      health_records: {
        Row: {
          created_at: string
          description: string | null
          id: string
          next_due_date: string | null
          pet_id: string
          record_date: string
          record_type: Database["public"]["Enums"]["health_record_type"]
          title: string
          vet_name: string | null
          vet_notes: string | null
          weight_kg: number | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          next_due_date?: string | null
          pet_id: string
          record_date?: string
          record_type: Database["public"]["Enums"]["health_record_type"]
          title: string
          vet_name?: string | null
          vet_notes?: string | null
          weight_kg?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          next_due_date?: string | null
          pet_id?: string
          record_date?: string
          record_type?: Database["public"]["Enums"]["health_record_type"]
          title?: string
          vet_name?: string | null
          vet_notes?: string | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "health_records_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      login_activity: {
        Row: {
          created_at: string
          id: string
          ip_address: string | null
          location: string | null
          login_status: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          ip_address?: string | null
          location?: string | null
          login_status?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          ip_address?: string | null
          location?: string | null
          login_status?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      mood_logs: {
        Row: {
          activity_notes: string | null
          created_at: string
          id: string
          log_date: string
          mood: Database["public"]["Enums"]["mood_type"]
          pet_id: string
        }
        Insert: {
          activity_notes?: string | null
          created_at?: string
          id?: string
          log_date?: string
          mood: Database["public"]["Enums"]["mood_type"]
          pet_id: string
        }
        Update: {
          activity_notes?: string | null
          created_at?: string
          id?: string
          log_date?: string
          mood?: Database["public"]["Enums"]["mood_type"]
          pet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mood_logs_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_logs: {
        Row: {
          calories: number | null
          created_at: string
          id: string
          item_name: string
          log_date: string
          log_time: string | null
          log_type: string
          notes: string | null
          pet_id: string
          quantity: string | null
        }
        Insert: {
          calories?: number | null
          created_at?: string
          id?: string
          item_name: string
          log_date?: string
          log_time?: string | null
          log_type: string
          notes?: string | null
          pet_id: string
          quantity?: string | null
        }
        Update: {
          calories?: number | null
          created_at?: string
          id?: string
          item_name?: string
          log_date?: string
          log_time?: string | null
          log_type?: string
          notes?: string | null
          pet_id?: string
          quantity?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutrition_logs_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          age_months: number | null
          age_years: number | null
          breed: string | null
          created_at: string
          gender: Database["public"]["Enums"]["pet_gender"] | null
          id: string
          name: string
          notes: string | null
          personality_traits: string[] | null
          photo_url: string | null
          species: Database["public"]["Enums"]["pet_species"]
          updated_at: string
          user_id: string
        }
        Insert: {
          age_months?: number | null
          age_years?: number | null
          breed?: string | null
          created_at?: string
          gender?: Database["public"]["Enums"]["pet_gender"] | null
          id?: string
          name: string
          notes?: string | null
          personality_traits?: string[] | null
          photo_url?: string | null
          species?: Database["public"]["Enums"]["pet_species"]
          updated_at?: string
          user_id: string
        }
        Update: {
          age_months?: number | null
          age_years?: number | null
          breed?: string | null
          created_at?: string
          gender?: Database["public"]["Enums"]["pet_gender"] | null
          id?: string
          name?: string
          notes?: string | null
          personality_traits?: string[] | null
          photo_url?: string | null
          species?: Database["public"]["Enums"]["pet_species"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          location: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          location?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          location?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          created_at: string
          days_of_week: number[] | null
          description: string | null
          id: string
          is_active: boolean | null
          last_triggered_at: string | null
          pet_id: string
          reminder_time: string
          reminder_type: Database["public"]["Enums"]["reminder_type"]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          days_of_week?: number[] | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          pet_id: string
          reminder_time: string
          reminder_type: Database["public"]["Enums"]["reminder_type"]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          days_of_week?: number[] | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          pet_id?: string
          reminder_time?: string
          reminder_type?: Database["public"]["Enums"]["reminder_type"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vet_locations: {
        Row: {
          address: string | null
          created_at: string
          id: string
          is_emergency: boolean | null
          latitude: number | null
          longitude: number | null
          name: string
          phone: string | null
          rating: number | null
        }
        Insert: {
          address?: string | null
          created_at?: string
          id?: string
          is_emergency?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name: string
          phone?: string | null
          rating?: number | null
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: string
          is_emergency?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          phone?: string | null
          rating?: number | null
        }
        Relationships: []
      }
      weight_logs: {
        Row: {
          bmi: number | null
          body_condition_score: number | null
          created_at: string
          height_cm: number | null
          id: string
          log_date: string
          notes: string | null
          pet_id: string
          weight_kg: number
        }
        Insert: {
          bmi?: number | null
          body_condition_score?: number | null
          created_at?: string
          height_cm?: number | null
          id?: string
          log_date?: string
          notes?: string | null
          pet_id: string
          weight_kg: number
        }
        Update: {
          bmi?: number | null
          body_condition_score?: number | null
          created_at?: string
          height_cm?: number | null
          id?: string
          log_date?: string
          notes?: string | null
          pet_id?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "weight_logs_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      health_record_type:
        | "vaccination"
        | "deworming"
        | "medication"
        | "vet_visit"
        | "weight"
        | "other"
      mood_type: "happy" | "lazy" | "anxious" | "sick" | "energetic" | "calm"
      pet_gender: "male" | "female" | "unknown"
      pet_species:
        | "dog"
        | "cat"
        | "bird"
        | "fish"
        | "rabbit"
        | "hamster"
        | "other"
      reminder_type:
        | "feeding"
        | "walk"
        | "medication"
        | "grooming"
        | "vet_visit"
        | "other"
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
      app_role: ["admin", "moderator", "user"],
      health_record_type: [
        "vaccination",
        "deworming",
        "medication",
        "vet_visit",
        "weight",
        "other",
      ],
      mood_type: ["happy", "lazy", "anxious", "sick", "energetic", "calm"],
      pet_gender: ["male", "female", "unknown"],
      pet_species: ["dog", "cat", "bird", "fish", "rabbit", "hamster", "other"],
      reminder_type: [
        "feeding",
        "walk",
        "medication",
        "grooming",
        "vet_visit",
        "other",
      ],
    },
  },
} as const
