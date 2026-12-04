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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      admin_activity_log: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          details: Json | null
          id: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target_user_id?: string | null
        }
        Relationships: []
      }
      admin_campaigns: {
        Row: {
          body: string
          channel: string
          created_at: string
          created_by: string | null
          error_message: string | null
          failed_count: number
          id: string
          recipient_count: number
          segment: string
          sent_count: number
          status: string
          subject: string | null
          target_user_ids: string[] | null
          template_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          channel?: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          failed_count?: number
          id?: string
          recipient_count?: number
          segment?: string
          sent_count?: number
          status?: string
          subject?: string | null
          target_user_ids?: string[] | null
          template_key?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          failed_count?: number
          id?: string
          recipient_count?: number
          segment?: string
          sent_count?: number
          status?: string
          subject?: string | null
          target_user_ids?: string[] | null
          template_key?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      admin_scopes: {
        Row: {
          created_at: string
          id: string
          scope: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          scope: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          scope?: string
          user_id?: string
        }
        Relationships: []
      }
      airtime_to_cash_requests: {
        Row: {
          admin_note: string | null
          airtime_amount: number
          created_at: string
          id: string
          network: string
          payout_amount: number
          phone_number: string
          processed_at: string | null
          rate_percent: number
          status: string
          transfer_reference: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          airtime_amount: number
          created_at?: string
          id?: string
          network: string
          payout_amount: number
          phone_number: string
          processed_at?: string | null
          rate_percent?: number
          status?: string
          transfer_reference?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          airtime_amount?: number
          created_at?: string
          id?: string
          network?: string
          payout_amount?: number
          phone_number?: string
          processed_at?: string | null
          rate_percent?: number
          status?: string
          transfer_reference?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ajo_groups: {
        Row: {
          contribution_amount: number
          created_at: string
          current_cycle: number
          frequency: string
          id: string
          members: NonNullable<Json>
          name: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contribution_amount: number
          created_at?: string
          current_cycle?: number
          frequency?: string
          id?: string
          members?: NonNullable<Json>
          name: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          contribution_amount?: number
          created_at?: string
          current_cycle?: number
          frequency?: string
          id?: string
          members?: NonNullable<Json>
          name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          bonus_popup_enabled: boolean
          bonus_popup_message: string | null
          bonus_popup_version: number
          created_at: string
          deposit_fee_enabled: boolean
          deposit_fee_percent: number
          feature_flags: NonNullable<Json>
          id: string
          nin_verification_required: boolean
          registration_bonus_amount: number
          registration_bonus_enabled: boolean
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bonus_popup_enabled?: boolean
          bonus_popup_message?: string | null
          bonus_popup_version?: number
          created_at?: string
          deposit_fee_enabled?: boolean
          deposit_fee_percent?: number
          feature_flags?: NonNullable<Json>
          id?: string
          nin_verification_required?: boolean
          registration_bonus_amount?: number
          registration_bonus_enabled?: boolean
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          bonus_popup_enabled?: boolean
          bonus_popup_message?: string | null
          bonus_popup_version?: number
          created_at?: string
          deposit_fee_enabled?: boolean
          deposit_fee_percent?: number
          feature_flags?: NonNullable<Json>
          id?: string
          nin_verification_required?: boolean
          registration_bonus_amount?: number
          registration_bonus_enabled?: boolean
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      bill_splits: {
        Row: {
          created_at: string
          id: string
          participants: NonNullable<Json>
          status: string
          title: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          participants?: NonNullable<Json>
          status?: string
          title: string
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          participants?: NonNullable<Json>
          status?: string
          title?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bulk_recharge_groups: {
        Row: {
          created_at: string
          id: string
          name: string
          next_run_date: string | null
          recipients: NonNullable<Json>
          schedule_frequency: string
          service_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          next_run_date?: string | null
          recipients?: NonNullable<Json>
          schedule_frequency?: string
          service_type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          next_run_date?: string | null
          recipients?: NonNullable<Json>
          schedule_frequency?: string
          service_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      business_debts: {
        Row: {
          amount_paid: number
          created_at: string
          customer_name: string
          customer_phone: string | null
          description: string | null
          due_date: string | null
          id: string
          status: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          status?: string
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_paid?: number
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      business_invoices: {
        Row: {
          business_name: string
          created_at: string
          customer_name: string
          customer_phone: string | null
          id: string
          invoice_number: string
          items: NonNullable<Json>
          notes: string | null
          status: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_name: string
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          id?: string
          invoice_number: string
          items?: NonNullable<Json>
          notes?: string | null
          status?: string
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          business_name?: string
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          id?: string
          invoice_number?: string
          items?: NonNullable<Json>
          notes?: string | null
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      deposit_fee_log: {
        Row: {
          balance_after: number | null
          created_at: string
          fee_amount: number
          fee_percent: number
          gross_amount: number
          id: string
          method: string
          net_amount: number
          reference: string | null
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after?: number | null
          created_at?: string
          fee_amount?: number
          fee_percent?: number
          gross_amount: number
          id?: string
          method: string
          net_amount: number
          reference?: string | null
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          balance_after?: number | null
          created_at?: string
          fee_amount?: number
          fee_percent?: number
          gross_amount?: number
          id?: string
          method?: string
          net_amount?: number
          reference?: string | null
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposit_fee_log_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      device_registrations: {
        Row: {
          attempts: number
          blocked: boolean
          blocked_reason: string | null
          created_at: string
          fingerprint: string
          id: string
          ip_address: string | null
          last_attempt_at: string
          phone_number: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          blocked?: boolean
          blocked_reason?: string | null
          created_at?: string
          fingerprint: string
          id?: string
          ip_address?: string | null
          last_attempt_at?: string
          phone_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          attempts?: number
          blocked?: boolean
          blocked_reason?: string | null
          created_at?: string
          fingerprint?: string
          id?: string
          ip_address?: string | null
          last_attempt_at?: string
          phone_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      email_change_requests: {
        Row: {
          attempts: number
          code: string
          created_at: string
          expires_at: string
          id: string
          new_email: string
          purpose: string
          updated_at: string
          user_id: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code: string
          created_at?: string
          expires_at: string
          id?: string
          new_email: string
          purpose?: string
          updated_at?: string
          user_id: string
          verified?: boolean
        }
        Update: {
          attempts?: number
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          new_email?: string
          purpose?: string
          updated_at?: string
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          metadata: Json | null
          recipient_email: string
          reference: string | null
          skipped_reason: string | null
          status: string
          subject: string | null
          template_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          recipient_email: string
          reference?: string | null
          skipped_reason?: string | null
          status: string
          subject?: string | null
          template_type: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          recipient_email?: string
          reference?: string | null
          skipped_reason?: string | null
          status?: string
          subject?: string | null
          template_type?: string
        }
        Relationships: []
      }
      email_settings: {
        Row: {
          admin_notify_email: string
          brand_name: string
          created_at: string
          dark_color: string
          footer_text: string | null
          from_address: string
          header_tagline: string | null
          id: string
          logo_emoji: string | null
          logo_url: string | null
          primary_color: string
          support_email: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notify_email?: string
          brand_name?: string
          created_at?: string
          dark_color?: string
          footer_text?: string | null
          from_address?: string
          header_tagline?: string | null
          id?: string
          logo_emoji?: string | null
          logo_url?: string | null
          primary_color?: string
          support_email?: string
          updated_at?: string
        }
        Update: {
          admin_notify_email?: string
          brand_name?: string
          created_at?: string
          dark_color?: string
          footer_text?: string | null
          from_address?: string
          header_tagline?: string | null
          id?: string
          logo_emoji?: string | null
          logo_url?: string | null
          primary_color?: string
          support_email?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          intro: string
          outro: string
          subject: string
          template_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          intro?: string
          outro?: string
          subject: string
          template_key: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          intro?: string
          outro?: string
          subject?: string
          template_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_collections: {
        Row: {
          amount: number
          created_at: string
          entries: NonNullable<Json>
          event_date: string | null
          id: string
          kind: string
          title: string
          updated_at: string
          user_id: string
          venue_or_note: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          entries?: NonNullable<Json>
          event_date?: string | null
          id?: string
          kind?: string
          title: string
          updated_at?: string
          user_id: string
          venue_or_note?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          entries?: NonNullable<Json>
          event_date?: string | null
          id?: string
          kind?: string
          title?: string
          updated_at?: string
          user_id?: string
          venue_or_note?: string | null
        }
        Relationships: []
      }
      favorite_numbers: {
        Row: {
          created_at: string
          id: string
          network: Database["public"]["Enums"]["network_provider"]
          nickname: string | null
          phone_number: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          network: Database["public"]["Enums"]["network_provider"]
          nickname?: string | null
          phone_number: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          network?: Database["public"]["Enums"]["network_provider"]
          nickname?: string | null
          phone_number?: string
          user_id?: string
        }
        Relationships: []
      }
      nin_verifications: {
        Row: {
          created_at: string
          expires_at: string
          full_name: string
          id: string
          nin: string
          phone_number: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          full_name: string
          id?: string
          nin: string
          phone_number: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          full_name?: string
          id?: string
          nin?: string
          phone_number?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          data: Json | null
          id: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          data?: Json | null
          id?: string
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          data?: Json | null
          id?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      otp_audit_log: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: Json | null
          phone_hash: string
          phone_hint: string | null
          purpose: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          metadata?: Json | null
          phone_hash: string
          phone_hint?: string | null
          purpose?: string | null
          reason?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json | null
          phone_hash?: string
          phone_hint?: string | null
          purpose?: string | null
          reason?: string | null
        }
        Relationships: []
      }
      otp_verifications: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          otp_code: string
          phone_number: string
          purpose: string
          verified: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          otp_code: string
          phone_number: string
          purpose: string
          verified?: boolean | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          otp_code?: string
          phone_number?: string
          purpose?: string
          verified?: boolean | null
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          amount: number | null
          created_at: string
          event_key: string
          event_type: string
          id: string
          payload: Json | null
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string
          event_key: string
          event_type: string
          id?: string
          payload?: Json | null
          reference?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string
          event_key?: string
          event_type?: string
          id?: string
          payload?: Json | null
          reference?: string | null
        }
        Relationships: []
      }
      popup_dismissals: {
        Row: {
          created_at: string
          id: string
          popup_key: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          popup_key: string
          user_id: string
          version?: number
        }
        Update: {
          created_at?: string
          id?: string
          popup_key?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          contact_email: string | null
          contact_email_verified: boolean
          created_at: string
          deletion_reason: string | null
          deletion_scheduled_at: string | null
          dva_account_name: string | null
          dva_account_number: string | null
          dva_bank_name: string | null
          email: string
          email_marketing_opt_in: boolean
          email_product_updates_opt_in: boolean
          email_promotions_opt_in: boolean
          full_name: string | null
          id: string
          nin_full_name: string | null
          nin_number: string | null
          nin_verified: boolean | null
          payment_email_locked: boolean | null
          paystack_customer_code: string | null
          phone_number: string | null
          phone_verified: boolean | null
          referral_code: string | null
          referred_by: string | null
          security_answer: string | null
          security_question: string | null
          suspended: boolean
          suspended_at: string | null
          suspended_reason: string | null
          total_referral_earnings: number | null
          unsubscribe_token: string | null
          updated_at: string
          user_id: string
          wallet_balance: number | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          contact_email?: string | null
          contact_email_verified?: boolean
          created_at?: string
          deletion_reason?: string | null
          deletion_scheduled_at?: string | null
          dva_account_name?: string | null
          dva_account_number?: string | null
          dva_bank_name?: string | null
          email: string
          email_marketing_opt_in?: boolean
          email_product_updates_opt_in?: boolean
          email_promotions_opt_in?: boolean
          full_name?: string | null
          id?: string
          nin_full_name?: string | null
          nin_number?: string | null
          nin_verified?: boolean | null
          payment_email_locked?: boolean | null
          paystack_customer_code?: string | null
          phone_number?: string | null
          phone_verified?: boolean | null
          referral_code?: string | null
          referred_by?: string | null
          security_answer?: string | null
          security_question?: string | null
          suspended?: boolean
          suspended_at?: string | null
          suspended_reason?: string | null
          total_referral_earnings?: number | null
          unsubscribe_token?: string | null
          updated_at?: string
          user_id: string
          wallet_balance?: number | null
        }
        Update: {
          avatar_url?: string | null
          contact_email?: string | null
          contact_email_verified?: boolean
          created_at?: string
          deletion_reason?: string | null
          deletion_scheduled_at?: string | null
          dva_account_name?: string | null
          dva_account_number?: string | null
          dva_bank_name?: string | null
          email?: string
          email_marketing_opt_in?: boolean
          email_product_updates_opt_in?: boolean
          email_promotions_opt_in?: boolean
          full_name?: string | null
          id?: string
          nin_full_name?: string | null
          nin_number?: string | null
          nin_verified?: boolean | null
          payment_email_locked?: boolean | null
          paystack_customer_code?: string | null
          phone_number?: string | null
          phone_verified?: boolean | null
          referral_code?: string | null
          referred_by?: string | null
          security_answer?: string | null
          security_question?: string | null
          suspended?: boolean
          suspended_at?: string | null
          suspended_reason?: string | null
          total_referral_earnings?: number | null
          unsubscribe_token?: string | null
          updated_at?: string
          user_id?: string
          wallet_balance?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      rate_limit_attempts: {
        Row: {
          attempt_count: number
          created_at: string
          endpoint: string
          id: string
          identifier: string
          locked_until: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          created_at?: string
          endpoint: string
          id?: string
          identifier: string
          locked_until?: string | null
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          endpoint?: string
          id?: string
          identifier?: string
          locked_until?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      recovery_actions: {
        Row: {
          action: string
          actor_user_id: string | null
          amount: number | null
          channel: string | null
          created_at: string
          id: string
          message: string | null
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          amount?: number | null
          channel?: string | null
          created_at?: string
          id?: string
          message?: string | null
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          amount?: number | null
          channel?: string | null
          created_at?: string
          id?: string
          message?: string | null
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recovery_actions_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_rewards: {
        Row: {
          created_at: string
          id: string
          referred_id: string
          referrer_id: string
          reward_amount: number
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          referred_id: string
          referrer_id: string
          reward_amount: number
          transaction_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          referred_id?: string
          referrer_id?: string
          reward_amount?: number
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_rewards_referred_id_fkey"
            columns: ["referred_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_rewards_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_rewards_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_profiles: {
        Row: {
          business_phone: string | null
          created_at: string
          default_markup_percent: number
          enabled: boolean
          id: string
          shop_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_phone?: string | null
          created_at?: string
          default_markup_percent?: number
          enabled?: boolean
          id?: string
          shop_name?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          business_phone?: string | null
          created_at?: string
          default_markup_percent?: number
          enabled?: boolean
          id?: string
          shop_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reward_ledger: {
        Row: {
          created_at: string
          description: string
          id: string
          kind: string
          points: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          kind: string
          points: number
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          kind?: string
          points?: number
          user_id?: string
        }
        Relationships: []
      }
      savings_goals: {
        Row: {
          category: string
          created_at: string
          current_amount: number
          id: string
          status: string
          target_amount: number
          target_date: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          current_amount?: number
          id?: string
          status?: string
          target_amount: number
          target_date?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          current_amount?: number
          id?: string
          status?: string
          target_amount?: number
          target_date?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      savings_transactions: {
        Row: {
          amount: number
          created_at: string
          goal_id: string
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          goal_id: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          goal_id?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_transactions_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "savings_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      service_orders: {
        Row: {
          admin_note: string | null
          amount: number
          category: string
          created_at: string
          delivery_output: string | null
          details: NonNullable<Json>
          id: string
          processed_at: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          category: string
          created_at?: string
          delivery_output?: string | null
          details?: NonNullable<Json>
          id?: string
          processed_at?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          category?: string
          created_at?: string
          delivery_output?: string | null
          details?: NonNullable<Json>
          id?: string
          processed_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          api_response: Json | null
          balance_after: number | null
          balance_before: number | null
          cable_plan: string | null
          cable_provider: Database["public"]["Enums"]["cable_provider"] | null
          cable_smartcard: string | null
          created_at: string
          data_plan: string | null
          description: string | null
          electricity_provider:
            | Database["public"]["Enums"]["electricity_provider"]
            | null
          id: string
          meter_number: string | null
          meter_type: string | null
          network: Database["public"]["Enums"]["network_provider"] | null
          paystack_access_code: string | null
          paystack_reference: string | null
          phone_number: string | null
          status: Database["public"]["Enums"]["transaction_status"]
          token: string | null
          transaction_type: Database["public"]["Enums"]["transaction_type"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          api_response?: Json | null
          balance_after?: number | null
          balance_before?: number | null
          cable_plan?: string | null
          cable_provider?: Database["public"]["Enums"]["cable_provider"] | null
          cable_smartcard?: string | null
          created_at?: string
          data_plan?: string | null
          description?: string | null
          electricity_provider?:
            | Database["public"]["Enums"]["electricity_provider"]
            | null
          id?: string
          meter_number?: string | null
          meter_type?: string | null
          network?: Database["public"]["Enums"]["network_provider"] | null
          paystack_access_code?: string | null
          paystack_reference?: string | null
          phone_number?: string | null
          status?: Database["public"]["Enums"]["transaction_status"]
          token?: string | null
          transaction_type: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          api_response?: Json | null
          balance_after?: number | null
          balance_before?: number | null
          cable_plan?: string | null
          cable_provider?: Database["public"]["Enums"]["cable_provider"] | null
          cable_smartcard?: string | null
          created_at?: string
          data_plan?: string | null
          description?: string | null
          electricity_provider?:
            | Database["public"]["Enums"]["electricity_provider"]
            | null
          id?: string
          meter_number?: string | null
          meter_type?: string | null
          network?: Database["public"]["Enums"]["network_provider"] | null
          paystack_access_code?: string | null
          paystack_reference?: string | null
          phone_number?: string | null
          status?: Database["public"]["Enums"]["transaction_status"]
          token?: string | null
          transaction_type?: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_rewards: {
        Row: {
          created_at: string
          current_streak: number
          id: string
          last_checkin_date: string | null
          longest_streak: number
          loyalty_bonuses_claimed: number
          points_balance: number
          total_points_earned: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_streak?: number
          id?: string
          last_checkin_date?: string | null
          longest_streak?: number
          loyalty_bonuses_claimed?: number
          points_balance?: number
          total_points_earned?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_streak?: number
          id?: string
          last_checkin_date?: string | null
          longest_streak?: number
          loyalty_bonuses_claimed?: number
          points_balance?: number
          total_points_earned?: number
          updated_at?: string
          user_id?: string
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
        ComputedFields: never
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_wallet: {
        Args: { p_amount: number; p_profile_id: string; p_reason: string }
        Returns: number
      }
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      admin_set_scopes: {
        Args: { _scopes: string[]; _user_id: string }
        Returns: undefined
      }
      can_transact: {
        Args: { _user_id: string }
        Returns: {
          allowed: boolean
          reason: string
        }[]
      }
      claim_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_daily_checkin: { Args: { p_user_id: string }; Returns: Json }
      claim_loyalty_punch_bonus: { Args: { p_user_id: string }; Returns: Json }
      cleanup_expired_otps: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      credit_wallet: {
        Args: { p_amount: number; p_profile_id: string }
        Returns: number
      }
      debit_wallet: {
        Args: { p_amount: number; p_profile_id: string }
        Returns: {
          new_balance: number
          success: boolean
        }[]
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_admin_scope: {
        Args: { _scope: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      place_service_order: {
        Args: {
          p_amount: number
          p_category: string
          p_details?: Json
          p_title: string
          p_user_id: string
        }
        Returns: Json
      }
      process_airtime_to_cash: {
        Args: {
          p_admin_note?: string
          p_decision: string
          p_request_id: string
        }
        Returns: Json
      }
      process_service_order: {
        Args: {
          p_admin_note?: string
          p_decision: string
          p_delivery_output?: string
          p_order_id: string
        }
        Returns: Json
      }
      redeem_reward_points: {
        Args: { p_points: number; p_user_id: string }
        Returns: Json
      }
      resolve_referral_code: { Args: { _code: string }; Returns: string }
      savings_deposit: {
        Args: { p_amount: number; p_goal_id: string; p_user_id: string }
        Returns: Json
      }
      savings_withdraw: {
        Args: { p_amount: number; p_goal_id: string; p_user_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      cable_provider: "dstv" | "gotv" | "startimes"
      electricity_provider:
        | "ekedc"
        | "ikedc"
        | "aedc"
        | "phedc"
        | "kedco"
        | "ibedc"
        | "eedc"
        | "bedc"
        | "jedc"
        | "kaedco"
        | "yedc"
      network_provider: "mtn" | "glo" | "airtel" | "9mobile"
      transaction_status:
        | "pending"
        | "processing"
        | "completed"
        | "failed"
        | "refunded"
      transaction_type:
        | "airtime"
        | "data"
        | "electricity"
        | "cable_tv"
        | "internet"
        | "wallet_topup"
        | "verification"
        | "exam_pin"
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
      cable_provider: ["dstv", "gotv", "startimes"],
      electricity_provider: [
        "ekedc",
        "ikedc",
        "aedc",
        "phedc",
        "kedco",
        "ibedc",
        "eedc",
        "bedc",
        "jedc",
        "kaedco",
        "yedc",
      ],
      network_provider: ["mtn", "glo", "airtel", "9mobile"],
      transaction_status: [
        "pending",
        "processing",
        "completed",
        "failed",
        "refunded",
      ],
      transaction_type: [
        "airtime",
        "data",
        "electricity",
        "cable_tv",
        "internet",
        "wallet_topup",
        "verification",
        "exam_pin",
      ],
    },
  },
} as const
