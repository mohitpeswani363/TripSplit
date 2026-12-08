/**
 * TypeScript description of the TripSplit database.
 * Mirrors supabase/migrations/20261207000000_initial_schema.sql and
 * 20261208000000_trip_origin_and_currency.sql, 20261209000000_trip_invitations.sql and
 * 20261210000000_route_planner.sql.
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
/** 'cab' was added in migration 004. */
export type TransportMode = 'flight' | 'train' | 'bus' | 'car' | 'cab' | 'motorbike' | 'ferry' | 'walk' | 'other'
export type ExpenseCategory = 'accommodation' | 'food' | 'transport' | 'activities' | 'shopping' | 'fees' | 'other'
export type SplitMethod = 'equal' | 'exact' | 'shares'
/** Supported trip currencies. Money columns are integer paise, so only INR for now. */
export type CurrencyCode = 'INR'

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
          origin: string | null
          destination: string | null
          start_date: string | null
          end_date: string | null
          status: TripStatus
          /** Always 'INR' for now (money is stored in paise). Added in migration 002. */
          base_currency: CurrencyCode
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          origin?: string | null
          destination?: string | null
          start_date?: string | null
          end_date?: string | null
          status?: TripStatus
          base_currency?: CurrencyCode
        }
        Update: {
          name?: string
          description?: string | null
          origin?: string | null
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
      trip_invites: {
        Row: {
          trip_id: string
          code: string
          created_by: string | null
          created_at: string
        }
        /** Written only through the create_trip_invite() function. */
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      trip_routes: {
        Row: {
          trip_id: string
          revision: number
          updated_by: string | null
          updated_at: string
        }
        /** Written only through the save_trip_route() function. */
        Insert: Record<string, never>
        Update: Record<string, never>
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
          /** Migration 004. Local wall-clock time "HH:MM:SS"; needs arrival_date. */
          arrival_time: string | null
          departure_time: string | null
          /** Migration 004. Full address or city line. */
          address: string | null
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
          arrival_time?: string | null
          departure_time?: string | null
          address?: string | null
          notes?: string | null
        }
        Update: {
          name?: string
          sort_order?: number
          latitude?: number | null
          longitude?: number | null
          arrival_date?: string | null
          departure_date?: string | null
          arrival_time?: string | null
          departure_time?: string | null
          address?: string | null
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
    Functions: {
      get_trip_ledger: { Args: { p_trip_id: string }; Returns: Json }
      record_trip_expense: {
        Args: {
          p_id: string
          p_trip_id: string
          p_paid_by: string
          p_title: string
          p_amount_paise: number
          p_category: ExpenseCategory
          p_spent_on: string
          p_split_method: SplitMethod
          p_participants: Json
          p_location_name?: string
          p_notes?: string
          p_stop_id?: string
        }
        Returns: string
      }
      /** Admins only. Returns the trip's invitation code, creating it (or replacing it when p_reset). */
      create_trip_invite: {
        Args: { p_trip_id: string; p_reset?: boolean }
        Returns: string
      }
      /** Limited preview of the trip behind a valid code; no rows for an invalid code. */
      get_trip_invite: {
        Args: { p_code: string }
        Returns: {
          trip_id: string
          name: string
          origin: string | null
          destination: string | null
          start_date: string | null
          end_date: string | null
          member_count: number
          is_member: boolean
        }[]
      }
      /** Joins the signed-in user (auth.uid()) as a member. Returns the trip id. */
      join_trip_with_code: {
        Args: { p_code: string }
        Returns: string
      }
      /** Saves the whole route (ordered stops + leg modes) in one transaction. Returns the new revision. */
      save_trip_route: {
        Args: { p_trip_id: string; p_expected_revision: number; p_stops: Json }
        Returns: number
      }
    }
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
export type Trip = TableRow<'trips'>
export type TripMember = TableRow<'trip_members'>
export type TripStop = TableRow<'trip_stops'>
export type RouteLeg = TableRow<'route_legs'>
