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
      affiliate_clicks: {
        Row: {
          code: string
          created_at: string
          id: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: number
        }
        Update: {
          code?: string
          created_at?: string
          id?: number
        }
        Relationships: []
      }
      affiliate_referrals: {
        Row: {
          affiliate_id: string
          commission_amount: number
          id: string
          paid_at: string | null
          product: string | null
          purchased_at: string
          sale_amount: number
          status: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          commission_amount: number
          id?: string
          paid_at?: string | null
          product?: string | null
          purchased_at?: string
          sale_amount: number
          status?: string
          transaction_id: string
        }
        Update: {
          affiliate_id?: string
          commission_amount?: number
          id?: string
          paid_at?: string | null
          product?: string | null
          purchased_at?: string
          sale_amount?: number
          status?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_referrals_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliates: {
        Row: {
          code: string
          commission_pct: number
          created_at: string
          disabled: boolean
          email: string
          id: string
          name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          commission_pct?: number
          created_at?: string
          disabled?: boolean
          email: string
          id?: string
          name: string
          user_id?: string | null
        }
        Update: {
          code?: string
          commission_pct?: number
          created_at?: string
          disabled?: boolean
          email?: string
          id?: string
          name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ai_experiments: {
        Row: {
          decided_at: string | null
          dimension: string
          hypothesis: string
          id: string
          metric: string
          name: string
          results: NonNullable<Json>
          started_at: string
          status: string
          variants: NonNullable<Json>
          winner: string | null
        }
        ComputedFields: never
        Insert: {
          decided_at?: string | null
          dimension: string
          hypothesis?: string
          id?: string
          metric?: string
          name: string
          results?: NonNullable<Json>
          started_at?: string
          status?: string
          variants?: NonNullable<Json>
          winner?: string | null
        }
        Update: {
          decided_at?: string | null
          dimension?: string
          hypothesis?: string
          id?: string
          metric?: string
          name?: string
          results?: NonNullable<Json>
          started_at?: string
          status?: string
          variants?: NonNullable<Json>
          winner?: string | null
        }
        Relationships: []
      }
      ai_generations: {
        Row: {
          created_at: string
          created_by: string | null
          decided_at: string | null
          id: string
          kind: string
          model: string | null
          notes: string | null
          payload: NonNullable<Json>
          preview_url: string | null
          published_ref_id: string | null
          quality_score: number | null
          scheduled_for: string | null
          seo_score: number | null
          status: string
          title: string
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          id?: string
          kind: string
          model?: string | null
          notes?: string | null
          payload?: NonNullable<Json>
          preview_url?: string | null
          published_ref_id?: string | null
          quality_score?: number | null
          scheduled_for?: string | null
          seo_score?: number | null
          status?: string
          title: string
          topic?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          id?: string
          kind?: string
          model?: string | null
          notes?: string | null
          payload?: NonNullable<Json>
          preview_url?: string | null
          published_ref_id?: string | null
          quality_score?: number | null
          scheduled_for?: string | null
          seo_score?: number | null
          status?: string
          title?: string
          topic?: string | null
        }
        Relationships: []
      }
      ai_recommendations: {
        Row: {
          action: NonNullable<Json>
          created_at: string
          evidence: NonNullable<Json>
          for_date: string
          id: string
          kind: string
          priority: number
          reasoning: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          action?: NonNullable<Json>
          created_at?: string
          evidence?: NonNullable<Json>
          for_date?: string
          id?: string
          kind?: string
          priority?: number
          reasoning: string
          status?: string
          title: string
        }
        Update: {
          action?: NonNullable<Json>
          created_at?: string
          evidence?: NonNullable<Json>
          for_date?: string
          id?: string
          kind?: string
          priority?: number
          reasoning?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      ai_topics: {
        Row: {
          ai_score: number | null
          category: string | null
          competition: string | null
          discovered_at: string
          id: string
          notes: string | null
          pinterest_score: number | null
          recommendation: string | null
          search_volume: number | null
          seasonal_score: number | null
          topic: string
          trend_score: number | null
        }
        ComputedFields: never
        Insert: {
          ai_score?: number | null
          category?: string | null
          competition?: string | null
          discovered_at?: string
          id?: string
          notes?: string | null
          pinterest_score?: number | null
          recommendation?: string | null
          search_volume?: number | null
          seasonal_score?: number | null
          topic: string
          trend_score?: number | null
        }
        Update: {
          ai_score?: number | null
          category?: string | null
          competition?: string | null
          discovered_at?: string
          id?: string
          notes?: string | null
          pinterest_score?: number | null
          recommendation?: string | null
          search_volume?: number | null
          seasonal_score?: number | null
          topic?: string
          trend_score?: number | null
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          metadata: NonNullable<Json>
          occurred_at: string
          path: string | null
          ref_id: string | null
          ref_slug: string | null
          session_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          metadata?: NonNullable<Json>
          occurred_at?: string
          path?: string | null
          ref_id?: string | null
          ref_slug?: string | null
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          occurred_at?: string
          path?: string | null
          ref_id?: string | null
          ref_slug?: string | null
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          description: string | null
          id: string
          is_secret: boolean
          key: string
          updated_at: string
          value: string | null
          value_ciphertext: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          is_secret?: boolean
          key: string
          updated_at?: string
          value?: string | null
          value_ciphertext?: string
        }
        Update: {
          description?: string | null
          id?: string
          is_secret?: boolean
          key?: string
          updated_at?: string
          value?: string | null
          value_ciphertext?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_id: string | null
          author_name: string | null
          category: string | null
          content: string
          created_at: string
          diet_tags: string[]
          excerpt: string | null
          featured_image_url: string | null
          hero_image_id: string | null
          id: string
          link_category: string | null
          main_ingredients: string[]
          occasions: string[]
          published_at: string | null
          read_minutes: number | null
          reading_time_minutes: number | null
          roundup_tag: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: string
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_name?: string | null
          category?: string | null
          content?: string
          created_at?: string
          diet_tags?: string[]
          excerpt?: string | null
          featured_image_url?: string | null
          hero_image_id?: string | null
          id?: string
          link_category?: string | null
          main_ingredients?: string[]
          occasions?: string[]
          published_at?: string | null
          read_minutes?: number | null
          reading_time_minutes?: number | null
          roundup_tag?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          category?: string | null
          content?: string
          created_at?: string
          diet_tags?: string[]
          excerpt?: string | null
          featured_image_url?: string | null
          hero_image_id?: string | null
          id?: string
          link_category?: string | null
          main_ingredients?: string[]
          occasions?: string[]
          published_at?: string | null
          read_minutes?: number | null
          reading_time_minutes?: number | null
          roundup_tag?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_posts_hero_image_id_fkey"
            columns: ["hero_image_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_checks: {
        Row: {
          checked_at: string
          generation_id: string | null
          id: string
          issues: NonNullable<Json>
          notes: string | null
          score: number
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          generation_id?: string | null
          id?: string
          issues?: NonNullable<Json>
          notes?: string | null
          score?: number
        }
        Update: {
          checked_at?: string
          generation_id?: string | null
          id?: string
          issues?: NonNullable<Json>
          notes?: string | null
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "brand_checks_generation_id_fkey"
            columns: ["generation_id"]
            isOneToOne: false
            referencedRelation: "ai_generations"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_rules: {
        Row: {
          active: boolean
          category: string
          created_at: string
          id: string
          rule: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: string
          created_at?: string
          id?: string
          rule: string
          updated_at?: string
          weight?: number
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          id?: string
          rule?: string
          updated_at?: string
          weight?: number
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_id: string | null
          name: string
          parent_id: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_id?: string | null
          name: string
          parent_id?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_id?: string | null
          name?: string
          parent_id?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          featured: boolean
          id: string
          image_id: string | null
          is_featured: boolean
          name: string
          seo_description: string | null
          seo_title: string | null
          slug: string
          sort_order: number
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          featured?: boolean
          id?: string
          image_id?: string | null
          is_featured?: boolean
          name?: string
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          featured?: boolean
          id?: string
          image_id?: string | null
          is_featured?: boolean
          name?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collections_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      content_categories: {
        Row: {
          category_id: string
          content_id: string
          content_type: string
          created_at: string
          id: string
          is_primary: boolean
        }
        ComputedFields: never
        Insert: {
          category_id: string
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          is_primary?: boolean
        }
        Update: {
          category_id?: string
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          is_primary?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "content_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      content_collections: {
        Row: {
          collection_id: string
          content_id: string
          content_type: string
          created_at: string
          display_order: number
          id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          content_id: string
          content_type: string
          created_at?: string
          display_order?: number
          id?: string
          sort_order?: number
        }
        Update: {
          collection_id?: string
          content_id?: string
          content_type?: string
          created_at?: string
          display_order?: number
          id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_collections_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
        ]
      }
      content_relations: {
        Row: {
          created_at: string
          display_order: number
          from_id: string
          from_type: string
          id: string
          relation: string
          relation_type: string
          sort_order: number
          to_id: string
          to_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          from_id: string
          from_type: string
          id?: string
          relation?: string
          relation_type?: string
          sort_order?: number
          to_id: string
          to_type: string
        }
        Update: {
          created_at?: string
          display_order?: number
          from_id?: string
          from_type?: string
          id?: string
          relation?: string
          relation_type?: string
          sort_order?: number
          to_id?: string
          to_type?: string
        }
        Relationships: []
      }
      content_schedule: {
        Row: {
          created_at: string
          id: string
          kind: string
          notes: string | null
          ref_id: string | null
          scheduled_for: string
          status: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          notes?: string | null
          ref_id?: string | null
          scheduled_for: string
          status?: string
          title?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          notes?: string | null
          ref_id?: string | null
          scheduled_for?: string
          status?: string
          title?: string | null
        }
        Relationships: []
      }
      cookbook_downloads: {
        Row: {
          confirmation_email_sent_at: string | null
          created_at: string
          download_count: number
          email: string | null
          id: string
          last_downloaded_at: string | null
          stripe_session_id: string
        }
        ComputedFields: never
        Insert: {
          confirmation_email_sent_at?: string | null
          created_at?: string
          download_count?: number
          email?: string | null
          id?: string
          last_downloaded_at?: string | null
          stripe_session_id: string
        }
        Update: {
          confirmation_email_sent_at?: string | null
          created_at?: string
          download_count?: number
          email?: string | null
          id?: string
          last_downloaded_at?: string | null
          stripe_session_id?: string
        }
        Relationships: []
      }
      email_campaigns: {
        Row: {
          clicks_count: number
          created_at: string
          html_body: string | null
          id: string
          kind: string
          name: string
          opens_count: number
          plain_text: string | null
          preview_text: string | null
          recipients_count: number
          scheduled_for: string | null
          segment: string
          sent_at: string | null
          sequence: string | null
          stats: NonNullable<Json>
          status: string
          subject: string
          template: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clicks_count?: number
          created_at?: string
          html_body?: string | null
          id?: string
          kind?: string
          name: string
          opens_count?: number
          plain_text?: string | null
          preview_text?: string | null
          recipients_count?: number
          scheduled_for?: string | null
          segment?: string
          sent_at?: string | null
          sequence?: string | null
          stats?: NonNullable<Json>
          status?: string
          subject: string
          template?: string
          updated_at?: string
        }
        Update: {
          clicks_count?: number
          created_at?: string
          html_body?: string | null
          id?: string
          kind?: string
          name?: string
          opens_count?: number
          plain_text?: string | null
          preview_text?: string | null
          recipients_count?: number
          scheduled_for?: string | null
          segment?: string
          sent_at?: string | null
          sequence?: string | null
          stats?: NonNullable<Json>
          status?: string
          subject?: string
          template?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: NonNullable<Json>
          recipient: string | null
          recipient_email: string
          status: string
          subject: string | null
          template: string | null
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: NonNullable<Json>
          recipient?: string | null
          recipient_email?: string
          status?: string
          subject?: string | null
          template?: string | null
          template_name?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: NonNullable<Json>
          recipient?: string | null
          recipient_email?: string
          status?: string
          subject?: string | null
          template?: string | null
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      free_guide_downloads: {
        Row: {
          created_at: string
          downloaded_at: string
          email: string
          id: string
          ip_address: string | null
          source: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          downloaded_at?: string
          email: string
          id?: string
          ip_address?: string | null
          source?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          downloaded_at?: string
          email?: string
          id?: string
          ip_address?: string | null
          source?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      homepage_sections: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          display_order: number
          enabled: boolean
          id: string
          kind: string | null
          section_key: string | null
          sort_order: number
          subtitle: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          display_order?: number
          enabled?: boolean
          id?: string
          kind?: string | null
          section_key?: string | null
          sort_order?: number
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          display_order?: number
          enabled?: boolean
          id?: string
          kind?: string | null
          section_key?: string | null
          sort_order?: number
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      learning_insights: {
        Row: {
          computed_at: string
          confidence: number
          dimension: string
          dimension_value: string
          evidence: NonNullable<Json>
          id: string
          lift_pct: number
          metric: string
          sample_size: number
          score: number
          status: string
          summary: string
          window_days: number
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          confidence?: number
          dimension: string
          dimension_value: string
          evidence?: NonNullable<Json>
          id?: string
          lift_pct?: number
          metric: string
          sample_size?: number
          score?: number
          status?: string
          summary: string
          window_days?: number
        }
        Update: {
          computed_at?: string
          confidence?: number
          dimension?: string
          dimension_value?: string
          evidence?: NonNullable<Json>
          id?: string
          lift_pct?: number
          metric?: string
          sample_size?: number
          score?: number
          status?: string
          summary?: string
          window_days?: number
        }
        Relationships: []
      }
      learning_signals: {
        Row: {
          created_at: string
          dimensions: NonNullable<Json>
          entity_id: string | null
          entity_ref: string | null
          entity_type: string
          id: string
          metric: string
          occurred_at: string
          source: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dimensions?: NonNullable<Json>
          entity_id?: string | null
          entity_ref?: string | null
          entity_type?: string
          id?: string
          metric: string
          occurred_at?: string
          source: string
          value?: number
        }
        Update: {
          created_at?: string
          dimensions?: NonNullable<Json>
          entity_id?: string | null
          entity_ref?: string | null
          entity_type?: string
          id?: string
          metric?: string
          occurred_at?: string
          source?: string
          value?: number
        }
        Relationships: []
      }
      media: {
        Row: {
          alt: string
          alt_text: string | null
          blur_data_url: string | null
          byte_size: number | null
          caption: string | null
          created_at: string
          created_by: string | null
          file_name: string | null
          height: number | null
          id: string
          mime_type: string | null
          public_url: string | null
          source: string | null
          source_details: NonNullable<Json>
          storage_path: string | null
          tags: string[]
          title: string | null
          updated_at: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          alt?: string
          alt_text?: string | null
          blur_data_url?: string | null
          byte_size?: number | null
          caption?: string | null
          created_at?: string
          created_by?: string | null
          file_name?: string | null
          height?: number | null
          id?: string
          mime_type?: string | null
          public_url?: string | null
          source?: string | null
          source_details?: NonNullable<Json>
          storage_path?: string | null
          tags?: string[]
          title?: string | null
          updated_at?: string
          width?: number | null
        }
        Update: {
          alt?: string
          alt_text?: string | null
          blur_data_url?: string | null
          byte_size?: number | null
          caption?: string | null
          created_at?: string
          created_by?: string | null
          file_name?: string | null
          height?: number | null
          id?: string
          mime_type?: string | null
          public_url?: string | null
          source?: string | null
          source_details?: NonNullable<Json>
          storage_path?: string | null
          tags?: string[]
          title?: string | null
          updated_at?: string
          width?: number | null
        }
        Relationships: []
      }
      pin_image_jobs: {
        Row: {
          attempts: NonNullable<Json>
          created_at: string
          created_by: string
          credits_charged: number | null
          error: string | null
          id: string
          image_url: string | null
          processing: boolean
          prompt: string
          provider_index: number
          provider_job_id: string | null
          providers: NonNullable<Json>
          status: string
          storage_path: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: NonNullable<Json>
          created_at?: string
          created_by: string
          credits_charged?: number | null
          error?: string | null
          id?: string
          image_url?: string | null
          processing?: boolean
          prompt: string
          provider_index?: number
          provider_job_id?: string | null
          providers?: NonNullable<Json>
          status?: string
          storage_path?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: NonNullable<Json>
          created_at?: string
          created_by?: string
          credits_charged?: number | null
          error?: string | null
          id?: string
          image_url?: string | null
          processing?: boolean
          prompt?: string
          provider_index?: number
          provider_job_id?: string | null
          providers?: NonNullable<Json>
          status?: string
          storage_path?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pinterest_accounts: {
        Row: {
          access_token_ciphertext: string
          account_name: string | null
          connected_at: string
          connection_status: string
          expires_at: string | null
          id: string
          last_error: string | null
          pinterest_user_id: string | null
          refresh_expires_at: string | null
          refresh_token_ciphertext: string | null
          scopes: string | null
          token_type: string | null
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          access_token_ciphertext: string
          account_name?: string | null
          connected_at?: string
          connection_status?: string
          expires_at?: string | null
          id?: string
          last_error?: string | null
          pinterest_user_id?: string | null
          refresh_expires_at?: string | null
          refresh_token_ciphertext?: string | null
          scopes?: string | null
          token_type?: string | null
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          access_token_ciphertext?: string
          account_name?: string | null
          connected_at?: string
          connection_status?: string
          expires_at?: string | null
          id?: string
          last_error?: string | null
          pinterest_user_id?: string | null
          refresh_expires_at?: string | null
          refresh_token_ciphertext?: string | null
          scopes?: string | null
          token_type?: string | null
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      pinterest_oauth_states: {
        Row: {
          consumed_at: string | null
          created_at: string
          diagnostics: NonNullable<Json>
          expires_at: string
          failure_code: string | null
          redirect_uri: string
          state_hash: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          diagnostics?: NonNullable<Json>
          expires_at: string
          failure_code?: string | null
          redirect_uri: string
          state_hash: string
          status?: string
          user_id: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          diagnostics?: NonNullable<Json>
          expires_at?: string
          failure_code?: string | null
          redirect_uri?: string
          state_hash?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      pinterest_pins: {
        Row: {
          alt_text: string | null
          board_id: string | null
          created_at: string
          description: string | null
          error: string | null
          generation_id: string | null
          id: string
          image_url: string
          link_url: string | null
          pin_id: string | null
          published_at: string | null
          scheduled_for: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          board_id?: string | null
          created_at?: string
          description?: string | null
          error?: string | null
          generation_id?: string | null
          id?: string
          image_url: string
          link_url?: string | null
          pin_id?: string | null
          published_at?: string | null
          scheduled_for?: string | null
          status?: string
          title: string
        }
        Update: {
          alt_text?: string | null
          board_id?: string | null
          created_at?: string
          description?: string | null
          error?: string | null
          generation_id?: string | null
          id?: string
          image_url?: string
          link_url?: string | null
          pin_id?: string | null
          published_at?: string | null
          scheduled_for?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "pinterest_pins_generation_id_fkey"
            columns: ["generation_id"]
            isOneToOne: false
            referencedRelation: "ai_generations"
            referencedColumns: ["id"]
          },
        ]
      }
      pinterest_posts: {
        Row: {
          board_id: string | null
          board_name: string | null
          clicks: number
          created_at: string
          description: string | null
          destination_url: string
          error: string | null
          generation_id: string | null
          id: string
          image_url: string | null
          pin_id: string | null
          published_at: string | null
          scheduled_for: string | null
          slug: string
          status: string
          target_path: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          board_id?: string | null
          board_name?: string | null
          clicks?: number
          created_at?: string
          description?: string | null
          destination_url: string
          error?: string | null
          generation_id?: string | null
          id?: string
          image_url?: string | null
          pin_id?: string | null
          published_at?: string | null
          scheduled_for?: string | null
          slug: string
          status?: string
          target_path?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          board_id?: string | null
          board_name?: string | null
          clicks?: number
          created_at?: string
          description?: string | null
          destination_url?: string
          error?: string | null
          generation_id?: string | null
          id?: string
          image_url?: string | null
          pin_id?: string | null
          published_at?: string | null
          scheduled_for?: string | null
          slug?: string
          status?: string
          target_path?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pinterest_posts_generation_id_fkey"
            columns: ["generation_id"]
            isOneToOne: false
            referencedRelation: "ai_generations"
            referencedColumns: ["id"]
          },
        ]
      }
      post_versions: {
        Row: {
          changed_fields: string[]
          created_at: string
          id: string
          post_id: string
          snapshot: NonNullable<Json>
          source: string
        }
        ComputedFields: never
        Insert: {
          changed_fields?: string[]
          created_at?: string
          id?: string
          post_id: string
          snapshot: NonNullable<Json>
          source?: string
        }
        Update: {
          changed_fields?: string[]
          created_at?: string
          id?: string
          post_id?: string
          snapshot?: NonNullable<Json>
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_versions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      prep_cookbooks: {
        Row: {
          active: boolean
          cover_url: string | null
          created_at: string
          description: string | null
          id: string
          is_builtin: boolean
          slug: string
          sort: number
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_builtin?: boolean
          slug: string
          sort?: number
          title: string
        }
        Update: {
          active?: boolean
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_builtin?: boolean
          slug?: string
          sort?: number
          title?: string
        }
        Relationships: []
      }
      prep_favorites: {
        Row: {
          created_at: string
          recipe_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          recipe_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          recipe_id?: string
          user_id?: string
        }
        Relationships: []
      }
      prep_meal_plans: {
        Row: {
          created_at: string
          grocery_checked: string[]
          id: string
          is_current: boolean
          name: string
          prep_done: string[]
          slots: NonNullable<Json>
          source: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grocery_checked?: string[]
          id?: string
          is_current?: boolean
          name?: string
          prep_done?: string[]
          slots?: NonNullable<Json>
          source?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          grocery_checked?: string[]
          id?: string
          is_current?: boolean
          name?: string
          prep_done?: string[]
          slots?: NonNullable<Json>
          source?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      prep_members: {
        Row: {
          created_at: string
          email: string
          granted_by: string | null
          id: string
          last_seen_at: string | null
          note: string | null
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          granted_by?: string | null
          id?: string
          last_seen_at?: string | null
          note?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          granted_by?: string | null
          id?: string
          last_seen_at?: string | null
          note?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      prep_pantry_items: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      prep_profiles: {
        Row: {
          allergies: string[]
          budget: string | null
          created_at: string
          dislikes: string[]
          display_name: string | null
          goal: string | null
          id: string
          onboarded: boolean
          prep_day: string | null
          protein_target: number
          servings: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allergies?: string[]
          budget?: string | null
          created_at?: string
          dislikes?: string[]
          display_name?: string | null
          goal?: string | null
          id: string
          onboarded?: boolean
          prep_day?: string | null
          protein_target?: number
          servings?: number
          updated_at?: string
        }
        Update: {
          allergies?: string[]
          budget?: string | null
          created_at?: string
          dislikes?: string[]
          display_name?: string | null
          goal?: string | null
          id?: string
          onboarded?: boolean
          prep_day?: string | null
          protein_target?: number
          servings?: number
          updated_at?: string
        }
        Relationships: []
      }
      prep_purchases: {
        Row: {
          created_at: string
          email: string | null
          environment: string
          id: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          environment?: string
          id?: string
          transaction_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          environment?: string
          id?: string
          transaction_id?: string
        }
        Relationships: []
      }
      prep_recipes: {
        Row: {
          active: boolean
          cookbook_id: string
          created_at: string
          data: NonNullable<Json>
          id: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cookbook_id: string
          created_at?: string
          data: NonNullable<Json>
          id?: string
          slug: string
        }
        Update: {
          active?: boolean
          cookbook_id?: string
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "prep_recipes_cookbook_id_fkey"
            columns: ["cookbook_id"]
            isOneToOne: false
            referencedRelation: "prep_cookbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_settings: {
        Row: {
          compare_at_cents: number
          currency: string
          guarantee_days: number
          id: boolean
          price_cents: number
          regular_price: number
          sale_badge: string
          sale_end_at: string | null
          sale_price: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          compare_at_cents?: number
          currency?: string
          guarantee_days?: number
          id?: boolean
          price_cents?: number
          regular_price?: number
          sale_badge?: string
          sale_end_at?: string | null
          sale_price?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          compare_at_cents?: number
          currency?: string
          guarantee_days?: number
          id?: boolean
          price_cents?: number
          regular_price?: number
          sale_badge?: string
          sale_end_at?: string | null
          sale_price?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      product_categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          name: string | null
          slug: string
          sort_order: number
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name?: string | null
          slug: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name?: string | null
          slug?: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          benefits: NonNullable<Json>
          bonus_files: NonNullable<Json>
          category_id: string | null
          compare_at_cents: number
          cover_image_id: string | null
          cover_image_url: string | null
          created_at: string
          currency: string
          description: string | null
          features: NonNullable<Json>
          gallery_urls: string[]
          id: string
          is_bestseller: boolean
          is_featured: boolean
          original_price_cents: number | null
          paddle_price_external_id: string | null
          paddle_price_id: string | null
          pdf_asset_url: string | null
          pdf_storage_path: string | null
          pinterest_description: string | null
          price_cents: number
          published_at: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: string
          subtitle: string | null
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          benefits?: NonNullable<Json>
          bonus_files?: NonNullable<Json>
          category_id?: string | null
          compare_at_cents?: number
          cover_image_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          features?: NonNullable<Json>
          gallery_urls?: string[]
          id?: string
          is_bestseller?: boolean
          is_featured?: boolean
          original_price_cents?: number | null
          paddle_price_external_id?: string | null
          paddle_price_id?: string | null
          pdf_asset_url?: string | null
          pdf_storage_path?: string | null
          pinterest_description?: string | null
          price_cents?: number
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: string
          subtitle?: string | null
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          benefits?: NonNullable<Json>
          bonus_files?: NonNullable<Json>
          category_id?: string | null
          compare_at_cents?: number
          cover_image_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          features?: NonNullable<Json>
          gallery_urls?: string[]
          id?: string
          is_bestseller?: boolean
          is_featured?: boolean
          original_price_cents?: number | null
          paddle_price_external_id?: string | null
          paddle_price_id?: string | null
          pdf_asset_url?: string | null
          pdf_storage_path?: string | null
          pinterest_description?: string | null
          price_cents?: number
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: string
          subtitle?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_versions: {
        Row: {
          changed_fields: string[]
          created_at: string
          id: string
          recipe_id: string
          snapshot: NonNullable<Json>
          source: string
        }
        ComputedFields: never
        Insert: {
          changed_fields?: string[]
          created_at?: string
          id?: string
          recipe_id: string
          snapshot: NonNullable<Json>
          source?: string
        }
        Update: {
          changed_fields?: string[]
          created_at?: string
          id?: string
          recipe_id?: string
          snapshot?: NonNullable<Json>
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_versions_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          author_id: string | null
          calories: number | null
          carbs_grams: number | null
          cook_minutes: number | null
          cook_time_minutes: number | null
          created_at: string
          description: string | null
          diet_tags: string[]
          difficulty: string
          equipment: string[]
          fat_grams: number | null
          featured: boolean
          fiber_grams: number | null
          gallery_ids: string[]
          hero_image_id: string | null
          id: string
          ingredients: NonNullable<Json>
          instructions: NonNullable<Json>
          is_featured: boolean
          link_category: string | null
          main_ingredients: string[]
          nutrition: NonNullable<Json>
          occasions: string[]
          pinterest_description: string | null
          prep_minutes: number | null
          prep_time_minutes: number | null
          protein_grams: number | null
          published_at: string | null
          seo_description: string | null
          seo_title: string | null
          servings: string | null
          slug: string
          status: string
          subtitle: string | null
          tags: string[]
          tips: NonNullable<Json>
          title: string
          total_time_minutes: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          calories?: number | null
          carbs_grams?: number | null
          cook_minutes?: number | null
          cook_time_minutes?: number | null
          created_at?: string
          description?: string | null
          diet_tags?: string[]
          difficulty?: string
          equipment?: string[]
          fat_grams?: number | null
          featured?: boolean
          fiber_grams?: number | null
          gallery_ids?: string[]
          hero_image_id?: string | null
          id?: string
          ingredients?: NonNullable<Json>
          instructions?: NonNullable<Json>
          is_featured?: boolean
          link_category?: string | null
          main_ingredients?: string[]
          nutrition?: NonNullable<Json>
          occasions?: string[]
          pinterest_description?: string | null
          prep_minutes?: number | null
          prep_time_minutes?: number | null
          protein_grams?: number | null
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          servings?: string | null
          slug: string
          status?: string
          subtitle?: string | null
          tags?: string[]
          tips?: NonNullable<Json>
          title: string
          total_time_minutes?: number | null
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          calories?: number | null
          carbs_grams?: number | null
          cook_minutes?: number | null
          cook_time_minutes?: number | null
          created_at?: string
          description?: string | null
          diet_tags?: string[]
          difficulty?: string
          equipment?: string[]
          fat_grams?: number | null
          featured?: boolean
          fiber_grams?: number | null
          gallery_ids?: string[]
          hero_image_id?: string | null
          id?: string
          ingredients?: NonNullable<Json>
          instructions?: NonNullable<Json>
          is_featured?: boolean
          link_category?: string | null
          main_ingredients?: string[]
          nutrition?: NonNullable<Json>
          occasions?: string[]
          pinterest_description?: string | null
          prep_minutes?: number | null
          prep_time_minutes?: number | null
          protein_grams?: number | null
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          servings?: string | null
          slug?: string
          status?: string
          subtitle?: string | null
          tags?: string[]
          tips?: NonNullable<Json>
          title?: string
          total_time_minutes?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipes_hero_image_id_fkey"
            columns: ["hero_image_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          approved: boolean
          consent: boolean
          country: string | null
          created_at: string
          id: string
          location: string | null
          name: string
          photo_url: string | null
          product_id: string | null
          quote: string
          rating: number
          status: string
          stripe_session_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          consent?: boolean
          country?: string | null
          created_at?: string
          id?: string
          location?: string | null
          name: string
          photo_url?: string | null
          product_id?: string | null
          quote: string
          rating: number
          status?: string
          stripe_session_id?: string | null
        }
        Update: {
          approved?: boolean
          consent?: boolean
          country?: string | null
          created_at?: string
          id?: string
          location?: string | null
          name?: string
          photo_url?: string | null
          product_id?: string | null
          quote?: string
          rating?: number
          status?: string
          stripe_session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      subscribers: {
        Row: {
          email: string
          id: string
          source: string
          stripe_session_id: string | null
          subscribed_at: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          source?: string
          stripe_session_id?: string | null
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Update: {
          email?: string
          id?: string
          source?: string
          stripe_session_id?: string | null
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: { Args: { _role: string; _user_id: string }; Returns: boolean }
      increment_pin_click: { Args: { _slug: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "moderator" | "member" | "boss"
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
      app_role: ["admin", "moderator", "member", "boss"],
    },
  },
} as const
