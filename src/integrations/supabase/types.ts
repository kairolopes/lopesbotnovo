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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          cancellation_reason: string | null
          checked_in_at: string | null
          checked_out_at: string | null
          clinic_id: string | null
          confirmed_at: string | null
          created_at: string | null
          created_by: string | null
          doctor_id: string | null
          duration_minutes: number | null
          id: string
          notes: string | null
          patient_id: string
          procedure_id: string | null
          scheduled_at: string
          status: Database["public"]["Enums"]["appointment_status"]
          type: Database["public"]["Enums"]["appointment_type"]
          updated_at: string | null
        }
        Insert: {
          cancellation_reason?: string | null
          checked_in_at?: string | null
          checked_out_at?: string | null
          clinic_id?: string | null
          confirmed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          doctor_id?: string | null
          duration_minutes?: number | null
          id?: string
          notes?: string | null
          patient_id: string
          procedure_id?: string | null
          scheduled_at: string
          status?: Database["public"]["Enums"]["appointment_status"]
          type?: Database["public"]["Enums"]["appointment_type"]
          updated_at?: string | null
        }
        Update: {
          cancellation_reason?: string | null
          checked_in_at?: string | null
          checked_out_at?: string | null
          clinic_id?: string | null
          confirmed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          doctor_id?: string | null
          duration_minutes?: number | null
          id?: string
          notes?: string | null
          patient_id?: string
          procedure_id?: string | null
          scheduled_at?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          type?: Database["public"]["Enums"]["appointment_type"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_procedure_id_fkey"
            columns: ["procedure_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: string | null
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinics: {
        Row: {
          active: boolean | null
          address: string
          city: string
          created_at: string | null
          id: string
          name: string
          phone: string | null
          state: string
          zip_code: string | null
        }
        Insert: {
          active?: boolean | null
          address: string
          city: string
          created_at?: string | null
          id?: string
          name: string
          phone?: string | null
          state: string
          zip_code?: string | null
        }
        Update: {
          active?: boolean | null
          address?: string
          city?: string
          created_at?: string | null
          id?: string
          name?: string
          phone?: string | null
          state?: string
          zip_code?: string | null
        }
        Relationships: []
      }
      conversation_assistance_requests: {
        Row: {
          conversation_id: string
          created_at: string | null
          id: string
          reason: string | null
          requested_by: string
          requested_to: string
          resolved_at: string | null
          status: string | null
        }
        Insert: {
          conversation_id: string
          created_at?: string | null
          id?: string
          reason?: string | null
          requested_by: string
          requested_to: string
          resolved_at?: string | null
          status?: string | null
        }
        Update: {
          conversation_id?: string
          created_at?: string | null
          id?: string
          reason?: string | null
          requested_by?: string
          requested_to?: string
          resolved_at?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversation_assistance_requests_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_assistance_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_assistance_requests_requested_to_fkey"
            columns: ["requested_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          appointment_id: string | null
          created_at: string | null
          id: string
          name: string
          notes: string | null
          patient_id: string
          received_at: string | null
          requested_at: string | null
          requested_by: string | null
          result_url: string | null
          status: string | null
        }
        Insert: {
          appointment_id?: string | null
          created_at?: string | null
          id?: string
          name: string
          notes?: string | null
          patient_id: string
          received_at?: string | null
          requested_at?: string | null
          requested_by?: string | null
          result_url?: string | null
          status?: string | null
        }
        Update: {
          appointment_id?: string | null
          created_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          patient_id?: string
          received_at?: string | null
          requested_at?: string | null
          requested_by?: string | null
          result_url?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exams_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exams_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exams_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_categories: {
        Row: {
          active: boolean | null
          id: string
          name: string
          parent_id: string | null
          type: Database["public"]["Enums"]["transaction_type"]
        }
        Insert: {
          active?: boolean | null
          id?: string
          name: string
          parent_id?: string | null
          type: Database["public"]["Enums"]["transaction_type"]
        }
        Update: {
          active?: boolean | null
          id?: string
          name?: string
          parent_id?: string | null
          type?: Database["public"]["Enums"]["transaction_type"]
        }
        Relationships: [
          {
            foreignKeyName: "financial_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "financial_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_transactions: {
        Row: {
          amount: number
          appointment_id: string | null
          category_id: string | null
          created_at: string | null
          created_by: string | null
          description: string
          due_date: string | null
          id: string
          installment_number: number | null
          notes: string | null
          paid_date: string | null
          patient_id: string | null
          payment_method: string | null
          status: Database["public"]["Enums"]["transaction_status"] | null
          total_installments: number | null
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at: string | null
        }
        Insert: {
          amount: number
          appointment_id?: string | null
          category_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description: string
          due_date?: string | null
          id?: string
          installment_number?: number | null
          notes?: string | null
          paid_date?: string | null
          patient_id?: string | null
          payment_method?: string | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          total_installments?: number | null
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string | null
        }
        Update: {
          amount?: number
          appointment_id?: string | null
          category_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string
          due_date?: string | null
          id?: string
          installment_number?: number | null
          notes?: string | null
          paid_date?: string | null
          patient_id?: string | null
          payment_method?: string | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          total_installments?: number | null
          type?: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financial_transactions_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "financial_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      gallery_items: {
        Row: {
          after_image_url: string | null
          before_image_url: string | null
          created_at: string | null
          description: string | null
          has_consent: boolean | null
          id: string
          is_public: boolean | null
          patient_id: string | null
          procedure_id: string | null
          taken_at: string | null
        }
        Insert: {
          after_image_url?: string | null
          before_image_url?: string | null
          created_at?: string | null
          description?: string | null
          has_consent?: boolean | null
          id?: string
          is_public?: boolean | null
          patient_id?: string | null
          procedure_id?: string | null
          taken_at?: string | null
        }
        Update: {
          after_image_url?: string | null
          before_image_url?: string | null
          created_at?: string | null
          description?: string | null
          has_consent?: boolean | null
          id?: string
          is_public?: boolean | null
          patient_id?: string | null
          procedure_id?: string | null
          taken_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gallery_items_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gallery_items_procedure_id_fkey"
            columns: ["procedure_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id"]
          },
        ]
      }
      kanban_automation_logs: {
        Row: {
          action_result: Json | null
          automation_id: string
          card_id: string
          error_message: string | null
          executed_at: string
          id: string
          success: boolean
          trigger_data: Json | null
        }
        Insert: {
          action_result?: Json | null
          automation_id: string
          card_id: string
          error_message?: string | null
          executed_at?: string
          id?: string
          success?: boolean
          trigger_data?: Json | null
        }
        Update: {
          action_result?: Json | null
          automation_id?: string
          card_id?: string
          error_message?: string | null
          executed_at?: string
          id?: string
          success?: boolean
          trigger_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "kanban_automation_logs_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "kanban_automations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kanban_automation_logs_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "kanban_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      kanban_automations: {
        Row: {
          action_config: Json
          action_type: Database["public"]["Enums"]["automation_action"]
          active: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          source_column_id: string | null
          trigger_config: Json
          trigger_type: Database["public"]["Enums"]["automation_trigger"]
          updated_at: string
        }
        Insert: {
          action_config?: Json
          action_type: Database["public"]["Enums"]["automation_action"]
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          source_column_id?: string | null
          trigger_config?: Json
          trigger_type: Database["public"]["Enums"]["automation_trigger"]
          updated_at?: string
        }
        Update: {
          action_config?: Json
          action_type?: Database["public"]["Enums"]["automation_action"]
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          source_column_id?: string | null
          trigger_config?: Json
          trigger_type?: Database["public"]["Enums"]["automation_trigger"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kanban_automations_source_column_id_fkey"
            columns: ["source_column_id"]
            isOneToOne: false
            referencedRelation: "kanban_columns"
            referencedColumns: ["id"]
          },
        ]
      }
      kanban_card_comments: {
        Row: {
          card_id: string
          content: string
          created_at: string | null
          id: string
          mentions: string[] | null
          user_id: string
        }
        Insert: {
          card_id: string
          content: string
          created_at?: string | null
          id?: string
          mentions?: string[] | null
          user_id: string
        }
        Update: {
          card_id?: string
          content?: string
          created_at?: string | null
          id?: string
          mentions?: string[] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kanban_card_comments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "kanban_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kanban_card_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kanban_card_notes: {
        Row: {
          card_id: string
          color: string | null
          content: string
          created_at: string | null
          id: string
          is_pinned: boolean | null
          user_id: string
        }
        Insert: {
          card_id: string
          color?: string | null
          content: string
          created_at?: string | null
          id?: string
          is_pinned?: boolean | null
          user_id: string
        }
        Update: {
          card_id?: string
          color?: string | null
          content?: string
          created_at?: string | null
          id?: string
          is_pinned?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kanban_card_notes_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "kanban_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kanban_card_notes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kanban_card_transfers: {
        Row: {
          card_id: string
          created_at: string | null
          from_user_id: string | null
          id: string
          message: string | null
          to_user_id: string
        }
        Insert: {
          card_id: string
          created_at?: string | null
          from_user_id?: string | null
          id?: string
          message?: string | null
          to_user_id: string
        }
        Update: {
          card_id?: string
          created_at?: string | null
          from_user_id?: string | null
          id?: string
          message?: string | null
          to_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kanban_card_transfers_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "kanban_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kanban_card_transfers_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kanban_card_transfers_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kanban_cards: {
        Row: {
          archived: boolean
          archived_at: string | null
          assigned_to: string | null
          column_id: string
          created_at: string | null
          description: string | null
          due_date: string | null
          estimated_value: number | null
          id: string
          patient_id: string | null
          position: number
          priority: string | null
          procedure_id: string | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          archived?: boolean
          archived_at?: string | null
          assigned_to?: string | null
          column_id: string
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          estimated_value?: number | null
          id?: string
          patient_id?: string | null
          position: number
          priority?: string | null
          procedure_id?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          archived?: boolean
          archived_at?: string | null
          assigned_to?: string | null
          column_id?: string
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          estimated_value?: number | null
          id?: string
          patient_id?: string | null
          position?: number
          priority?: string | null
          procedure_id?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kanban_cards_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kanban_cards_column_id_fkey"
            columns: ["column_id"]
            isOneToOne: false
            referencedRelation: "kanban_columns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kanban_cards_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kanban_cards_procedure_id_fkey"
            columns: ["procedure_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kanban_cards_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kanban_checklist_items: {
        Row: {
          card_id: string
          completed: boolean | null
          created_at: string | null
          id: string
          position: number
          title: string
        }
        Insert: {
          card_id: string
          completed?: boolean | null
          created_at?: string | null
          id?: string
          position: number
          title: string
        }
        Update: {
          card_id?: string
          completed?: boolean | null
          created_at?: string | null
          id?: string
          position?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "kanban_checklist_items_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "kanban_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      kanban_columns: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          name: string
          position: number
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          name: string
          position: number
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          name?: string
          position?: number
        }
        Relationships: []
      }
      lead_analysis: {
        Row: {
          analysis_summary: string | null
          conversation_id: string
          created_at: string
          days_inactive: number | null
          funnel_stage: string
          id: string
          last_analyzed_at: string
          last_message_direction: string | null
          message_count: number | null
          objection_type: string | null
          procedure_interest: string | null
          reactivation_score: number | null
          suggested_action: string | null
          updated_at: string
        }
        Insert: {
          analysis_summary?: string | null
          conversation_id: string
          created_at?: string
          days_inactive?: number | null
          funnel_stage?: string
          id?: string
          last_analyzed_at?: string
          last_message_direction?: string | null
          message_count?: number | null
          objection_type?: string | null
          procedure_interest?: string | null
          reactivation_score?: number | null
          suggested_action?: string | null
          updated_at?: string
        }
        Update: {
          analysis_summary?: string | null
          conversation_id?: string
          created_at?: string
          days_inactive?: number | null
          funnel_stage?: string
          id?: string
          last_analyzed_at?: string
          last_message_direction?: string | null
          message_count?: number | null
          objection_type?: string | null
          procedure_interest?: string | null
          reactivation_score?: number | null
          suggested_action?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_analysis_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: true
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_cards: {
        Row: {
          archived: boolean | null
          archived_at: string | null
          assigned_to: string | null
          column_id: string
          created_at: string | null
          description: string | null
          due_date: string | null
          engagement_score: number | null
          id: string
          last_activity_at: string | null
          lead_id: string | null
          message_count: number | null
          position: number
          priority: string | null
          response_time_avg: number | null
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          archived?: boolean | null
          archived_at?: string | null
          assigned_to?: string | null
          column_id: string
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          engagement_score?: number | null
          id?: string
          last_activity_at?: string | null
          lead_id?: string | null
          message_count?: number | null
          position?: number
          priority?: string | null
          response_time_avg?: number | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          archived?: boolean | null
          archived_at?: string | null
          assigned_to?: string | null
          column_id?: string
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          engagement_score?: number | null
          id?: string
          last_activity_at?: string | null
          lead_id?: string | null
          message_count?: number | null
          position?: number
          priority?: string | null
          response_time_avg?: number | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_cards_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_cards_column_id_fkey"
            columns: ["column_id"]
            isOneToOne: false
            referencedRelation: "marketing_columns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_cards_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "marketing_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_columns: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          name: string
          position: number
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          name: string
          position?: number
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          name?: string
          position?: number
        }
        Relationships: []
      }
      marketing_leads: {
        Row: {
          actual_value: number | null
          assigned_to: string | null
          campaign_name: string | null
          conversation_id: string | null
          converted_at: string | null
          created_at: string | null
          estimated_value: number | null
          external_id: string | null
          first_contact_at: string | null
          id: string
          import_source: string | null
          lost_at: string | null
          lost_reason: string | null
          notes: string | null
          patient_id: string | null
          procedure_interest_id: string | null
          qualified_at: string | null
          source: string
          status: string
          updated_at: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          actual_value?: number | null
          assigned_to?: string | null
          campaign_name?: string | null
          conversation_id?: string | null
          converted_at?: string | null
          created_at?: string | null
          estimated_value?: number | null
          external_id?: string | null
          first_contact_at?: string | null
          id?: string
          import_source?: string | null
          lost_at?: string | null
          lost_reason?: string | null
          notes?: string | null
          patient_id?: string | null
          procedure_interest_id?: string | null
          qualified_at?: string | null
          source?: string
          status?: string
          updated_at?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          actual_value?: number | null
          assigned_to?: string | null
          campaign_name?: string | null
          conversation_id?: string | null
          converted_at?: string | null
          created_at?: string | null
          estimated_value?: number | null
          external_id?: string | null
          first_contact_at?: string | null
          id?: string
          import_source?: string | null
          lost_at?: string | null
          lost_reason?: string | null
          notes?: string | null
          patient_id?: string | null
          procedure_interest_id?: string | null
          qualified_at?: string | null
          source?: string
          status?: string
          updated_at?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_leads_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_leads_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_leads_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_leads_procedure_interest_id_fkey"
            columns: ["procedure_interest_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_documents: {
        Row: {
          created_at: string | null
          file_url: string
          id: string
          name: string
          patient_id: string
          type: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string | null
          file_url: string
          id?: string
          name: string
          patient_id: string
          type: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string | null
          file_url?: string
          id?: string
          name?: string
          patient_id?: string
          type?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_documents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: Json | null
          allergies: string[] | null
          assigned_to: string | null
          birth_date: string | null
          clinic_id: string | null
          comorbidities: string[] | null
          consent_terms: Json | null
          cpf: string | null
          created_at: string | null
          email: string | null
          full_name: string
          gender: string | null
          health_insurance: string | null
          id: string
          medications: string[] | null
          notes: string | null
          origin: string | null
          phone: string
          procedure_interest_id: string | null
          profile_photo_url: string | null
          responsible_name: string | null
          responsible_phone: string | null
          status: Database["public"]["Enums"]["patient_status"] | null
          updated_at: string | null
        }
        Insert: {
          address?: Json | null
          allergies?: string[] | null
          assigned_to?: string | null
          birth_date?: string | null
          clinic_id?: string | null
          comorbidities?: string[] | null
          consent_terms?: Json | null
          cpf?: string | null
          created_at?: string | null
          email?: string | null
          full_name: string
          gender?: string | null
          health_insurance?: string | null
          id?: string
          medications?: string[] | null
          notes?: string | null
          origin?: string | null
          phone: string
          procedure_interest_id?: string | null
          profile_photo_url?: string | null
          responsible_name?: string | null
          responsible_phone?: string | null
          status?: Database["public"]["Enums"]["patient_status"] | null
          updated_at?: string | null
        }
        Update: {
          address?: Json | null
          allergies?: string[] | null
          assigned_to?: string | null
          birth_date?: string | null
          clinic_id?: string | null
          comorbidities?: string[] | null
          consent_terms?: Json | null
          cpf?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string
          gender?: string | null
          health_insurance?: string | null
          id?: string
          medications?: string[] | null
          notes?: string | null
          origin?: string | null
          phone?: string
          procedure_interest_id?: string | null
          profile_photo_url?: string | null
          responsible_name?: string | null
          responsible_phone?: string | null
          status?: Database["public"]["Enums"]["patient_status"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patients_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_procedure_interest_id_fkey"
            columns: ["procedure_interest_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id"]
          },
        ]
      }
      procedures: {
        Row: {
          active: boolean | null
          base_price: number | null
          category: string
          contraindications: string[] | null
          created_at: string | null
          description: string | null
          duration_minutes: number | null
          faqs: Json | null
          id: string
          indications: string[] | null
          name: string
          preparation: string[] | null
          recovery_days: number | null
          updated_at: string | null
          whatsapp_flow_id: string | null
        }
        Insert: {
          active?: boolean | null
          base_price?: number | null
          category: string
          contraindications?: string[] | null
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          faqs?: Json | null
          id?: string
          indications?: string[] | null
          name: string
          preparation?: string[] | null
          recovery_days?: number | null
          updated_at?: string | null
          whatsapp_flow_id?: string | null
        }
        Update: {
          active?: boolean | null
          base_price?: number | null
          category?: string
          contraindications?: string[] | null
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          faqs?: Json | null
          id?: string
          indications?: string[] | null
          name?: string
          preparation?: string[] | null
          recovery_days?: number | null
          updated_at?: string | null
          whatsapp_flow_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          active: boolean | null
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string
          id: string
          phone: string | null
          professional_title: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string | null
          whatsapp_signature: string | null
        }
        Insert: {
          active?: boolean | null
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name: string
          id: string
          phone?: string | null
          professional_title?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
          whatsapp_signature?: string | null
        }
        Update: {
          active?: boolean | null
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          professional_title?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
          whatsapp_signature?: string | null
        }
        Relationships: []
      }
      reactivation_campaigns: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          max_days_inactive: number | null
          max_score: number | null
          message_template: string | null
          min_days_inactive: number | null
          min_score: number | null
          name: string
          status: string
          target_funnel_stages: string[] | null
          target_objection_types: string[] | null
          target_procedure_interests: string[] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          max_days_inactive?: number | null
          max_score?: number | null
          message_template?: string | null
          min_days_inactive?: number | null
          min_score?: number | null
          name: string
          status?: string
          target_funnel_stages?: string[] | null
          target_objection_types?: string[] | null
          target_procedure_interests?: string[] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          max_days_inactive?: number | null
          max_score?: number | null
          message_template?: string | null
          min_days_inactive?: number | null
          min_score?: number | null
          name?: string
          status?: string
          target_funnel_stages?: string[] | null
          target_objection_types?: string[] | null
          target_procedure_interests?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reactivation_campaigns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reactivation_messages: {
        Row: {
          campaign_id: string
          conversation_id: string
          created_at: string
          error_message: string | null
          generated_message: string
          id: string
          lead_analysis_id: string
          response_received_at: string | null
          sent_at: string | null
          status: string
        }
        Insert: {
          campaign_id: string
          conversation_id: string
          created_at?: string
          error_message?: string | null
          generated_message: string
          id?: string
          lead_analysis_id: string
          response_received_at?: string | null
          sent_at?: string | null
          status?: string
        }
        Update: {
          campaign_id?: string
          conversation_id?: string
          created_at?: string
          error_message?: string | null
          generated_message?: string
          id?: string
          lead_analysis_id?: string
          response_received_at?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reactivation_messages_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "reactivation_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reactivation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reactivation_messages_lead_analysis_id_fkey"
            columns: ["lead_analysis_id"]
            isOneToOne: false
            referencedRelation: "lead_analysis"
            referencedColumns: ["id"]
          },
        ]
      }
      tracking_links: {
        Row: {
          clicks: number | null
          code: string
          conversions: number | null
          created_at: string | null
          created_by: string | null
          default_message: string | null
          id: string
          is_active: boolean | null
          leads_generated: number | null
          name: string
          procedure_id: string | null
          source: string
          updated_at: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          whatsapp_number: string
        }
        Insert: {
          clicks?: number | null
          code: string
          conversions?: number | null
          created_at?: string | null
          created_by?: string | null
          default_message?: string | null
          id?: string
          is_active?: boolean | null
          leads_generated?: number | null
          name: string
          procedure_id?: string | null
          source: string
          updated_at?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          whatsapp_number: string
        }
        Update: {
          clicks?: number | null
          code?: string
          conversions?: number | null
          created_at?: string | null
          created_by?: string | null
          default_message?: string | null
          id?: string
          is_active?: boolean | null
          leads_generated?: number | null
          name?: string
          procedure_id?: string | null
          source?: string
          updated_at?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          whatsapp_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "tracking_links_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tracking_links_procedure_id_fkey"
            columns: ["procedure_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_conversations: {
        Row: {
          ai_enabled: boolean | null
          assigned_to: string | null
          created_at: string | null
          external_id: string | null
          hours_without_response: number | null
          id: string
          instructions: string | null
          internal_notes: string | null
          kanban_card_id: string | null
          last_human_response_at: string | null
          last_message_at: string | null
          lead_source: string | null
          patient_id: string | null
          phone: string
          profile_name: string | null
          profile_photo_url: string | null
          status: Database["public"]["Enums"]["conversation_status"] | null
          tags: string[] | null
          tracking_link_id: string | null
          unread_count: number | null
          updated_at: string | null
          urgency_level: string | null
        }
        Insert: {
          ai_enabled?: boolean | null
          assigned_to?: string | null
          created_at?: string | null
          external_id?: string | null
          hours_without_response?: number | null
          id?: string
          instructions?: string | null
          internal_notes?: string | null
          kanban_card_id?: string | null
          last_human_response_at?: string | null
          last_message_at?: string | null
          lead_source?: string | null
          patient_id?: string | null
          phone: string
          profile_name?: string | null
          profile_photo_url?: string | null
          status?: Database["public"]["Enums"]["conversation_status"] | null
          tags?: string[] | null
          tracking_link_id?: string | null
          unread_count?: number | null
          updated_at?: string | null
          urgency_level?: string | null
        }
        Update: {
          ai_enabled?: boolean | null
          assigned_to?: string | null
          created_at?: string | null
          external_id?: string | null
          hours_without_response?: number | null
          id?: string
          instructions?: string | null
          internal_notes?: string | null
          kanban_card_id?: string | null
          last_human_response_at?: string | null
          last_message_at?: string | null
          lead_source?: string | null
          patient_id?: string | null
          phone?: string
          profile_name?: string | null
          profile_photo_url?: string | null
          status?: Database["public"]["Enums"]["conversation_status"] | null
          tags?: string[] | null
          tracking_link_id?: string | null
          unread_count?: number | null
          updated_at?: string | null
          urgency_level?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_kanban_card_id_fkey"
            columns: ["kanban_card_id"]
            isOneToOne: false
            referencedRelation: "kanban_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_tracking_link_id_fkey"
            columns: ["tracking_link_id"]
            isOneToOne: false
            referencedRelation: "tracking_links"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_flow_steps: {
        Row: {
          content: string | null
          created_at: string | null
          delay_seconds: number | null
          flow_id: string
          id: string
          media_url: string | null
          message_type: string
          position: number
          typing_simulation: boolean | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          delay_seconds?: number | null
          flow_id: string
          id?: string
          media_url?: string | null
          message_type?: string
          position: number
          typing_simulation?: boolean | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          delay_seconds?: number | null
          flow_id?: string
          id?: string
          media_url?: string | null
          message_type?: string
          position?: number
          typing_simulation?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_flow_steps_flow_id_fkey"
            columns: ["flow_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_flows"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_flows: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          shortcut: string | null
          trigger_keyword: string | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          shortcut?: string | null
          trigger_keyword?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          shortcut?: string | null
          trigger_keyword?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string | null
          direction: string
          id: string
          is_ai_response: boolean | null
          is_system_message: boolean | null
          is_view_once: boolean | null
          media_height: number | null
          media_mime_type: string | null
          media_url: string | null
          media_width: number | null
          message_type: string | null
          sent_by: string | null
          status: string | null
          thumbnail_url: string | null
          wa_message_id: string | null
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string | null
          direction: string
          id?: string
          is_ai_response?: boolean | null
          is_system_message?: boolean | null
          is_view_once?: boolean | null
          media_height?: number | null
          media_mime_type?: string | null
          media_url?: string | null
          media_width?: number | null
          message_type?: string | null
          sent_by?: string | null
          status?: string | null
          thumbnail_url?: string | null
          wa_message_id?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string | null
          direction?: string
          id?: string
          is_ai_response?: boolean | null
          is_system_message?: boolean | null
          is_view_once?: boolean | null
          media_height?: number | null
          media_mime_type?: string | null
          media_url?: string | null
          media_width?: number | null
          message_type?: string | null
          sent_by?: string | null
          status?: string | null
          thumbnail_url?: string | null
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_templates: {
        Row: {
          active: boolean | null
          buttons: Json | null
          category: string
          content: string
          created_at: string | null
          id: string
          media_url: string | null
          name: string
        }
        Insert: {
          active?: boolean | null
          buttons?: Json | null
          category: string
          content: string
          created_at?: string | null
          id?: string
          media_url?: string | null
          name: string
        }
        Update: {
          active?: boolean | null
          buttons?: Json | null
          category?: string
          content?: string
          created_at?: string | null
          id?: string
          media_url?: string | null
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { user_id: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      has_any_role: {
        Args: {
          allowed_roles: Database["public"]["Enums"]["user_role"][]
          user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      appointment_status:
        | "agendado"
        | "confirmado"
        | "em_espera"
        | "em_atendimento"
        | "concluido"
        | "cancelado"
        | "falta"
      appointment_type:
        | "avaliacao"
        | "retorno"
        | "procedimento"
        | "pos_op"
        | "revisao"
      automation_action:
        | "move_to_column"
        | "send_whatsapp"
        | "change_priority"
        | "assign_user"
      automation_trigger:
        | "checklist_complete"
        | "card_overdue"
        | "days_in_column"
        | "card_moved_to_column"
      conversation_status:
        | "novo"
        | "em_atendimento"
        | "avaliacao_agendada"
        | "pre_op"
        | "pos_op"
        | "finalizado"
        | "arquivado"
      patient_status:
        | "lead"
        | "avaliacao"
        | "pre_op"
        | "pos_op"
        | "recuperacao"
        | "finalizado"
        | "arquivado"
      transaction_status: "pendente" | "pago" | "atrasado" | "cancelado"
      transaction_type: "receita" | "despesa"
      user_role:
        | "master"
        | "admin"
        | "secretaria"
        | "enfermagem"
        | "financeiro"
        | "medico"
        | "marketing"
        | "leitura"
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
      appointment_status: [
        "agendado",
        "confirmado",
        "em_espera",
        "em_atendimento",
        "concluido",
        "cancelado",
        "falta",
      ],
      appointment_type: [
        "avaliacao",
        "retorno",
        "procedimento",
        "pos_op",
        "revisao",
      ],
      automation_action: [
        "move_to_column",
        "send_whatsapp",
        "change_priority",
        "assign_user",
      ],
      automation_trigger: [
        "checklist_complete",
        "card_overdue",
        "days_in_column",
        "card_moved_to_column",
      ],
      conversation_status: [
        "novo",
        "em_atendimento",
        "avaliacao_agendada",
        "pre_op",
        "pos_op",
        "finalizado",
        "arquivado",
      ],
      patient_status: [
        "lead",
        "avaliacao",
        "pre_op",
        "pos_op",
        "recuperacao",
        "finalizado",
        "arquivado",
      ],
      transaction_status: ["pendente", "pago", "atrasado", "cancelado"],
      transaction_type: ["receita", "despesa"],
      user_role: [
        "master",
        "admin",
        "secretaria",
        "enfermagem",
        "financeiro",
        "medico",
        "marketing",
        "leitura",
      ],
    },
  },
} as const
