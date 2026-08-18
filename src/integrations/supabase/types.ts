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
      admin_order_views: {
        Row: {
          admin_id: string
          created_at: string
          id: string
          last_viewed_at: string
          order_id: string
          updated_at: string
        }
        Insert: {
          admin_id: string
          created_at?: string
          id?: string
          last_viewed_at?: string
          order_id: string
          updated_at?: string
        }
        Update: {
          admin_id?: string
          created_at?: string
          id?: string
          last_viewed_at?: string
          order_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          comment: string
          created_at: string
          has_been_edited: boolean
          id: string
          is_anonymous: boolean
          order_id: string | null
          photo_url: string | null
          rating: number
          user_id: string
        }
        Insert: {
          comment: string
          created_at?: string
          has_been_edited?: boolean
          id?: string
          is_anonymous?: boolean
          order_id?: string | null
          photo_url?: string | null
          rating: number
          user_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          has_been_edited?: boolean
          id?: string
          is_anonymous?: boolean
          order_id?: string | null
          photo_url?: string | null
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          price: number
          product_id: string
          product_name: string
          quantity: number
          variant_id: string | null
          variant_type: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          price: number
          product_id: string
          product_name: string
          quantity: number
          variant_id?: string | null
          variant_type?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          price?: number
          product_id?: string
          product_name?: string
          quantity?: number
          variant_id?: string | null
          variant_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_messages: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          is_admin: boolean
          message: string
          order_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_admin?: boolean
          message: string
          order_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_admin?: boolean
          message?: string
          order_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          id: string
          payment_status: string
          points_earned: number
          shipping_address: string | null
          shipping_city: string | null
          shipping_country: string | null
          shipping_email: string | null
          shipping_phone: string | null
          shipping_state: string | null
          shipping_zip: string | null
          status: string
          stock_deducted: boolean
          total_amount: number
          tracking_number: string | null
          tracking_url: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          payment_status?: string
          points_earned?: number
          shipping_address?: string | null
          shipping_city?: string | null
          shipping_country?: string | null
          shipping_email?: string | null
          shipping_phone?: string | null
          shipping_state?: string | null
          shipping_zip?: string | null
          status?: string
          stock_deducted?: boolean
          total_amount: number
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          payment_status?: string
          points_earned?: number
          shipping_address?: string | null
          shipping_city?: string | null
          shipping_country?: string | null
          shipping_email?: string | null
          shipping_phone?: string | null
          shipping_state?: string | null
          shipping_zip?: string | null
          status?: string
          stock_deducted?: boolean
          total_amount?: number
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      product_variants: {
        Row: {
          created_at: string
          id: string
          image: string | null
          is_available: boolean
          price: number
          product_id: string
          stock_quantity: number
          updated_at: string
          variant_name: string | null
          variant_type: string
        }
        Insert: {
          created_at?: string
          id?: string
          image?: string | null
          is_available?: boolean
          price: number
          product_id: string
          stock_quantity?: number
          updated_at?: string
          variant_name?: string | null
          variant_type: string
        }
        Update: {
          created_at?: string
          id?: string
          image?: string | null
          is_available?: boolean
          price?: number
          product_id?: string
          stock_quantity?: number
          updated_at?: string
          variant_name?: string | null
          variant_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          image: string[] | null
          is_available: boolean
          is_best_seller: boolean
          is_visible: boolean
          name: string
          price: number
          stock_quantity: number
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          id: string
          image?: string[] | null
          is_available?: boolean
          is_best_seller?: boolean
          is_visible?: boolean
          name: string
          price: number
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          image?: string[] | null
          is_available?: boolean
          is_best_seller?: boolean
          is_visible?: boolean
          name?: string
          price?: number
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          birthday: string | null
          birthday_changes_count: number | null
          created_at: string
          default_shipping_address: string | null
          default_shipping_city: string | null
          default_shipping_country: string | null
          default_shipping_email: string | null
          default_shipping_phone: string | null
          default_shipping_state: string | null
          default_shipping_zip: string | null
          email: string
          facebook_link: string | null
          first_name: string | null
          id: string
          instagram_link: string | null
          last_name: string | null
          nickname: string | null
          phone: string | null
          points: number
          tiktok_link: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          birthday?: string | null
          birthday_changes_count?: number | null
          created_at?: string
          default_shipping_address?: string | null
          default_shipping_city?: string | null
          default_shipping_country?: string | null
          default_shipping_email?: string | null
          default_shipping_phone?: string | null
          default_shipping_state?: string | null
          default_shipping_zip?: string | null
          email: string
          facebook_link?: string | null
          first_name?: string | null
          id?: string
          instagram_link?: string | null
          last_name?: string | null
          nickname?: string | null
          phone?: string | null
          points?: number
          tiktok_link?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          birthday?: string | null
          birthday_changes_count?: number | null
          created_at?: string
          default_shipping_address?: string | null
          default_shipping_city?: string | null
          default_shipping_country?: string | null
          default_shipping_email?: string | null
          default_shipping_phone?: string | null
          default_shipping_state?: string | null
          default_shipping_zip?: string | null
          email?: string
          facebook_link?: string | null
          first_name?: string | null
          id?: string
          instagram_link?: string | null
          last_name?: string | null
          nickname?: string | null
          phone?: string | null
          points?: number
          tiktok_link?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      site_images: {
        Row: {
          alt_text: string | null
          created_at: string
          description: string | null
          id: string
          image_key: string
          image_url: string
          updated_at: string
        }
        Insert: {
          alt_text?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_key: string
          image_url: string
          updated_at?: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_key?: string
          image_url?: string
          updated_at?: string
        }
        Relationships: []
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
      voucher_usage: {
        Row: {
          id: string
          used_at: string
          user_id: string
          voucher_id: string
        }
        Insert: {
          id?: string
          used_at?: string
          user_id: string
          voucher_id: string
        }
        Update: {
          id?: string
          used_at?: string
          user_id?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voucher_usage_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      vouchers: {
        Row: {
          code: string
          created_at: string
          discount_amount: number | null
          discount_percentage: number
          expires_at: string
          id: string
          is_used: boolean
          minimum_spend: number | null
          usage_limit: number | null
          used_count: number
          user_id: string | null
          uses_per_account: number | null
          valid_from: string | null
          voucher_type: string
        }
        Insert: {
          code: string
          created_at?: string
          discount_amount?: number | null
          discount_percentage: number
          expires_at: string
          id?: string
          is_used?: boolean
          minimum_spend?: number | null
          usage_limit?: number | null
          used_count?: number
          user_id?: string | null
          uses_per_account?: number | null
          valid_from?: string | null
          voucher_type: string
        }
        Update: {
          code?: string
          created_at?: string
          discount_amount?: number | null
          discount_percentage?: number
          expires_at?: string
          id?: string
          is_used?: boolean
          minimum_spend?: number | null
          usage_limit?: number | null
          used_count?: number
          user_id?: string | null
          uses_per_account?: number | null
          valid_from?: string | null
          voucher_type?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      decrement_product_stock: {
        Args: { _product_id: string; _qty: number }
        Returns: boolean
      }
      decrement_variant_stock: {
        Args: { _qty: number; _variant_id: string }
        Returns: boolean
      }
      generate_birthday_vouchers: { Args: never; Returns: undefined }
      get_custom_catalogue: {
        Args: never
        Returns: {
          id: string
          image: string[]
          is_available: boolean
          name: string
          stock_quantity: number
        }[]
      }
      get_public_feedback: {
        Args: never
        Returns: {
          comment: string
          created_at: string
          has_been_edited: boolean
          id: string
          is_anonymous: boolean
          order_id: string
          photo_url: string
          rating: number
          reviewer_first_name: string
          reviewer_last_name: string
          reviewer_nickname: string
        }[]
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      restore_product_stock: {
        Args: { _product_id: string; _qty: number }
        Returns: undefined
      }
      restore_variant_stock: {
        Args: { _qty: number; _variant_id: string }
        Returns: undefined
      }
      user_owns_order: {
        Args: { _order_id: string; _user_id: string }
        Returns: boolean
      }
      validate_voucher_code: {
        Args: { _code: string; _order_subtotal: number; _user_id: string }
        Returns: {
          discount_amount: number
          discount_percentage: number
          error_message: string
          is_valid: boolean
          voucher_id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "customer"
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
      app_role: ["admin", "customer"],
    },
  },
} as const
