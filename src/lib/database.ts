import { supabase, User, Shift, Call } from './supabase'

// User Management
export async function createUser(userData: {
  email: string
  name: string
  hospital?: string
  specialty?: string
}) {
  const { data, error } = await supabase
    .from('users')
    .insert([userData])
    .select()
    .single()

  if (error) throw error
  return data as User
}

export async function getUserByEmail(email: string) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single()

  if (error && error.code !== 'PGRST116') throw error
  return data as User | null
}

// Shift Management
export async function createShift(userId: string, startTime: Date) {
  const shiftDate = startTime.toISOString().split('T')[0]
  
  const { data, error } = await supabase
    .from('shifts')
    .insert([{
      user_id: userId,
      start_time: startTime.toISOString(),
      shift_date: shiftDate,
      status: 'active'
    }])
    .select()
    .single()

  if (error) throw error
  return data as Shift
}

export async function endShift(shiftId: string, endTime?: Date) {
  const { data, error } = await supabase
    .from('shifts')
    .update({
      end_time: (endTime || new Date()).toISOString(),
      status: 'completed'
    })
    .eq('id', shiftId)
    .select()
    .single()

  if (error) throw error
  return data as Shift
}

export async function getActiveShift(userId: string) {
  const { data, error } = await supabase
    .from('shifts')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('start_time', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') throw error
  return data as Shift | null
}

export async function getUserShifts(userId: string, limit = 10) {
  const { data, error } = await supabase
    .from('shifts')
    .select('*')
    .eq('user_id', userId)
    .order('shift_date', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data as Shift[]
}

// Call Management
export async function createCall(callData: {
  shift_id: string
  call_type: 'incoming' | 'callback'
  start_time: Date
  caller_info?: string
  mrn?: string
  notes?: string
  priority?: 'low' | 'medium' | 'high' | 'urgent'
}) {
  const { data, error } = await supabase
    .from('calls')
    .insert([{
      ...callData,
      start_time: callData.start_time.toISOString()
    }])
    .select()
    .single()

  if (error) throw error
  return data as Call
}

export async function endCall(callId: string, endTime?: Date) {
  const call = await getCall(callId)
  if (!call) throw new Error('Call not found')

  const endDateTime = endTime || new Date()
  const startTime = new Date(call.start_time)
  const durationSeconds = Math.floor((endDateTime.getTime() - startTime.getTime()) / 1000)

  const { data, error } = await supabase
    .from('calls')
    .update({
      end_time: endDateTime.toISOString(),
      duration_seconds: durationSeconds
    })
    .eq('id', callId)
    .select()
    .single()

  if (error) throw error
  return data as Call
}

export async function getCall(callId: string) {
  const { data, error } = await supabase
    .from('calls')
    .select('*')
    .eq('id', callId)
    .single()

  if (error && error.code !== 'PGRST116') throw error
  return data as Call | null
}

export async function getShiftCalls(shiftId: string) {
  const { data, error } = await supabase
    .from('calls')
    .select('*')
    .eq('shift_id', shiftId)
    .order('start_time', { ascending: false })

  if (error) throw error
  return data as Call[]
}

export async function getCallsInDateRange(
  userId: string, 
  startDate: Date, 
  endDate: Date
) {
  const { data, error } = await supabase
    .from('calls')
    .select(`
      *,
      shifts!inner (
        user_id,
        shift_date
      )
    `)
    .eq('shifts.user_id', userId)
    .gte('shifts.shift_date', startDate.toISOString().split('T')[0])
    .lte('shifts.shift_date', endDate.toISOString().split('T')[0])
    .order('start_time', { ascending: false })

  if (error) throw error
  return data as (Call & { shifts: Pick<Shift, 'user_id' | 'shift_date'> })[]
}

// Auto-end shifts function (to be called via cron or manually)
export async function autoEndShifts() {
  const now = new Date()
  const currentDate = now.toISOString().split('T')[0]
  
  // Get all active shifts from previous days
  const { data: activeShifts, error } = await supabase
    .from('shifts')
    .select('*')
    .eq('status', 'active')
    .lt('shift_date', currentDate)

  if (error) throw error

  // End each shift at 8 AM of the next day
  for (const shift of activeShifts) {
    const shiftDate = new Date(shift.shift_date)
    const endTime = new Date(shiftDate)
    endTime.setDate(endTime.getDate() + 1)
    endTime.setHours(8, 0, 0, 0)

    await endShift(shift.id, endTime)
  }

  return activeShifts.length
}