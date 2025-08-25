import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Types for our database
export interface User {
  id: string
  email: string
  name: string
  hospital?: string
  specialty?: string
  created_at: string
  updated_at: string
}

export interface Shift {
  id: string
  user_id: string
  start_time: string
  end_time?: string
  shift_date: string
  status: 'active' | 'completed'
  created_at: string
}

export interface Call {
  id: string
  shift_id: string
  call_type: 'incoming' | 'callback'
  start_time: string
  end_time?: string
  duration_seconds?: number
  caller_info?: string
  mrn?: string
  notes?: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  created_at: string
}