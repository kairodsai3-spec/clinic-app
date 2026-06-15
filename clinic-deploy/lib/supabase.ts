import { createClient, SupabaseClient } from '@supabase/supabase-js'

let _client: SupabaseClient | null = null

function getClient() {
  if (!_client) {
    _client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  }
  return _client
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_t, prop) {
    return (getClient() as any)[prop]
  }
})

export type Customer = {
  id: string
  name: string
  last: string
  phone: string
  cardid: string
  courses: string[]
  total: number
  paid: number
  note: string
  appt: string
  lastvisit: string
  created_at?: string
}
