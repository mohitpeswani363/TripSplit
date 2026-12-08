import { getSupabase } from '@/lib/supabase'
import type { Database } from '@/types/database'
import type { Ledger } from '../lib/ledger'

type Schema = Database['public']

export async function getLedger(tripId: string): Promise<Ledger | null> {
  const { data, error } = await getSupabase().rpc('get_trip_ledger', { p_trip_id: tripId })
  if (error) throw error
  return data as Ledger | null
}

export async function recordExpense(values: Schema['Functions']['record_trip_expense']['Args']) {
  const { error } = await getSupabase().rpc('record_trip_expense', values)
  if (error) throw error
}

export async function recordSettlement(values: Schema['Tables']['settlements']['Insert']) {
  const supabase = getSupabase()
  const { error } = await supabase.from('settlements').insert(values)
  if (!error) return
  if (error.code === '23505' && values.id) {
    const { data } = await supabase.from('settlements').select('id').eq('id', values.id)
      .eq('trip_id', values.trip_id).eq('from_user_id', values.from_user_id)
      .eq('to_user_id', values.to_user_id).eq('amount_paise', values.amount_paise).maybeSingle()
    if (data) return
  }
  throw error
}
