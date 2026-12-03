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
      minecraft_username_changes: {
        Row: {
          changed_at: string
          id: string
          mc_uuid: string
          new_username: string
          old_username: string
          source_id: string
          source_table: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          mc_uuid: string
          new_username: string
          old_username: string
          source_id: string
          source_table: string
        }
        Update: {
          changed_at?: string
          id?: string
          mc_uuid?: string
          new_username?: string
          old_username?: string
          source_id?: string
          source_table?: string
        }
        Relationships: []
      }
      player_tiers: {
        Row: {
          bonus_points: number
          categories: Json | null
          kit: string
          kit_name: string | null
          player_id: string
          tested_at: number | null
          tier: string
          tier_lp: number | null
          total_lp: number | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          bonus_points?: number
          categories?: Json | null
          kit: string
          kit_name?: string | null
          player_id: string
          tested_at?: number | null
          tier: string
          tier_lp?: number | null
          total_lp?: number | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          bonus_points?: number
          categories?: Json | null
          kit?: string
          kit_name?: string | null
          player_id?: string
          tested_at?: number | null
          tier?: string
          tier_lp?: number | null
          total_lp?: number | null
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_tiers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          created_at: string
          id: string
          mc_uuid: string | null
          region: string
          username: string
          username_checked_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mc_uuid?: string | null
          region?: string
          username: string
          username_checked_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          mc_uuid?: string | null
          region?: string
          username?: string
          username_checked_at?: string | null
        }
        Relationships: []
      }
      rank_snapshots: {
        Row: {
          id: number
          ranks: NonNullable<Json>
          taken_at: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          ranks: NonNullable<Json>
          taken_at?: string
        }
        Update: {
          id?: never
          ranks?: NonNullable<Json>
          taken_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      staff_settings: {
        Row: {
          id: number
          password_hash: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          password_hash: string
          updated_at?: string
          version?: number
        }
        Update: {
          id?: number
          password_hash?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      sub_player_tiers: {
        Row: {
          bonus_points: number
          categories: Json | null
          kit: string
          kit_name: string | null
          player_id: string
          tested_at: number | null
          tier: string
          tier_lp: number | null
          total_lp: number | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          bonus_points?: number
          categories?: Json | null
          kit: string
          kit_name?: string | null
          player_id: string
          tested_at?: number | null
          tier: string
          tier_lp?: number | null
          total_lp?: number | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          bonus_points?: number
          categories?: Json | null
          kit?: string
          kit_name?: string | null
          player_id?: string
          tested_at?: number | null
          tier?: string
          tier_lp?: number | null
          total_lp?: number | null
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sub_player_tiers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "sub_players"
            referencedColumns: ["id"]
          },
        ]
      }
      sub_players: {
        Row: {
          created_at: string
          id: string
          mc_uuid: string | null
          region: string
          username: string
          username_checked_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mc_uuid?: string | null
          region?: string
          username: string
          username_checked_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          mc_uuid?: string | null
          region?: string
          username?: string
          username_checked_at?: string | null
        }
        Relationships: []
      }
      sub_rank_snapshots: {
        Row: {
          id: number
          ranks: NonNullable<Json>
          taken_at: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          ranks: NonNullable<Json>
          taken_at?: string
        }
        Update: {
          id?: never
          ranks?: NonNullable<Json>
          taken_at?: string
        }
        Relationships: []
      }
      sub_tier_history: {
        Row: {
          achieved_at: number
          id: number
          kit: string
          player_id: string
          source: string
          tier: string
        }
        ComputedFields: never
        Insert: {
          achieved_at: number
          id?: never
          kit: string
          player_id: string
          source?: string
          tier: string
        }
        Update: {
          achieved_at?: number
          id?: never
          kit?: string
          player_id?: string
          source?: string
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "sub_tier_history_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "sub_players"
            referencedColumns: ["id"]
          },
        ]
      }
      sub_tier_sync_metadata: {
        Row: {
          discord_id: string | null
          guild_id: string | null
          kit: string
          player_id: string
          tester_id: string | null
        }
        ComputedFields: never
        Insert: {
          discord_id?: string | null
          guild_id?: string | null
          kit: string
          player_id: string
          tester_id?: string | null
        }
        Update: {
          discord_id?: string | null
          guild_id?: string | null
          kit?: string
          player_id?: string
          tester_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sub_tier_sync_metadata_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "sub_players"
            referencedColumns: ["id"]
          },
        ]
      }
      tier_history: {
        Row: {
          achieved_at: number
          id: number
          kit: string
          player_id: string
          source: string
          tier: string
        }
        ComputedFields: never
        Insert: {
          achieved_at: number
          id?: never
          kit: string
          player_id: string
          source?: string
          tier: string
        }
        Update: {
          achieved_at?: number
          id?: never
          kit?: string
          player_id?: string
          source?: string
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "tier_history_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      tier_sync_metadata: {
        Row: {
          discord_id: string | null
          guild_id: string | null
          kit: string
          player_id: string
          tester_id: string | null
        }
        ComputedFields: never
        Insert: {
          discord_id?: string | null
          guild_id?: string | null
          kit: string
          player_id: string
          tester_id?: string | null
        }
        Update: {
          discord_id?: string | null
          guild_id?: string | null
          kit?: string
          player_id?: string
          tester_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tier_sync_metadata_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_players: {
        Row: {
          created_at: string
          id: string
          ladder_player_id: string | null
          losses: number
          mc_uuid: string | null
          tournament_id: string
          username: string
          username_checked_at: string | null
          wins: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ladder_player_id?: string | null
          losses?: number
          mc_uuid?: string | null
          tournament_id: string
          username: string
          username_checked_at?: string | null
          wins?: number
        }
        Update: {
          created_at?: string
          id?: string
          ladder_player_id?: string | null
          losses?: number
          mc_uuid?: string | null
          tournament_id?: string
          username?: string
          username_checked_at?: string | null
          wins?: number
        }
        Relationships: [
          {
            foreignKeyName: "tournament_players_ladder_player_id_fkey"
            columns: ["ladder_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_players_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          created_at: string
          id: string
          kit: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kit?: string | null
          title?: string
        }
        Update: {
          created_at?: string
          id?: string
          kit?: string | null
          title?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_tier_bonus: {
        Args: { p_delta: number; p_kit: string; p_player_id: string }
        Returns: number
      }
      apply_discord_tier_sync: { Args: { payload: Json }; Returns: undefined }
      apply_sub_tier_sync: { Args: { payload: Json }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      sync_tournament_lt3_roster: {
        Args: { p_tournament_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
