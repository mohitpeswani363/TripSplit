/**
 * TypeScript description of the TripSplit database.
 * Mirrors supabase/migrations/20261207000000_initial_schema.sql.
 *
 * When the schema changes, update this file. Once the Supabase CLI is linked
 * you can generate it instead:
 *   npx supabase gen types typescript --project-id <project-ref> > src/types/database.ts
 *
 * Money columns (*_paise) are integer paise: ₹1 = 100 paise.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type TripRole = 'admin' | 'member'
export type TripStatus = 'planning' | 'active' | 'completed' | 'archived'
export type TransportMode = 'flight' | 'train' | 'bus' | 'car' | 'motorbike' | 'ferry' | 'walk' | 'other'
export type ExpenseCategory = 'accommodation' | 'food' | 'transport' | 'activities' | 'shopping' | 'fees' | 'other'
export type SplitMethod = 'equal' | 'exact' | 'shares'

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          display_name?: string
          avatar_url?: string | null
        }
        Relationships: []
      }
      trips: {
        Row: {
          id: string
          name: string
          description: string | null
          destination: string | null
          start_date: string | null
          end_date: string | null
          status: TripStatus
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          destination?: string | null
          start_date?: string | null
          end_date?: string | null
          status?: TripStatus
        }
        Update: {
          name?: string
          description?: string | null
          destination?: string | null
          start_date?: string | null
          end_date?: string | null
          status?: TripStatus
        }
        Relationships: []
      }
      trip_members: {
        Row: {
          id: string
          trip_id: string
          user_id: string
          role: TripRole
          invited_by: string | null
          joined_at: string
          left_at: string | null
          created_at: string
        }
        Insert: {
          trip_id: string
          user_id: string
          role?: TripRole
        }
        Update: {
          role?: TripRole
          left_at?: string | null
        }
        Relationships: []
      }
      trip_stops: {
        Row: {
          id: string
          trip_id: string
          name: string
          sort_order: number
          latitude: number | null
          longitude: number | null
          arrival_date: string | null
          departure_date: string | null
          notes: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          trip_id: string
          name: string
          sort_order: number
          latitude?: number | null
          longitude?: number | null
          arrival_date?: string | null
          departure_date?: string | null
          notes?: string | null
        }
        Update: {
          name?: string
          sort_order?: number
          latitude?: number | null
          longitude?: number | null
          arrival_date?: string | null
          departure_date?: string | null
          notes?: string | null
        }
        Relationships: []
      }
      route_legs: {
        Row: {
          id: string
          trip_id: string
          from_stop_id: string
          to_stop_id: string
          transport_mode: TransportMode
          departure_at: string | null
          arrival_at: string | null
          distance_km: number | null
          notes: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          trip_id: string
          from_stop_id: string
          to_stop_id: string
          transport_mode?: TransportMode
          departure_at?: string | null
          arrival_at?: string | null
          distance_km?: number | null
          notes?: string | null
        }
        Update: {
          from_stop_id?: string
          to_stop_id?: string
          transport_mode?: TransportMode
          departure_at?: string | null
          arrival_at?: string | null
          distance_km?: number | null
          notes?: string | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          id: string
          trip_id: string
          paid_by: string
          title: string
          notes: string | null
          category: ExpenseCategory
          amount_paise: number
          split_method: SplitMethod
          spent_on: string
          stop_id: string | null
          location_name: string | null
          latitude: number | null
          longitude: number | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          trip_id: string
          paid_by: string
          title: string
          notes?: string | null
          category?: ExpenseCategory
          amount_paise: number
          split_method?: SplitMethod
          spent_on?: string
          stop_id?: string | null
          location_name?: string | null
          latitude?: number | null
          longitude?: number | null
        }
        Update: {
          paid_by?: string
          title?: string
          notes?: string | null
          category?: ExpenseCategory
          amount_paise?: number
          split_method?: SplitMethod
          spent_on?: string
          stop_id?: string | null
          location_name?: string | null
          latitude?: number | null
          longitude?: number | null
        }
        Relationships: []
      }
      expense_shares: {
        Row: {
          id: string
          expense_id: string
          trip_id: string
          user_id: string
          share_paise: number
          share_units: number | null
          created_at: string
        }
        Insert: {
          expense_id: string
          trip_id: string
          user_id: string
          share_paise: number
          share_units?: number | null
        }
        Update: {
          share_paise?: number
          share_units?: number | null
        }
        Relationships: []
      }
      settlements: {
        Row: {
          id: string
          trip_id: string
          from_user_id: string
          to_user_id: string
          amount_paise: number
          settled_on: string
          note: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          trip_id: string
          from_user_id: string
          to_user_id: string
          amount_paise: number
          settled_on?: string
          note?: string | null
        }
        Update: Record<string, never>
        Relationships: []
      }
      activity_logs: {
        Row: {
          id: number
          trip_id: string
          actor_id: string | null
          action: string
          entity_type: 'trip' | 'trip_member' | 'expense' | 'settlement'
          entity_id: string | null
          metadata: Json
          created_at: string
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: {
      trip_role: TripRole
      trip_status: TripStatus
      transport_mode: TransportMode
      expense_category: ExpenseCategory
      split_method: SplitMethod
    }
    CompositeTypes: { [_ in never]: never }
  }
}

type PublicTables = Database['public']['Tables']

/** Row type of a table, e.g. TableRow<'trips'>. */
export type TableRow<T extends keyof PublicTables> = PublicTables[T]['Row']

export type Profile = TableRow<'profiles'>
