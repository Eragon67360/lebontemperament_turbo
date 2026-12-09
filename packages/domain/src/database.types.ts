export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)";
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      activities: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          metadata: Json | null;
          target_id: string | null;
          title: string;
          type: Database["public"]["Enums"]["activity_type"];
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          metadata?: Json | null;
          target_id?: string | null;
          title: string;
          type: Database["public"]["Enums"]["activity_type"];
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          metadata?: Json | null;
          target_id?: string | null;
          title?: string;
          type?: Database["public"]["Enums"]["activity_type"];
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "activities_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      anniversary_archives: {
        Row: {
          created_at: string | null;
          description: string;
          file_size: string;
          file_url: string;
          id: string;
          is_visible: boolean | null;
          theme: string;
          title: string;
          type: string;
          updated_at: string | null;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          description: string;
          file_size: string;
          file_url: string;
          id?: string;
          is_visible?: boolean | null;
          theme: string;
          title: string;
          type: string;
          updated_at?: string | null;
          year: number;
        };
        Update: {
          created_at?: string | null;
          description?: string;
          file_size?: string;
          file_url?: string;
          id?: string;
          is_visible?: boolean | null;
          theme?: string;
          title?: string;
          type?: string;
          updated_at?: string | null;
          year?: number;
        };
        Relationships: [];
      };
      anniversary_audio_memories: {
        Row: {
          audio_url: string;
          created_at: string | null;
          description: string;
          display_order: number;
          duration: string;
          id: string;
          is_visible: boolean | null;
          speaker_name: string | null;
          title: string;
          updated_at: string | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          audio_url: string;
          created_at?: string | null;
          description: string;
          display_order: number;
          duration: string;
          id?: string;
          is_visible?: boolean | null;
          speaker_name?: string | null;
          title: string;
          updated_at?: string | null;
          year?: number | null;
        };
        Update: {
          audio_url?: string;
          created_at?: string | null;
          description?: string;
          display_order?: number;
          duration?: string;
          id?: string;
          is_visible?: boolean | null;
          speaker_name?: string | null;
          title?: string;
          updated_at?: string | null;
          year?: number | null;
        };
        Relationships: [];
      };
      anniversary_form_config: {
        Row: {
          created_at: string | null;
          email_label: string | null;
          id: string;
          is_enabled: boolean | null;
          message_label: string | null;
          name_label: string | null;
          section_description: string;
          section_title: string;
          submit_button_text: string | null;
          success_message: string | null;
          updated_at: string | null;
          year_label: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          email_label?: string | null;
          id?: string;
          is_enabled?: boolean | null;
          message_label?: string | null;
          name_label?: string | null;
          section_description?: string;
          section_title?: string;
          submit_button_text?: string | null;
          success_message?: string | null;
          updated_at?: string | null;
          year_label?: string | null;
        };
        Update: {
          created_at?: string | null;
          email_label?: string | null;
          id?: string;
          is_enabled?: boolean | null;
          message_label?: string | null;
          name_label?: string | null;
          section_description?: string;
          section_title?: string;
          submit_button_text?: string | null;
          success_message?: string | null;
          updated_at?: string | null;
          year_label?: string | null;
        };
        Relationships: [];
      };
      anniversary_hero: {
        Row: {
          created_at: string | null;
          cta_target_section: string | null;
          cta_text: string | null;
          description: string | null;
          enable_intro_animation: boolean | null;
          hero_number: string;
          hero_subtitle: string;
          id: string;
          skip_button_text: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          cta_target_section?: string | null;
          cta_text?: string | null;
          description?: string | null;
          enable_intro_animation?: boolean | null;
          hero_number?: string;
          hero_subtitle?: string;
          id?: string;
          skip_button_text?: string | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          cta_target_section?: string | null;
          cta_text?: string | null;
          description?: string | null;
          enable_intro_animation?: boolean | null;
          hero_number?: string;
          hero_subtitle?: string;
          id?: string;
          skip_button_text?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      anniversary_hero_stats: {
        Row: {
          created_at: string;
          display_order: number;
          icon_name: string;
          id: string;
          is_visible: boolean;
          label: string;
          number: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_order?: number;
          icon_name: string;
          id?: string;
          is_visible?: boolean;
          label: string;
          number: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          icon_name?: string;
          id?: string;
          is_visible?: boolean;
          label?: string;
          number?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      anniversary_memories: {
        Row: {
          created_at: string | null;
          email: string | null;
          id: string;
          is_approved: boolean | null;
          is_featured: boolean | null;
          message: string;
          name: string;
          updated_at: string | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          email?: string | null;
          id?: string;
          is_approved?: boolean | null;
          is_featured?: boolean | null;
          message: string;
          name: string;
          updated_at?: string | null;
          year?: number | null;
        };
        Update: {
          created_at?: string | null;
          email?: string | null;
          id?: string;
          is_approved?: boolean | null;
          is_featured?: boolean | null;
          message?: string;
          name?: string;
          updated_at?: string | null;
          year?: number | null;
        };
        Relationships: [];
      };
      anniversary_navigation_cards: {
        Row: {
          created_at: string | null;
          description: string;
          display_order: number;
          icon_name: string;
          id: string;
          is_visible: boolean | null;
          target_section_id: string;
          title: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          description: string;
          display_order: number;
          icon_name: string;
          id?: string;
          is_visible?: boolean | null;
          target_section_id: string;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string;
          display_order?: number;
          icon_name?: string;
          id?: string;
          is_visible?: boolean | null;
          target_section_id?: string;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      anniversary_photos: {
        Row: {
          category: string;
          created_at: string | null;
          description: string | null;
          display_order: number;
          id: string;
          image_url: string;
          is_visible: boolean | null;
          title: string;
          updated_at: string | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string | null;
          description?: string | null;
          display_order: number;
          id?: string;
          image_url: string;
          is_visible?: boolean | null;
          title: string;
          updated_at?: string | null;
          year?: number | null;
        };
        Update: {
          category?: string;
          created_at?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          image_url?: string;
          is_visible?: boolean | null;
          title?: string;
          updated_at?: string | null;
          year?: number | null;
        };
        Relationships: [];
      };
      anniversary_timeline_events: {
        Row: {
          created_at: string | null;
          description: string;
          display_order: number;
          icon_name: string;
          id: string;
          is_visible: boolean | null;
          title: string;
          updated_at: string | null;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          description: string;
          display_order: number;
          icon_name: string;
          id?: string;
          is_visible?: boolean | null;
          title: string;
          updated_at?: string | null;
          year: number;
        };
        Update: {
          created_at?: string | null;
          description?: string;
          display_order?: number;
          icon_name?: string;
          id?: string;
          is_visible?: boolean | null;
          title?: string;
          updated_at?: string | null;
          year?: number;
        };
        Relationships: [];
      };
      anniversary_videos: {
        Row: {
          category: string;
          created_at: string | null;
          description: string;
          display_order: number;
          id: string;
          is_visible: boolean | null;
          thumbnail_url: string;
          title: string;
          updated_at: string | null;
          video_url: string | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string | null;
          description: string;
          display_order: number;
          id?: string;
          is_visible?: boolean | null;
          thumbnail_url: string;
          title: string;
          updated_at?: string | null;
          video_url?: string | null;
          year?: number | null;
        };
        Update: {
          category?: string;
          created_at?: string | null;
          description?: string;
          display_order?: number;
          id?: string;
          is_visible?: boolean | null;
          thumbnail_url?: string;
          title?: string;
          updated_at?: string | null;
          video_url?: string | null;
          year?: number | null;
        };
        Relationships: [];
      };
      bug_messages: {
        Row: {
          bug_report_id: string;
          created_at: string;
          id: string;
          is_read: boolean;
          message: string;
          receiver_id: string | null;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          bug_report_id: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message: string;
          receiver_id?: string | null;
          sender_id: string;
        };
        Update: {
          bug_report_id?: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message?: string;
          receiver_id?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bug_messages_bug_report_id_fkey";
            columns: ["bug_report_id"];
            isOneToOne: false;
            referencedRelation: "bug_reports";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bug_messages_receiver_id_fkey";
            columns: ["receiver_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bug_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      bug_reports: {
        Row: {
          app_info: string | null;
          created_at: string;
          description: string;
          id: string;
          is_read: boolean | null;
          reported_by: string;
          resolved_at: string | null;
          screenshot_paths: string[];
          source: string;
          status: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          app_info?: string | null;
          created_at?: string;
          description: string;
          id?: string;
          is_read?: boolean | null;
          reported_by: string;
          resolved_at?: string | null;
          screenshot_paths?: string[];
          source?: string;
          status?: string | null;
          title: string;
        };
        Update: {
          app_info?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          is_read?: boolean | null;
          reported_by?: string;
          resolved_at?: string | null;
          screenshot_paths?: string[];
          source?: string;
          status?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bug_reports_reported_by_fkey";
            columns: ["reported_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cas: {
        Row: {
          created_at: string;
          created_by: string | null;
          date_from: string;
          file_url: string | null;
          id: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          date_from: string;
          file_url?: string | null;
          id?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          date_from?: string;
          file_url?: string | null;
          id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      concerts: {
        Row: {
          additional_informations: string | null;
          affiche: string | null;
          city: string | null;
          context: string;
          country: string | null;
          created_at: string | null;
          created_by: string | null;
          date: string;
          event_data_generated_at: string | null;
          id: string;
          is_free: boolean | null;
          name: string | null;
          place: string;
          postal_code: string | null;
          price: number | null;
          related_link: string | null;
          street_address: string | null;
          time: string;
          tour_id: string | null;
          updated_at: string | null;
          venue_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          additional_informations?: string | null;
          affiche?: string | null;
          city?: string | null;
          context: string;
          country?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          date: string;
          event_data_generated_at?: string | null;
          id?: string;
          is_free?: boolean | null;
          name?: string | null;
          place: string;
          postal_code?: string | null;
          price?: number | null;
          related_link?: string | null;
          street_address?: string | null;
          time: string;
          tour_id?: string | null;
          updated_at?: string | null;
          venue_name?: string | null;
        };
        Update: {
          additional_informations?: string | null;
          affiche?: string | null;
          city?: string | null;
          context?: string;
          country?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          date?: string;
          event_data_generated_at?: string | null;
          id?: string;
          is_free?: boolean | null;
          name?: string | null;
          place?: string;
          postal_code?: string | null;
          price?: number | null;
          related_link?: string | null;
          street_address?: string | null;
          time?: string;
          tour_id?: string | null;
          updated_at?: string | null;
          venue_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "concerts_tour_id_fkey";
            columns: ["tour_id"];
            isOneToOne: false;
            referencedRelation: "tours";
            referencedColumns: ["id"];
          },
        ];
      };
      content_revisions: {
        Row: {
          changed_at: string;
          changed_by: string | null;
          id: number;
          old_row: NonNullable<Json>;
          operation: string;
          row_id: string;
          table_name: string;
        };
        ComputedFields: never;
        Insert: {
          changed_at?: string;
          changed_by?: string | null;
          id?: never;
          old_row: NonNullable<Json>;
          operation: string;
          row_id: string;
          table_name: string;
        };
        Update: {
          changed_at?: string;
          changed_by?: string | null;
          id?: never;
          old_row?: NonNullable<Json>;
          operation?: string;
          row_id?: string;
          table_name?: string;
        };
        Relationships: [];
      };
      deliveries: {
        Row: {
          created_at: string | null;
          current_recipient_id: string | null;
          delay_minutes: number | null;
          driver_id: string;
          expires_at: string;
          id: string;
          is_delayed: boolean;
          is_tracking_active: boolean;
          latitude: number | null;
          longitude: number | null;
          problem_message: string | null;
          public_token: string;
          scheduled_at: string | null;
          scheduled_end_at: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          current_recipient_id?: string | null;
          delay_minutes?: number | null;
          driver_id: string;
          expires_at: string;
          id?: string;
          is_delayed?: boolean;
          is_tracking_active?: boolean;
          latitude?: number | null;
          longitude?: number | null;
          problem_message?: string | null;
          public_token: string;
          scheduled_at?: string | null;
          scheduled_end_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          current_recipient_id?: string | null;
          delay_minutes?: number | null;
          driver_id?: string;
          expires_at?: string;
          id?: string;
          is_delayed?: boolean;
          is_tracking_active?: boolean;
          latitude?: number | null;
          longitude?: number | null;
          problem_message?: string | null;
          public_token?: string;
          scheduled_at?: string | null;
          scheduled_end_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "deliveries_current_recipient_id_fkey";
            columns: ["current_recipient_id"];
            isOneToOne: false;
            referencedRelation: "delivery_recipients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deliveries_driver_id_fkey";
            columns: ["driver_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      delivery_code_attempts: {
        Row: {
          attempted_at: string;
          client_key: string;
          id: number;
        };
        ComputedFields: never;
        Insert: {
          attempted_at?: string;
          client_key: string;
          id?: never;
        };
        Update: {
          attempted_at?: string;
          client_key?: string;
          id?: never;
        };
        Relationships: [];
      };
      delivery_devices: {
        Row: {
          created_at: string;
          fcm_token: string;
          id: string;
          platform: string | null;
          recipient_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          fcm_token: string;
          id?: string;
          platform?: string | null;
          recipient_id: string;
        };
        Update: {
          created_at?: string;
          fcm_token?: string;
          id?: string;
          platform?: string | null;
          recipient_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "delivery_devices_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "delivery_recipients";
            referencedColumns: ["id"];
          },
        ];
      };
      delivery_recipients: {
        Row: {
          address: string | null;
          code: string;
          delivered_at: string | null;
          delivery_id: string;
          eta_arrival_sms_sent_at: string | null;
          id: string;
          invited_at: string | null;
          label: string;
          latitude: number | null;
          longitude: number | null;
          phone_number: string | null;
          public_token: string;
          scheduled_at: string | null;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          code?: string;
          delivered_at?: string | null;
          delivery_id: string;
          eta_arrival_sms_sent_at?: string | null;
          id?: string;
          invited_at?: string | null;
          label: string;
          latitude?: number | null;
          longitude?: number | null;
          phone_number?: string | null;
          public_token: string;
          scheduled_at?: string | null;
          sort_order?: number;
        };
        Update: {
          address?: string | null;
          code?: string;
          delivered_at?: string | null;
          delivery_id?: string;
          eta_arrival_sms_sent_at?: string | null;
          id?: string;
          invited_at?: string | null;
          label?: string;
          latitude?: number | null;
          longitude?: number | null;
          phone_number?: string | null;
          public_token?: string;
          scheduled_at?: string | null;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "delivery_recipients_delivery_id_fkey";
            columns: ["delivery_id"];
            isOneToOne: false;
            referencedRelation: "deliveries";
            referencedColumns: ["id"];
          },
        ];
      };
      document_collections: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          label: string;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          label: string;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          label?: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      donation_receipt_seq: {
        Row: {
          next_val: number;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          next_val?: number;
          year: number;
        };
        Update: {
          next_val?: number;
          year?: number;
        };
        Relationships: [];
      };
      donations: {
        Row: {
          amount_cents: number;
          created_at: string | null;
          currency: string;
          donor_id: string;
          email_sent_at: string | null;
          id: string;
          pdf_storage_path: string | null;
          receipt_number: string;
          stripe_checkout_session_id: string;
          stripe_payment_intent_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          created_at?: string | null;
          currency?: string;
          donor_id: string;
          email_sent_at?: string | null;
          id?: string;
          pdf_storage_path?: string | null;
          receipt_number: string;
          stripe_checkout_session_id: string;
          stripe_payment_intent_id?: string | null;
        };
        Update: {
          amount_cents?: number;
          created_at?: string | null;
          currency?: string;
          donor_id?: string;
          email_sent_at?: string | null;
          id?: string;
          pdf_storage_path?: string | null;
          receipt_number?: string;
          stripe_checkout_session_id?: string;
          stripe_payment_intent_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "donations_donor_id_fkey";
            columns: ["donor_id"];
            isOneToOne: false;
            referencedRelation: "donors";
            referencedColumns: ["id"];
          },
        ];
      };
      donors: {
        Row: {
          address_line1: string;
          address_line2: string | null;
          city: string;
          country: string;
          created_at: string | null;
          email: string;
          first_name: string;
          id: string;
          last_name: string;
          postal_code: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          address_line1: string;
          address_line2?: string | null;
          city: string;
          country?: string;
          created_at?: string | null;
          email: string;
          first_name: string;
          id?: string;
          last_name: string;
          postal_code: string;
          updated_at?: string | null;
        };
        Update: {
          address_line1?: string;
          address_line2?: string | null;
          city?: string;
          country?: string;
          created_at?: string | null;
          email?: string;
          first_name?: string;
          id?: string;
          last_name?: string;
          postal_code?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      drive_folders: {
        Row: {
          created_at: string;
          display_order: number;
          folder_id: string;
          id: string;
          label: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_order?: number;
          folder_id: string;
          id?: string;
          label: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          folder_id?: string;
          id?: string;
          label?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      drive_index_nodes: {
        Row: {
          depth: number;
          drive_id: string;
          first_seen_at: string;
          id: string;
          kind: string;
          md5_checksum: string | null;
          mime_type: string | null;
          modified_time: string | null;
          name: string;
          parent_drive_id: string | null;
          path: string;
          removed_at: string | null;
          root_slug: string;
          size: number | null;
          synced_at: string;
        };
        ComputedFields: never;
        Insert: {
          depth: number;
          drive_id: string;
          first_seen_at?: string;
          id?: string;
          kind: string;
          md5_checksum?: string | null;
          mime_type?: string | null;
          modified_time?: string | null;
          name: string;
          parent_drive_id?: string | null;
          path: string;
          removed_at?: string | null;
          root_slug: string;
          size?: number | null;
          synced_at?: string;
        };
        Update: {
          depth?: number;
          drive_id?: string;
          first_seen_at?: string;
          id?: string;
          kind?: string;
          md5_checksum?: string | null;
          mime_type?: string | null;
          modified_time?: string | null;
          name?: string;
          parent_drive_id?: string | null;
          path?: string;
          removed_at?: string | null;
          root_slug?: string;
          size?: number | null;
          synced_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "drive_index_nodes_root_slug_fkey";
            columns: ["root_slug"];
            isOneToOne: false;
            referencedRelation: "drive_folders";
            referencedColumns: ["slug"];
          },
        ];
      };
      drive_sync_runs: {
        Row: {
          counts: NonNullable<Json>;
          diff: NonNullable<Json>;
          error: string | null;
          finished_at: string | null;
          id: string;
          mode: string;
          started_at: string;
          status: string;
          trigger: string;
          triggered_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          counts?: NonNullable<Json>;
          diff?: NonNullable<Json>;
          error?: string | null;
          finished_at?: string | null;
          id?: string;
          mode: string;
          started_at?: string;
          status?: string;
          trigger: string;
          triggered_by?: string | null;
        };
        Update: {
          counts?: NonNullable<Json>;
          diff?: NonNullable<Json>;
          error?: string | null;
          finished_at?: string | null;
          id?: string;
          mode?: string;
          started_at?: string;
          status?: string;
          trigger?: string;
          triggered_by?: string | null;
        };
        Relationships: [];
      };
      event_audiences: {
        Row: {
          created_at: string;
          event_id: string;
          group_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_id: string;
          group_id: string;
        };
        Update: {
          created_at?: string;
          event_id?: string;
          group_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_audiences_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_audiences_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "member_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      event_documents: {
        Row: {
          created_at: string;
          created_by: string | null;
          event_id: string;
          file_name: string;
          id: string;
          label: string;
          mime_type: string;
          size_bytes: number | null;
          sort_order: number;
          storage_key: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          event_id: string;
          file_name: string;
          id?: string;
          label: string;
          mime_type: string;
          size_bytes?: number | null;
          sort_order?: number;
          storage_key: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          event_id?: string;
          file_name?: string;
          id?: string;
          label?: string;
          mime_type?: string;
          size_bytes?: number | null;
          sort_order?: number;
          storage_key?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_documents_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ];
      };
      events: {
        Row: {
          created_at: string | null;
          date_from: string;
          date_to: string | null;
          description: string | null;
          event_type: string;
          id: string;
          is_public: boolean;
          link: string | null;
          location: string;
          responsible_email: string | null;
          responsible_name: string;
          time: string;
          title: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          date_from: string;
          date_to?: string | null;
          description?: string | null;
          event_type: string;
          id?: string;
          is_public?: boolean;
          link?: string | null;
          location: string;
          responsible_email?: string | null;
          responsible_name: string;
          time: string;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          date_from?: string;
          date_to?: string | null;
          description?: string | null;
          event_type?: string;
          id?: string;
          is_public?: boolean;
          link?: string | null;
          location?: string;
          responsible_email?: string | null;
          responsible_name?: string;
          time?: string;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      faq_items: {
        Row: {
          answer: string;
          created_at: string;
          created_by: string | null;
          id: string;
          link_href: string | null;
          link_label: string | null;
          question: string;
          sort_order: number;
          status: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          answer: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          link_href?: string | null;
          link_label?: string | null;
          question: string;
          sort_order?: number;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          answer?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          link_href?: string | null;
          link_label?: string | null;
          question?: string;
          sort_order?: number;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      feature_flags: {
        Row: {
          created_at: string | null;
          description: string | null;
          flag_key: string;
          flag_name: string;
          id: string;
          is_enabled: boolean;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          description?: string | null;
          flag_key: string;
          flag_name: string;
          id?: string;
          is_enabled?: boolean;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          flag_key?: string;
          flag_name?: string;
          id?: string;
          is_enabled?: boolean;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      files: {
        Row: {
          created_at: string | null;
          folder_id: string | null;
          group_id: string;
          id: string;
          mime_type: string;
          name: string;
          original_name: string;
          program_id: string;
          size: number;
          storage_path: string;
          updated_at: string | null;
          uploaded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          folder_id?: string | null;
          group_id: string;
          id?: string;
          mime_type: string;
          name: string;
          original_name: string;
          program_id: string;
          size: number;
          storage_path: string;
          updated_at?: string | null;
          uploaded_by?: string | null;
        };
        Update: {
          created_at?: string | null;
          folder_id?: string | null;
          group_id?: string;
          id?: string;
          mime_type?: string;
          name?: string;
          original_name?: string;
          program_id?: string;
          size?: number;
          storage_path?: string;
          updated_at?: string | null;
          uploaded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "files_folder_id_fkey";
            columns: ["folder_id"];
            isOneToOne: false;
            referencedRelation: "folders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "files_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "files_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      folders: {
        Row: {
          created_at: string | null;
          group_id: string;
          id: string;
          name: string;
          parent_folder_id: string | null;
          path: string;
          program_id: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          group_id: string;
          id?: string;
          name: string;
          parent_folder_id?: string | null;
          path: string;
          program_id: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          group_id?: string;
          id?: string;
          name?: string;
          parent_folder_id?: string | null;
          path?: string;
          program_id?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "folders_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "folders_parent_folder_id_fkey";
            columns: ["parent_folder_id"];
            isOneToOne: false;
            referencedRelation: "folders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "folders_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      general_assemblies: {
        Row: {
          afterwards: string | null;
          agenda: string | null;
          convocation_document_id: string | null;
          created_at: string;
          created_by: string | null;
          held_at: string;
          id: string;
          place: string;
          practical_note: string | null;
          proxy_document_id: string | null;
          reminders: string | null;
          status: string;
          updated_at: string;
          updated_by: string | null;
          voting_rights: string | null;
        };
        ComputedFields: never;
        Insert: {
          afterwards?: string | null;
          agenda?: string | null;
          convocation_document_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          held_at: string;
          id?: string;
          place: string;
          practical_note?: string | null;
          proxy_document_id?: string | null;
          reminders?: string | null;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
          voting_rights?: string | null;
        };
        Update: {
          afterwards?: string | null;
          agenda?: string | null;
          convocation_document_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          held_at?: string;
          id?: string;
          place?: string;
          practical_note?: string | null;
          proxy_document_id?: string | null;
          reminders?: string | null;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
          voting_rights?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "general_assemblies_convocation_document_id_fkey";
            columns: ["convocation_document_id"];
            isOneToOne: false;
            referencedRelation: "site_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "general_assemblies_proxy_document_id_fkey";
            columns: ["proxy_document_id"];
            isOneToOne: false;
            referencedRelation: "site_documents";
            referencedColumns: ["id"];
          },
        ];
      };
      groups: {
        Row: {
          created_at: string | null;
          description: string | null;
          icon: string;
          id: string;
          name: string;
          order_index: number;
          slug: string;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          description?: string | null;
          icon: string;
          id?: string;
          name: string;
          order_index: number;
          slug: string;
          type: string;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          icon?: string;
          id?: string;
          name?: string;
          order_index?: number;
          slug?: string;
          type?: string;
        };
        Relationships: [];
      };
      joining_slots: {
        Row: {
          created_at: string;
          created_by: string | null;
          day: string;
          group_name: string;
          id: string;
          place: string;
          rhythm: string;
          sort_order: number;
          status: string;
          time_label: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          day: string;
          group_name: string;
          id?: string;
          place: string;
          rhythm: string;
          sort_order?: number;
          status?: string;
          time_label: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          day?: string;
          group_name?: string;
          id?: string;
          place?: string;
          rhythm?: string;
          sort_order?: number;
          status?: string;
          time_label?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      mailing_list_comparisons: {
        Row: {
          checked_at: string | null;
          created_at: string;
          created_by: string | null;
          cron_checked_at: string | null;
          error: string | null;
          extra_count: number;
          group_email: string;
          missing_count: number;
          status: string | null;
        };
        ComputedFields: never;
        Insert: {
          checked_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          cron_checked_at?: string | null;
          error?: string | null;
          extra_count?: number;
          group_email: string;
          missing_count?: number;
          status?: string | null;
        };
        Update: {
          checked_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          cron_checked_at?: string | null;
          error?: string | null;
          extra_count?: number;
          group_email?: string;
          missing_count?: number;
          status?: string | null;
        };
        Relationships: [];
      };
      mailing_list_exceptions: {
        Row: {
          created_at: string;
          created_by: string | null;
          email: string;
          group_email: string;
          note: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          email: string;
          group_email: string;
          note?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          email?: string;
          group_email?: string;
          note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "mailing_list_exceptions_group_email_fkey";
            columns: ["group_email"];
            isOneToOne: false;
            referencedRelation: "mailing_list_comparisons";
            referencedColumns: ["group_email"];
          },
        ];
      };
      member_group_members: {
        Row: {
          added_at: string;
          added_by: string | null;
          group_id: string;
          profile_id: string;
          role: string;
          title: string | null;
        };
        ComputedFields: never;
        Insert: {
          added_at?: string;
          added_by?: string | null;
          group_id: string;
          profile_id: string;
          role?: string;
          title?: string | null;
        };
        Update: {
          added_at?: string;
          added_by?: string | null;
          group_id?: string;
          profile_id?: string;
          role?: string;
          title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "member_group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "member_groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "member_group_members_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      member_groups: {
        Row: {
          archived_at: string | null;
          color: string;
          created_at: string;
          created_by: string | null;
          description: string | null;
          icon: string;
          id: string;
          is_system: boolean;
          kind: string;
          name: string;
          slug: string;
          updated_at: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          color?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          icon?: string;
          id?: string;
          is_system?: boolean;
          kind?: string;
          name: string;
          slug: string;
          updated_at?: string;
          visibility?: string;
        };
        Update: {
          archived_at?: string | null;
          color?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          icon?: string;
          id?: string;
          is_system?: boolean;
          kind?: string;
          name?: string;
          slug?: string;
          updated_at?: string;
          visibility?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          bug_report_id: string | null;
          created_at: string;
          id: string;
          message: string;
          read: boolean | null;
          title: string;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bug_report_id?: string | null;
          created_at?: string;
          id?: string;
          message: string;
          read?: boolean | null;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          bug_report_id?: string | null;
          created_at?: string;
          id?: string;
          message?: string;
          read?: boolean | null;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_bug_report_id_fkey";
            columns: ["bug_report_id"];
            isOneToOne: false;
            referencedRelation: "bug_reports";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ops_alerts: {
        Row: {
          body: string;
          first_fired_at: string | null;
          key: string;
          last_notified_at: string | null;
          notified_count: number;
          resolved_at: string | null;
          status: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          first_fired_at?: string | null;
          key: string;
          last_notified_at?: string | null;
          notified_count?: number;
          resolved_at?: string | null;
          status: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          first_fired_at?: string | null;
          key?: string;
          last_notified_at?: string | null;
          notified_count?: number;
          resolved_at?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          quantity: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          order_id: string;
          product_id: string;
          quantity: number;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string;
          quantity?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "order_products";
            referencedColumns: ["id"];
          },
        ];
      };
      order_payments: {
        Row: {
          amount_cents: number;
          created_at: string;
          id: string;
          method: string;
          note: string | null;
          order_id: string;
          paid_on: string;
          recorded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          created_at?: string;
          id?: string;
          method: string;
          note?: string | null;
          order_id: string;
          paid_on?: string;
          recorded_by?: string | null;
        };
        Update: {
          amount_cents?: number;
          created_at?: string;
          id?: string;
          method?: string;
          note?: string | null;
          order_id?: string;
          paid_on?: string;
          recorded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_payments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_products: {
        Row: {
          category: string;
          created_at: string;
          display_order: number;
          id: string;
          is_available: boolean;
          name: string;
          sale_id: string;
          supplier: string | null;
          unit_price_cents: number;
          updated_at: string;
          variant: string | null;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          display_order?: number;
          id?: string;
          is_available?: boolean;
          name: string;
          sale_id: string;
          supplier?: string | null;
          unit_price_cents: number;
          updated_at?: string;
          variant?: string | null;
        };
        Update: {
          category?: string;
          created_at?: string;
          display_order?: number;
          id?: string;
          is_available?: boolean;
          name?: string;
          sale_id?: string;
          supplier?: string | null;
          unit_price_cents?: number;
          updated_at?: string;
          variant?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_products_sale_id_fkey";
            columns: ["sale_id"];
            isOneToOne: false;
            referencedRelation: "order_sales";
            referencedColumns: ["id"];
          },
        ];
      };
      order_sale_sellers: {
        Row: {
          added_by: string | null;
          created_at: string;
          member_id: string;
          sale_id: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          created_at?: string;
          member_id: string;
          sale_id: string;
        };
        Update: {
          added_by?: string | null;
          created_at?: string;
          member_id?: string;
          sale_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_sale_sellers_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_sale_sellers_sale_id_fkey";
            columns: ["sale_id"];
            isOneToOne: false;
            referencedRelation: "order_sales";
            referencedColumns: ["id"];
          },
        ];
      };
      order_sales: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          delivery_date: string | null;
          id: string;
          order_deadline: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          delivery_date?: string | null;
          id?: string;
          order_deadline?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          delivery_date?: string | null;
          id?: string;
          order_deadline?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          buyer_address: string | null;
          buyer_member_id: string | null;
          buyer_name: string;
          buyer_phone: string | null;
          created_at: string;
          created_by: string | null;
          delivery_recipient_id: string | null;
          document_added_at: string | null;
          document_key: string | null;
          document_mime_type: string | null;
          document_name: string | null;
          document_size_bytes: number | null;
          fulfilment: string;
          handed_over_at: string | null;
          id: string;
          notes: string | null;
          personal_data_erased_at: string | null;
          sale_id: string;
          sold_by: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          buyer_address?: string | null;
          buyer_member_id?: string | null;
          buyer_name: string;
          buyer_phone?: string | null;
          created_at?: string;
          created_by?: string | null;
          delivery_recipient_id?: string | null;
          document_added_at?: string | null;
          document_key?: string | null;
          document_mime_type?: string | null;
          document_name?: string | null;
          document_size_bytes?: number | null;
          fulfilment?: string;
          handed_over_at?: string | null;
          id?: string;
          notes?: string | null;
          personal_data_erased_at?: string | null;
          sale_id: string;
          sold_by?: string | null;
          updated_at?: string;
        };
        Update: {
          buyer_address?: string | null;
          buyer_member_id?: string | null;
          buyer_name?: string;
          buyer_phone?: string | null;
          created_at?: string;
          created_by?: string | null;
          delivery_recipient_id?: string | null;
          document_added_at?: string | null;
          document_key?: string | null;
          document_mime_type?: string | null;
          document_name?: string | null;
          document_size_bytes?: number | null;
          fulfilment?: string;
          handed_over_at?: string | null;
          id?: string;
          notes?: string | null;
          personal_data_erased_at?: string | null;
          sale_id?: string;
          sold_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_buyer_member_id_fkey";
            columns: ["buyer_member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_delivery_recipient_id_fkey";
            columns: ["delivery_recipient_id"];
            isOneToOne: false;
            referencedRelation: "delivery_recipients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_sale_id_fkey";
            columns: ["sale_id"];
            isOneToOne: false;
            referencedRelation: "order_sales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_sold_by_fkey";
            columns: ["sold_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          address: string | null;
          created_at: string | null;
          display_name: string | null;
          email: string | null;
          home_phone: string | null;
          id: string;
          mobile_phone: string | null;
          profile_picture_url: string | null;
          role: Database["public"]["Enums"]["user_role"] | null;
          updated_at: string | null;
          voice: string | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          created_at?: string | null;
          display_name?: string | null;
          email?: string | null;
          home_phone?: string | null;
          id: string;
          mobile_phone?: string | null;
          profile_picture_url?: string | null;
          role?: Database["public"]["Enums"]["user_role"] | null;
          updated_at?: string | null;
          voice?: string | null;
        };
        Update: {
          address?: string | null;
          created_at?: string | null;
          display_name?: string | null;
          email?: string | null;
          home_phone?: string | null;
          id?: string;
          mobile_phone?: string | null;
          profile_picture_url?: string | null;
          role?: Database["public"]["Enums"]["user_role"] | null;
          updated_at?: string | null;
          voice?: string | null;
        };
        Relationships: [];
      };
      programs: {
        Row: {
          created_at: string | null;
          end_date: string;
          id: string;
          is_active: boolean | null;
          name: string;
          start_date: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          end_date: string;
          id?: string;
          is_active?: boolean | null;
          name: string;
          start_date: string;
        };
        Update: {
          created_at?: string | null;
          end_date?: string;
          id?: string;
          is_active?: boolean | null;
          name?: string;
          start_date?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          author_name: string | null;
          banniere: string | null;
          banniere_photographer_name: string | null;
          banniere_photographer_url: string | null;
          created_at: string | null;
          date: string;
          display_order: number | null;
          explanation: string | null;
          id: string;
          image: string | null;
          image2: string | null;
          image2_photographer_name: string | null;
          image2_photographer_url: string | null;
          image3: string | null;
          image3_photographer_name: string | null;
          image3_photographer_url: string | null;
          name: string;
          press_articles: Json | null;
          slug: string;
          sub_name: string | null;
          text1: string | null;
          text2: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          author_name?: string | null;
          banniere?: string | null;
          banniere_photographer_name?: string | null;
          banniere_photographer_url?: string | null;
          created_at?: string | null;
          date: string;
          display_order?: number | null;
          explanation?: string | null;
          id?: string;
          image?: string | null;
          image2?: string | null;
          image2_photographer_name?: string | null;
          image2_photographer_url?: string | null;
          image3?: string | null;
          image3_photographer_name?: string | null;
          image3_photographer_url?: string | null;
          name: string;
          press_articles?: Json | null;
          slug: string;
          sub_name?: string | null;
          text1?: string | null;
          text2?: string | null;
          updated_at?: string | null;
        };
        Update: {
          author_name?: string | null;
          banniere?: string | null;
          banniere_photographer_name?: string | null;
          banniere_photographer_url?: string | null;
          created_at?: string | null;
          date?: string;
          display_order?: number | null;
          explanation?: string | null;
          id?: string;
          image?: string | null;
          image2?: string | null;
          image2_photographer_name?: string | null;
          image2_photographer_url?: string | null;
          image3?: string | null;
          image3_photographer_name?: string | null;
          image3_photographer_url?: string | null;
          name?: string;
          press_articles?: Json | null;
          slug?: string;
          sub_name?: string | null;
          text1?: string | null;
          text2?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      public_concert_pushes: {
        Row: {
          concert_id: string;
          kind: string;
          sent_at: string;
        };
        ComputedFields: never;
        Insert: {
          concert_id: string;
          kind: string;
          sent_at?: string;
        };
        Update: {
          concert_id?: string;
          kind?: string;
          sent_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "public_concert_pushes_concert_id_fkey";
            columns: ["concert_id"];
            isOneToOne: false;
            referencedRelation: "concerts";
            referencedColumns: ["id"];
          },
        ];
      };
      push_devices: {
        Row: {
          created_at: string;
          last_seen_at: string;
          platform: string;
          token: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          last_seen_at?: string;
          platform: string;
          token: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          last_seen_at?: string;
          platform?: string;
          token?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      rate_limit_events: {
        Row: {
          created_at: string;
          id: number;
          key_hash: string;
          scope: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          key_hash: string;
          scope: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          key_hash?: string;
          scope?: string;
        };
        Relationships: [];
      };
      rehearsal_sync_logs: {
        Row: {
          created: number | null;
          deleted: number | null;
          errors: Json | null;
          events_fetched: number | null;
          finished_at: string | null;
          id: string;
          mode: string;
          skipped: number | null;
          started_at: string;
          status: string;
          updated: number | null;
        };
        ComputedFields: never;
        Insert: {
          created?: number | null;
          deleted?: number | null;
          errors?: Json | null;
          events_fetched?: number | null;
          finished_at?: string | null;
          id?: string;
          mode?: string;
          skipped?: number | null;
          started_at?: string;
          status: string;
          updated?: number | null;
        };
        Update: {
          created?: number | null;
          deleted?: number | null;
          errors?: Json | null;
          events_fetched?: number | null;
          finished_at?: string | null;
          id?: string;
          mode?: string;
          skipped?: number | null;
          started_at?: string;
          status?: string;
          updated?: number | null;
        };
        Relationships: [];
      };
      rehearsals: {
        Row: {
          address: string | null;
          created_at: string | null;
          date: string;
          end_time: string;
          event_id: string | null;
          google_updated_at: string | null;
          group_type: Database["public"]["Enums"]["group_type"];
          id: string;
          name: string;
          place: string;
          room: string | null;
          start_time: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          created_at?: string | null;
          date: string;
          end_time: string;
          event_id?: string | null;
          google_updated_at?: string | null;
          group_type: Database["public"]["Enums"]["group_type"];
          id?: string;
          name: string;
          place: string;
          room?: string | null;
          start_time: string;
          updated_at?: string | null;
        };
        Update: {
          address?: string | null;
          created_at?: string | null;
          date?: string;
          end_time?: string;
          event_id?: string | null;
          google_updated_at?: string | null;
          group_type?: Database["public"]["Enums"]["group_type"];
          id?: string;
          name?: string;
          place?: string;
          room?: string | null;
          start_time?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      site_announcements: {
        Row: {
          body: string | null;
          created_at: string;
          created_by: string | null;
          ends_on: string | null;
          id: string;
          link_label: string | null;
          link_url: string;
          placement: string;
          sort_order: number;
          starts_on: string | null;
          status: string;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          created_by?: string | null;
          ends_on?: string | null;
          id?: string;
          link_label?: string | null;
          link_url: string;
          placement: string;
          sort_order?: number;
          starts_on?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          created_by?: string | null;
          ends_on?: string | null;
          id?: string;
          link_label?: string | null;
          link_url?: string;
          placement?: string;
          sort_order?: number;
          starts_on?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      site_documents: {
        Row: {
          archived_at: string | null;
          collection_id: string;
          created_at: string;
          created_by: string | null;
          date_precision: string | null;
          document_date: string | null;
          file_name: string;
          id: string;
          mime_type: string;
          size_bytes: number | null;
          sort_order: number;
          status: string;
          storage_key: string;
          title: string;
          updated_at: string;
          updated_by: string | null;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          collection_id: string;
          created_at?: string;
          created_by?: string | null;
          date_precision?: string | null;
          document_date?: string | null;
          file_name: string;
          id?: string;
          mime_type?: string;
          size_bytes?: number | null;
          sort_order?: number;
          status?: string;
          storage_key: string;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
          visibility?: string;
        };
        Update: {
          archived_at?: string | null;
          collection_id?: string;
          created_at?: string;
          created_by?: string | null;
          date_precision?: string | null;
          document_date?: string | null;
          file_name?: string;
          id?: string;
          mime_type?: string;
          size_bytes?: number | null;
          sort_order?: number;
          status?: string;
          storage_key?: string;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "site_documents_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "document_collections";
            referencedColumns: ["id"];
          },
        ];
      };
      site_settings: {
        Row: {
          created_at: string;
          id: string;
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          id?: string;
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
      tours: {
        Row: {
          context: string;
          created_at: string | null;
          created_by: string | null;
          description: string | null;
          end_date: string | null;
          id: string;
          is_active: boolean;
          name: string;
          start_date: string | null;
          tour_poster: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          context: string;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          end_date?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          start_date?: string | null;
          tour_poster?: string | null;
          updated_at?: string | null;
        };
        Update: {
          context?: string;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          end_date?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          start_date?: string | null;
          tour_poster?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      youtube_links: {
        Row: {
          composer: string;
          created_at: string | null;
          created_by: string | null;
          display_order: number | null;
          id: string;
          is_active: boolean | null;
          performance_date: string;
          soloists: string[] | null;
          title: string;
          updated_at: string | null;
          venue: string;
          youtube_url: string;
        };
        ComputedFields: never;
        Insert: {
          composer: string;
          created_at?: string | null;
          created_by?: string | null;
          display_order?: number | null;
          id?: string;
          is_active?: boolean | null;
          performance_date: string;
          soloists?: string[] | null;
          title: string;
          updated_at?: string | null;
          venue: string;
          youtube_url: string;
        };
        Update: {
          composer?: string;
          created_at?: string | null;
          created_by?: string | null;
          display_order?: number | null;
          id?: string;
          is_active?: boolean | null;
          performance_date?: string;
          soloists?: string[] | null;
          title?: string;
          updated_at?: string | null;
          venue?: string;
          youtube_url?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      add_sale_orders_to_delivery: {
        Args: { p_driver_id?: string; p_sale_id: string };
        Returns: Json;
      };
      auth_user_summaries: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          confirmed_at: string;
          email_confirmed_at: string;
          id: string;
          invited_at: string;
          last_sign_in_at: string;
        }[];
      };
      can_read_order_document: { Args: { p_name: string }; Returns: boolean };
      can_see_event: { Args: { p_event_id: string }; Returns: boolean };
      concert_event_data_write: {
        Args: {
          p_city: string;
          p_country: string;
          p_id: string;
          p_is_free: boolean;
          p_postal_code: string;
          p_price: number;
          p_street_address: string;
          p_venue_name: string;
        };
        Returns: boolean;
      };
      copy_order_sale: {
        Args: { p_sale_id: string; p_title: string };
        Returns: string;
      };
      drive_index_apply: {
        Args: {
          p_counts: Json;
          p_diff: Json;
          p_error?: string;
          p_nodes: Json;
          p_remove_ids: string[];
          p_run_id: string;
          p_status?: string;
        };
        Returns: Json;
      };
      edge_function_auth_headers: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      forget_delivery_device: {
        Args: { p_fcm_token: string; p_tracking_token: string };
        Returns: undefined;
      };
      get_delivery_by_token: {
        Args: { token: string };
        Returns: {
          created_at: string;
          delay_minutes: number;
          driver_id: string;
          expires_at: string;
          id: string;
          is_delayed: boolean;
          is_tracking_active: boolean;
          latitude: number;
          longitude: number;
          problem_message: string;
          public_token: string;
          scheduled_at: string;
          scheduled_end_at: string;
          updated_at: string;
        }[];
      };
      get_next_receipt_number: { Args: { p_year: number }; Returns: string };
      get_tracking_by_recipient_token: {
        Args: { token: string };
        Returns: Json;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_in_group: { Args: { p_group_id: string }; Returns: boolean };
      is_member: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_superadmin: { Args: Record<PropertyKey, never>; Returns: boolean };
      mark_bug_report_read: {
        Args: { p_report_id: string };
        Returns: undefined;
      };
      member_directory: {
        Args: Record<PropertyKey, never>;
        Returns: {
          display_name: string;
          email: string;
          id: string;
          profile_picture_url: string;
          voice: string;
        }[];
      };
      member_directory_with_avatars: {
        Args: Record<PropertyKey, never>;
        Returns: {
          auth_avatar_url: string;
          display_name: string;
          email: string;
          id: string;
          profile_picture_url: string;
          voice: string;
        }[];
      };
      member_orders: { Args: Record<PropertyKey, never>; Returns: Json };
      new_delivery_code: { Args: Record<PropertyKey, never>; Returns: string };
      normalize_order_phone: { Args: { p_phone: string }; Returns: string };
      ops_alert_facts: { Args: { p_window_minutes?: number }; Returns: Json };
      order_documents_to_purge: {
        Args: { p_limit?: number };
        Returns: string[];
      };
      purge_cron_run_history: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      purge_expired_delivery_personal_data: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      purge_expired_order_personal_data: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      purge_expired_records: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      rate_limit_allow: {
        Args: {
          p_key_hash: string;
          p_max: number;
          p_scope: string;
          p_window_seconds: number;
        };
        Returns: boolean;
      };
      redeem_delivery_code: {
        Args: {
          p_client: string;
          p_code: string;
          p_fcm_token?: string;
          p_platform?: string;
        };
        Returns: Json;
      };
      register_push_device: {
        Args: { p_platform: string; p_token: string };
        Returns: boolean;
      };
      rehearsals_sync_write: {
        Args: {
          p_delete_ids: string[];
          p_silence_push?: boolean;
          p_upserts: Json;
        };
        Returns: Json;
      };
      save_event_with_audience: {
        Args: { p_event: Json; p_group_ids: string[]; p_id?: string };
        Returns: string;
      };
      save_order: {
        Args: {
          p_items: Json;
          p_order: Json;
          p_order_id: string;
          p_sale_id: string;
        };
        Returns: string;
      };
      seller_add_payment: {
        Args: {
          p_amount_cents: number;
          p_method: string;
          p_note: string;
          p_order_id: string;
          p_paid_on: string;
        };
        Returns: Json;
      };
      seller_delete_order: { Args: { p_order_id: string }; Returns: undefined };
      seller_delete_payment: {
        Args: { p_payment_id: string };
        Returns: undefined;
      };
      seller_sale: { Args: { p_sale_id: string }; Returns: Json };
      seller_sales: { Args: Record<PropertyKey, never>; Returns: Json };
      seller_save_order: {
        Args: {
          p_items: Json;
          p_order: Json;
          p_order_id: string;
          p_sale_id: string;
        };
        Returns: string;
      };
      sells_for_sale: { Args: { p_sale_id: string }; Returns: boolean };
      site_document_object: {
        Args: { p_collection: string; p_file_name: string };
        Returns: string;
      };
      unregister_push_device: { Args: { p_token: string }; Returns: undefined };
    };
    Enums: {
      activity_type:
        | "user_created"
        | "user_role_changed"
        | "concert_created"
        | "concert_updated"
        | "concert_deleted"
        | "poster_updated"
        | "group_updated"
        | "ca_created"
        | "tour_created";
      group_type:
        | "Orchestre"
        | "Choeur complet"
        | "Tous"
        | "Hommes"
        | "Femmes"
        | "Jeunes/Enfants";
      user_role: "superadmin" | "admin" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      activity_type: [
        "user_created",
        "user_role_changed",
        "concert_created",
        "concert_updated",
        "concert_deleted",
        "poster_updated",
        "group_updated",
        "ca_created",
        "tour_created",
      ],
      group_type: [
        "Orchestre",
        "Choeur complet",
        "Tous",
        "Hommes",
        "Femmes",
        "Jeunes/Enfants",
      ],
      user_role: ["superadmin", "admin", "user"],
    },
  },
} as const;
