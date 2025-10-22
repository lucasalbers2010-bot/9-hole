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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      ad_impressions: {
        Row: {
          ad_type: string
          created_at: string
          game_room_id: string | null
          id: string
          user_id: string | null
        }
        Insert: {
          ad_type: string
          created_at?: string
          game_room_id?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          ad_type?: string
          created_at?: string
          game_room_id?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_impressions_game_room_id_fkey"
            columns: ["game_room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_log: {
        Row: {
          action: string
          created_at: string
          id: string
          ip_address: unknown
          metadata: Json | null
          resource_id: string | null
          resource_type: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          ip_address?: unknown
          metadata?: Json | null
          resource_id?: string | null
          resource_type?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          ip_address?: unknown
          metadata?: Json | null
          resource_id?: string | null
          resource_type?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      family_tournament_matches: {
        Row: {
          completed_at: string | null
          created_at: string
          game_room_id: string | null
          id: string
          match_type: string
          player1_id: string
          player2_id: string
          round_number: number
          tournament_id: string
          winner_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          game_room_id?: string | null
          id?: string
          match_type: string
          player1_id: string
          player2_id: string
          round_number: number
          tournament_id: string
          winner_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          game_room_id?: string | null
          id?: string
          match_type?: string
          player1_id?: string
          player2_id?: string
          round_number?: number
          tournament_id?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "family_tournament_matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "family_tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      family_tournament_players: {
        Row: {
          created_at: string
          eliminated_at: string | null
          family_side: string
          id: string
          is_champion: boolean
          player_name: string
          tournament_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          eliminated_at?: string | null
          family_side: string
          id?: string
          is_champion?: boolean
          player_name: string
          tournament_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          eliminated_at?: string | null
          family_side?: string
          id?: string
          is_champion?: boolean
          player_name?: string
          tournament_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_tournament_players_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "family_tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      family_tournaments: {
        Row: {
          completed_at: string | null
          created_at: string
          family_a_champion_id: string | null
          family_a_name: string
          family_b_champion_id: string | null
          family_b_name: string
          final_game_id: string | null
          id: string
          status: string
          tournament_code: string
          updated_at: string
          winner_family: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          family_a_champion_id?: string | null
          family_a_name: string
          family_b_champion_id?: string | null
          family_b_name: string
          final_game_id?: string | null
          id?: string
          status?: string
          tournament_code: string
          updated_at?: string
          winner_family?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          family_a_champion_id?: string | null
          family_a_name?: string
          family_b_champion_id?: string | null
          family_b_name?: string
          final_game_id?: string | null
          id?: string
          status?: string
          tournament_code?: string
          updated_at?: string
          winner_family?: string | null
        }
        Relationships: []
      }
      family_trophies: {
        Row: {
          created_at: string
          current_holder: boolean
          family_name: string
          id: string
          last_won_at: string | null
          updated_at: string
          wins: number
        }
        Insert: {
          created_at?: string
          current_holder?: boolean
          family_name: string
          id?: string
          last_won_at?: string | null
          updated_at?: string
          wins?: number
        }
        Update: {
          created_at?: string
          current_holder?: boolean
          family_name?: string
          id?: string
          last_won_at?: string | null
          updated_at?: string
          wins?: number
        }
        Relationships: []
      }
      feedback: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          description: string
          id: string
          status: string
          title: string
          type: string
          updated_at: string | null
          user_email: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          description: string
          id?: string
          status?: string
          title: string
          type: string
          updated_at?: string | null
          user_email?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          description?: string
          id?: string
          status?: string
          title?: string
          type?: string
          updated_at?: string | null
          user_email?: string | null
          user_id?: string
        }
        Relationships: []
      }
      game_actions_log: {
        Row: {
          action_payload: Json | null
          action_type: string
          client_seq: number
          created_at: string | null
          game_room_id: string
          id: string
          server_seq: number
          state_version_after: number | null
          state_version_before: number | null
          user_id: string
        }
        Insert: {
          action_payload?: Json | null
          action_type: string
          client_seq: number
          created_at?: string | null
          game_room_id: string
          id?: string
          server_seq: number
          state_version_after?: number | null
          state_version_before?: number | null
          user_id: string
        }
        Update: {
          action_payload?: Json | null
          action_type?: string
          client_seq?: number
          created_at?: string | null
          game_room_id?: string
          id?: string
          server_seq?: number
          state_version_after?: number | null
          state_version_before?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_actions_log_game_room_id_fkey"
            columns: ["game_room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      game_heartbeats: {
        Row: {
          game_room_id: string
          last_heartbeat_at: string | null
          server_seq: number
        }
        Insert: {
          game_room_id: string
          last_heartbeat_at?: string | null
          server_seq?: number
        }
        Update: {
          game_room_id?: string
          last_heartbeat_at?: string | null
          server_seq?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_heartbeats_game_room_id_fkey"
            columns: ["game_room_id"]
            isOneToOne: true
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      game_players: {
        Row: {
          autoplay_enabled: boolean
          created_at: string
          game_room_id: string
          id: string
          is_ready: boolean
          player_position: number
          rounds_won: number
          user_id: string
        }
        Insert: {
          autoplay_enabled?: boolean
          created_at?: string
          game_room_id: string
          id?: string
          is_ready?: boolean
          player_position: number
          rounds_won?: number
          user_id: string
        }
        Update: {
          autoplay_enabled?: boolean
          created_at?: string
          game_room_id?: string
          id?: string
          is_ready?: boolean
          player_position?: number
          rounds_won?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_players_game_room_id_fkey"
            columns: ["game_room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      game_rooms: {
        Row: {
          created_at: string
          current_round: number
          deleted_at: string | null
          expires_at: string | null
          host_user_id: string
          id: string
          join_code: string | null
          max_players: number
          paused_at: string | null
          status: string
          total_rounds: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_round?: number
          deleted_at?: string | null
          expires_at?: string | null
          host_user_id: string
          id?: string
          join_code?: string | null
          max_players?: number
          paused_at?: string | null
          status?: string
          total_rounds?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_round?: number
          deleted_at?: string | null
          expires_at?: string | null
          host_user_id?: string
          id?: string
          join_code?: string | null
          max_players?: number
          paused_at?: string | null
          status?: string
          total_rounds?: number
          updated_at?: string
        }
        Relationships: []
      }
      game_states: {
        Row: {
          current_player: number
          deck: Json
          discard_pile: Json
          game_phase: string
          game_room_id: string
          id: string
          last_action_at: string | null
          last_action_by: string | null
          last_client_seq: number | null
          players_data: Json
          server_seq: number
          setup_stage: string | null
          state_hash: string | null
          state_version: number
          turn_started_at: string | null
          updated_at: string
        }
        Insert: {
          current_player: number
          deck: Json
          discard_pile: Json
          game_phase: string
          game_room_id: string
          id?: string
          last_action_at?: string | null
          last_action_by?: string | null
          last_client_seq?: number | null
          players_data?: Json
          server_seq?: number
          setup_stage?: string | null
          state_hash?: string | null
          state_version?: number
          turn_started_at?: string | null
          updated_at?: string
        }
        Update: {
          current_player?: number
          deck?: Json
          discard_pile?: Json
          game_phase?: string
          game_room_id?: string
          id?: string
          last_action_at?: string | null
          last_action_by?: string | null
          last_client_seq?: number | null
          players_data?: Json
          server_seq?: number
          setup_stage?: string | null
          state_hash?: string | null
          state_version?: number
          turn_started_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_states_game_room_id_fkey"
            columns: ["game_room_id"]
            isOneToOne: true
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          cancel_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          platform: string | null
          platform_subscription_id: string | null
          status: string
          tier: Database["public"]["Enums"]["subscription_tier"]
          trial_end_at: string | null
          trial_start_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cancel_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          platform?: string | null
          platform_subscription_id?: string | null
          status?: string
          tier?: Database["public"]["Enums"]["subscription_tier"]
          trial_end_at?: string | null
          trial_start_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          platform?: string | null
          platform_subscription_id?: string | null
          status?: string
          tier?: Database["public"]["Enums"]["subscription_tier"]
          trial_end_at?: string | null
          trial_start_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          display_name: string | null
          email: string | null
          id: string
          music_enabled: boolean | null
          music_volume: number | null
          profanity_filter: boolean | null
          sound_volume: number | null
          sounds_enabled: boolean | null
          updated_at: string | null
          wagers_enabled: boolean | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id: string
          music_enabled?: boolean | null
          music_volume?: number | null
          profanity_filter?: boolean | null
          sound_volume?: number | null
          sounds_enabled?: boolean | null
          updated_at?: string | null
          wagers_enabled?: boolean | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          music_enabled?: boolean | null
          music_volume?: number | null
          profanity_filter?: boolean | null
          sound_volume?: number | null
          sounds_enabled?: boolean | null
          updated_at?: string | null
          wagers_enabled?: boolean | null
        }
        Relationships: []
      }
      wager_participants: {
        Row: {
          agreed: boolean
          user_id: string
          wager_id: string
        }
        Insert: {
          agreed?: boolean
          user_id: string
          wager_id: string
        }
        Update: {
          agreed?: boolean
          user_id?: string
          wager_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wager_participants_wager_id_fkey"
            columns: ["wager_id"]
            isOneToOne: false
            referencedRelation: "wagers"
            referencedColumns: ["id"]
          },
        ]
      }
      wager_results: {
        Row: {
          resolved_at: string
          wager_id: string
          winner_user_ids: string[]
        }
        Insert: {
          resolved_at?: string
          wager_id: string
          winner_user_ids: string[]
        }
        Update: {
          resolved_at?: string
          wager_id?: string
          winner_user_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "wager_results_wager_id_fkey"
            columns: ["wager_id"]
            isOneToOne: true
            referencedRelation: "wagers"
            referencedColumns: ["id"]
          },
        ]
      }
      wagers: {
        Row: {
          created_at: string
          created_by: string
          custom_condition_text: string | null
          description: string
          id: string
          match_id: string
          round_index: number | null
          scope: Database["public"]["Enums"]["wager_scope"]
          status: Database["public"]["Enums"]["wager_status"]
          title: string
          win_condition: Database["public"]["Enums"]["win_condition"]
        }
        Insert: {
          created_at?: string
          created_by: string
          custom_condition_text?: string | null
          description: string
          id?: string
          match_id: string
          round_index?: number | null
          scope: Database["public"]["Enums"]["wager_scope"]
          status?: Database["public"]["Enums"]["wager_status"]
          title: string
          win_condition: Database["public"]["Enums"]["win_condition"]
        }
        Update: {
          created_at?: string
          created_by?: string
          custom_condition_text?: string | null
          description?: string
          id?: string
          match_id?: string
          round_index?: number | null
          scope?: Database["public"]["Enums"]["wager_scope"]
          status?: Database["public"]["Enums"]["wager_status"]
          title?: string
          win_condition?: Database["public"]["Enums"]["win_condition"]
        }
        Relationships: [
          {
            foreignKeyName: "wagers_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      archive_game_room: {
        Args: { _force?: boolean; _room_id: string }
        Returns: boolean
      }
      cleanup_expired_lobbies: { Args: never; Returns: undefined }
      cleanup_old_completed_games: { Args: never; Returns: undefined }
      cleanup_old_paused_games: { Args: never; Returns: undefined }
      compute_game_state_hash: {
        Args: {
          _current_player: number
          _deck: Json
          _discard_pile: Json
          _game_phase: string
          _players_data: Json
        }
        Returns: string
      }
      execute_game_move: {
        Args: {
          _action: string
          _card_index?: number
          _current_player?: number
          _deck?: Json
          _discard_pile?: Json
          _drawn_card?: Json
          _from_discard?: boolean
          _game_phase?: string
          _game_room_id: string
          _players_data?: Json
        }
        Returns: Json
      }
      execute_game_move_v2: {
        Args: {
          _action_type: string
          _card_index?: number
          _client_seq: number
          _current_player?: number
          _deck?: Json
          _discard_pile?: Json
          _expected_state_version: number
          _game_phase?: string
          _game_room_id: string
          _players_data?: Json
        }
        Returns: Json
      }
      generate_join_code: { Args: never; Returns: string }
      generate_tournament_code: { Args: never; Returns: string }
      get_game_state_snapshot: {
        Args: { _game_room_id: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_premium_user: { Args: { user_id: string }; Returns: boolean }
      join_game_by_code: { Args: { _join_code: string }; Returns: string }
      log_admin_action: {
        Args: {
          _action: string
          _metadata?: Json
          _resource_id?: string
          _resource_type?: string
        }
        Returns: undefined
      }
      regenerate_join_code: { Args: { _room_id: string }; Returns: string }
      restore_deleted: {
        Args: { _record_id: string; _table_name: string }
        Returns: boolean
      }
      seed_test_data: { Args: never; Returns: Json }
      soft_delete: {
        Args: { _record_id: string; _table_name: string }
        Returns: boolean
      }
      start_game_v2: { Args: { _game_room_id: string }; Returns: Json }
      user_game_rooms: { Args: { _user_id: string }; Returns: string[] }
      user_in_game_room: {
        Args: { _game_room_id: string; _user_id: string }
        Returns: boolean
      }
      validate_cards: { Args: { _cards: Json }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      subscription_tier: "free" | "premium"
      wager_scope: "match" | "round"
      wager_status: "proposed" | "active" | "resolved" | "cancelled"
      win_condition:
        | "match_lowest_total"
        | "match_most_pairs"
        | "match_fewest_flips"
        | "round_lowest_score"
        | "round_most_pairs"
        | "custom_text"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      subscription_tier: ["free", "premium"],
      wager_scope: ["match", "round"],
      wager_status: ["proposed", "active", "resolved", "cancelled"],
      win_condition: [
        "match_lowest_total",
        "match_most_pairs",
        "match_fewest_flips",
        "round_lowest_score",
        "round_most_pairs",
        "custom_text",
      ],
    },
  },
} as const
