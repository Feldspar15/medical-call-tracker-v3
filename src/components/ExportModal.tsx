'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { X, FileDown, Calendar } from 'lucide-react'
import { format, subDays, startOfWeek, startOfMonth } from 'date-fns'
import { getCallsInDateRange, getActiveShift } from '@/lib/database'
import { 
  generateExcelFile, 
  downloadExcelFile, 
  generateFilename,
  ExportOptions,
  ExportCall
} from '@/lib/excel-export'

interface ExportModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function ExportModal({ isOpen, onClose }: ExportModalProps) {
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [options, setOptions] = useState<ExportOptions>({
    dateRange: 'month',
    includeNotes: true,
    includeMRN: true
  })

  if (!isOpen) return null

  const handleExport = async () => {
    if (!session?.user?.id) return

    setLoading(true)
    try {
      let startDate: Date
      let endDate: Date = new Date()

      // Calculate date range
      switch (options.dateRange) {
        case 'current':
          const activeShift = await getActiveShift(session.user.id)
          if (!activeShift) {
            alert('No active shift found')
            return
          }
          startDate = new Date(activeShift.shift_date)
          endDate = new Date(activeShift.shift_date)
          endDate.setHours(23, 59, 59, 999)
          break
        case 'week':
          startDate = startOfWeek(new Date())
          break
        case 'month':
          startDate = startOfMonth(new Date())
          break
        case 'all':
          startDate = new Date('2020-01-01') // Far back date
          break
        case 'custom':
          if (!options.startDate || !options.endDate) {
            alert('Please select start and end dates')
            return
          }
          startDate = options.startDate
          endDate = options.endDate
          break
        default:
          startDate = startOfMonth(new Date())
      }

      // Fetch data
      const calls = await getCallsInDateRange(session.user.id, startDate, endDate) as ExportCall[]

      if (calls.length === 0) {
        alert('No calls found for the selected date range')
        return
      }

      // Generate Excel file
      const arrayBuffer = generateExcelFile(calls, options, session.user.name || 'Doctor')
      const filename = generateFilename(session.user.name || 'Doctor', options)

      // Download file
      downloadExcelFile(arrayBuffer, filename)

      onClose()
    } catch (error) {
      console.error('Export error:', error)
      alert('Failed to export data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleDateRangeChange = (range: ExportOptions['dateRange']) => {
    setOptions(prev => ({ ...prev, dateRange: range }))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Export Call Data</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Date Range Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Date Range
            </label>
            <div className="space-y-2">
              {[
                { value: 'current', label: 'Current Shift Only' },
                { value: 'week', label: 'This Week' },
                { value: 'month', label: 'This Month' },
                { value: 'all', label: 'All Data' },
                { value: 'custom', label: 'Custom Range' }
              ].map((option) => (
                <label key={option.value} className="flex items-center">
                  <input
                    type="radio"
                    name="dateRange"
                    value={option.value}
                    checked={options.dateRange === option.value}
                    onChange={(e) => handleDateRangeChange(e.target.value as any)}
                    className="mr-2 text-medical-blue focus:ring-medical-blue"
                  />
                  <span className="text-sm text-gray-700">{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Custom Date Range Inputs */}
          {options.dateRange === 'custom' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  className="input-field"
                  value={options.startDate ? format(options.startDate, 'yyyy-MM-dd') : ''}
                  onChange={(e) => setOptions(prev => ({ 
                    ...prev, 
                    startDate: e.target.value ? new Date(e.target.value) : undefined 
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  className="input-field"
                  value={options.endDate ? format(options.endDate, 'yyyy-MM-dd') : ''}
                  onChange={(e) => setOptions(prev => ({ 
                    ...prev, 
                    endDate: e.target.value ? new Date(e.target.value) : undefined 
                  }))}
                />
              </div>
            </div>
          )}

          {/* Export Options */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Include in Export
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={options.includeMRN}
                  onChange={(e) => setOptions(prev => ({ ...prev, includeMRN: e.target.checked }))}
                  className="mr-2 text-medical-blue focus:ring-medical-blue"
                />
                <span className="text-sm text-gray-700">Medical Record Numbers (MRN)</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={options.includeNotes}
                  onChange={(e) => setOptions(prev => ({ ...prev, includeNotes: e.target.checked }))}
                  className="mr-2 text-medical-blue focus:ring-medical-blue"
                />
                <span className="text-sm text-gray-700">Call Notes</span>
              </label>
            </div>
          </div>

          {/* Export Format Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <FileDown className="w-5 h-5 text-blue-600 mt-0.5 mr-2" />
              <div>
                <h4 className="text-sm font-medium text-blue-900 mb-1">
                  Excel Export Format
                </h4>
                <p className="text-xs text-blue-700">
                  The export will include a summary sheet with statistics and a detailed call log sheet. 
                  All data is formatted for easy analysis and reporting.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-8">
          <button
            onClick={onClose}
            className="btn-secondary flex-1"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={loading}
            className="btn-success flex-1 flex items-center justify-center"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            ) : (
              <FileDown className="w-4 h-4 mr-2" />
            )}
            {loading ? 'Exporting...' : 'Export Excel'}
          </button>
        </div>
      </div>
    </div>
  )
}