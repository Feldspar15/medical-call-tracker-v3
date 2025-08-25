'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import DashboardLayout from '@/components/DashboardLayout'
import { 
  getActiveShift, 
  getUserShifts, 
  getShiftCalls, 
  createShift, 
  endShift,
  createCall,
  endCall
} from '@/lib/database'
import { Shift, Call } from '@/lib/supabase'
import { 
  Play, 
  Square, 
  Phone, 
  PhoneCall, 
  FileDown, 
  Clock, 
  Calendar,
  ChevronDown,
  ChevronUp,
  Plus
} from 'lucide-react'
import { format } from 'date-fns'
import ExportModal from '@/components/ExportModal'

export default function Dashboard() {
  const { data: session } = useSession()
  const [activeShift, setActiveShift] = useState<Shift | null>(null)
  const [shifts, setShifts] = useState<Shift[]>([])
  const [shiftCalls, setShiftCalls] = useState<{ [key: string]: Call[] }>({})
  const [expandedShifts, setExpandedShifts] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [showCallModal, setShowCallModal] = useState(false)
  const [callModalType, setCallModalType] = useState<'incoming' | 'callback'>('incoming')
  const [activeCall, setActiveCall] = useState<Call | null>(null)
  const [showExportModal, setShowExportModal] = useState(false)

  // Call form state
  const [callForm, setCallForm] = useState({
    caller_info: '',
    mrn: '',
    notes: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent'
  })

  useEffect(() => {
    if (session?.user?.id) {
      loadDashboardData()
    }
  }, [session])

  const loadDashboardData = async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      
      // Load active shift
      const currentShift = await getActiveShift(session.user.id)
      setActiveShift(currentShift)

      // Load recent shifts
      const recentShifts = await getUserShifts(session.user.id, 10)
      setShifts(recentShifts)

      // Load calls for each shift
      const callsData: { [key: string]: Call[] } = {}
      for (const shift of recentShifts) {
        const calls = await getShiftCalls(shift.id)
        callsData[shift.id] = calls
      }
      setShiftCalls(callsData)
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStartShift = async () => {
    if (!session?.user?.id) return

    try {
      const newShift = await createShift(session.user.id, new Date())
      setActiveShift(newShift)
      await loadDashboardData()
    } catch (error) {
      console.error('Error starting shift:', error)
    }
  }

  const handleEndShift = async () => {
    if (!activeShift) return

    try {
      await endShift(activeShift.id)
      setActiveShift(null)
      await loadDashboardData()
    } catch (error) {
      console.error('Error ending shift:', error)
    }
  }

  const handleStartCall = (type: 'incoming' | 'callback') => {
    if (!activeShift) {
      alert('Please start a shift first')
      return
    }
    
    setCallModalType(type)
    setShowCallModal(true)
    setCallForm({
      caller_info: '',
      mrn: '',
      notes: '',
      priority: 'medium'
    })
  }

  const handleCreateCall = async () => {
    if (!activeShift) return

    try {
      const newCall = await createCall({
        shift_id: activeShift.id,
        call_type: callModalType,
        start_time: new Date(),
        ...callForm
      })
      
      setActiveCall(newCall)
      setShowCallModal(false)
      await loadDashboardData()
    } catch (error) {
      console.error('Error creating call:', error)
    }
  }

  const handleEndCall = async () => {
    if (!activeCall) return

    try {
      await endCall(activeCall.id)
      setActiveCall(null)
      await loadDashboardData()
    } catch (error) {
      console.error('Error ending call:', error)
    }
  }

  const toggleShiftExpansion = (shiftId: string) => {
    const newExpanded = new Set(expandedShifts)
    if (newExpanded.has(shiftId)) {
      newExpanded.delete(shiftId)
    } else {
      newExpanded.add(shiftId)
    }
    setExpandedShifts(newExpanded)
  }

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${minutes}m`
  }

  const getCallCount = (shiftId: string) => {
    return shiftCalls[shiftId]?.length || 0
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-medical-blue"></div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {session?.user?.name?.split(' ')[0]}!
          </h2>
          <p className="text-gray-600">
            Ready to track your calls efficiently and accurately.
          </p>
        </div>

        {/* Shift Status Card */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Current Shift Status</h3>
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${
              activeShift 
                ? 'bg-green-100 text-green-800' 
                : 'bg-gray-100 text-gray-800'
            }`}>
              {activeShift ? 'Active' : 'Inactive'}
            </div>
          </div>

          {activeShift ? (
            <div className="space-y-4">
              <div className="flex items-center text-sm text-gray-600">
                <Clock className="w-4 h-4 mr-2" />
                Started: {format(new Date(activeShift.start_time), 'MMM dd, yyyy - h:mm a')}
              </div>
              
              {activeCall && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-blue-900">Call in Progress</p>
                      <p className="text-sm text-blue-700">
                        {callModalType === 'incoming' ? 'Incoming Call' : 'Callback'} - 
                        Started {format(new Date(activeCall.start_time), 'h:mm a')}
                      </p>
                    </div>
                    <button
                      onClick={handleEndCall}
                      className="flex items-center px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      <Square className="w-4 h-4 mr-2" />
                      End Call
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleEndShift}
                  className="btn-secondary flex items-center"
                >
                  <Square className="w-4 h-4 mr-2" />
                  End Shift
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">No active shift. Start your shift to begin logging calls.</p>
              <button
                onClick={handleStartShift}
                className="btn-primary flex items-center mx-auto"
              >
                <Play className="w-4 h-4 mr-2" />
                Start Shift
              </button>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        {activeShift && !activeCall && (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => handleStartCall('incoming')}
                className="flex items-center justify-center p-4 bg-medical-blue text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Phone className="w-5 h-5 mr-2" />
                New Incoming Call
              </button>
              <button
                onClick={() => handleStartCall('callback')}
                className="flex items-center justify-center p-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <PhoneCall className="w-5 h-5 mr-2" />
                Make Callback
              </button>
            </div>
          </div>
        )}

        {/* Recent Shifts */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Recent Shifts</h3>
            <button 
              onClick={() => setShowExportModal(true)}
              className="btn-success flex items-center"
            >
              <FileDown className="w-4 h-4 mr-2" />
              Export Data
            </button>
          </div>

          {shifts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No shifts recorded yet. Start your first shift to begin tracking calls.
            </div>
          ) : (
            <div className="space-y-3">
              {shifts.map((shift) => (
                <div key={shift.id} className="border border-gray-200 rounded-lg">
                  <button
                    onClick={() => toggleShiftExpansion(shift.id)}
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className={`w-3 h-3 rounded-full ${
                        shift.status === 'active' ? 'bg-green-400' : 'bg-gray-400'
                      }`} />
                      <div className="text-left">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          <span className="font-medium">
                            {format(new Date(shift.shift_date), 'EEEE, MMM dd, yyyy')}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500">
                          {getCallCount(shift.id)} calls • 
                          {shift.status === 'completed' && shift.end_time
                            ? ` ${formatDuration(
                                (new Date(shift.end_time).getTime() - new Date(shift.start_time).getTime()) / 1000
                              )}`
                            : ' In progress'
                          }
                        </p>
                      </div>
                    </div>
                    {expandedShifts.has(shift.id) ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </button>

                  {expandedShifts.has(shift.id) && (
                    <div className="px-4 pb-4 border-t border-gray-100">
                      <div className="mt-3">
                        <h4 className="font-medium text-gray-900 mb-2">Call Log</h4>
                        {shiftCalls[shift.id]?.length === 0 ? (
                          <p className="text-sm text-gray-500">No calls recorded for this shift.</p>
                        ) : (
                          <div className="space-y-2">
                            {shiftCalls[shift.id]?.map((call) => (
                              <div key={call.id} className="bg-gray-50 rounded-lg p-3">
                                <div className="flex items-center justify-between mb-1">
                                  <div className="flex items-center space-x-2">
                                    <span className={`px-2 py-1 text-xs rounded-full ${
                                      call.call_type === 'incoming' 
                                        ? 'bg-blue-100 text-blue-800'
                                        : 'bg-purple-100 text-purple-800'
                                    }`}>
                                      {call.call_type === 'incoming' ? 'Incoming' : 'Callback'}
                                    </span>
                                    <span className={`px-2 py-1 text-xs rounded-full ${
                                      call.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                                      call.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                                      call.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                      'bg-gray-100 text-gray-800'
                                    }`}>
                                      {call.priority}
                                    </span>
                                  </div>
                                  <span className="text-sm text-gray-500">
                                    {format(new Date(call.start_time), 'h:mm a')}
                                    {call.duration_seconds && ` • ${formatDuration(call.duration_seconds)}`}
                                  </span>
                                </div>
                                {call.caller_info && (
                                  <p className="text-sm text-gray-700 mb-1">
                                    <strong>Caller:</strong> {call.caller_info}
                                  </p>
                                )}
                                {call.mrn && (
                                  <p className="text-sm text-gray-700 mb-1">
                                    <strong>MRN:</strong> {call.mrn}
                                  </p>
                                )}
                                {call.notes && (
                                  <p className="text-sm text-gray-700">
                                    <strong>Notes:</strong> {call.notes}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Export Modal */}
        <ExportModal 
          isOpen={showExportModal} 
          onClose={() => setShowExportModal(false)} 
        />

        {/* Call Modal */}
        {showCallModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {callModalType === 'incoming' ? 'New Incoming Call' : 'New Callback'}
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {callModalType === 'incoming' ? 'Caller Information' : 'Hospital/Department'}
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder={callModalType === 'incoming' ? 'ICU Nurse, Room 302' : 'Emergency Department'}
                    value={callForm.caller_info}
                    onChange={(e) => setCallForm(prev => ({ ...prev, caller_info: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    MRN (Optional)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Medical Record Number"
                    value={callForm.mrn}
                    onChange={(e) => setCallForm(prev => ({ ...prev, mrn: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    className="input-field"
                    value={callForm.priority}
                    onChange={(e) => setCallForm(prev => ({ ...prev, priority: e.target.value as any }))}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes
                  </label>
                  <textarea
                    className="input-field"
                    rows={3}
                    placeholder="Brief description of the call..."
                    value={callForm.notes}
                    onChange={(e) => setCallForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowCallModal(false)}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateCall}
                  className="btn-primary flex-1"
                >
                  Start Call
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}