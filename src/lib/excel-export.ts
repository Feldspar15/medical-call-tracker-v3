import * as XLSX from 'xlsx'
import { format } from 'date-fns'
import { Call, Shift } from './supabase'

export interface ExportCall extends Call {
  shifts: Pick<Shift, 'shift_date' | 'start_time' | 'end_time'>
}

export interface ExportOptions {
  dateRange: 'current' | 'week' | 'month' | 'all' | 'custom'
  startDate?: Date
  endDate?: Date
  includeNotes?: boolean
  includeMRN?: boolean
}

export function formatCallsForExport(calls: ExportCall[], options: ExportOptions) {
  return calls.map(call => {
    const row: any = {
      'Date': format(new Date(call.shifts.shift_date), 'MM/dd/yyyy'),
      'Start Time': format(new Date(call.start_time), 'h:mm a'),
      'End Time': call.end_time ? format(new Date(call.end_time), 'h:mm a') : 'Ongoing',
      'Duration (min)': call.duration_seconds 
        ? Math.round(call.duration_seconds / 60) 
        : 'N/A',
      'Call Type': call.call_type === 'incoming' ? 'Incoming' : 'Callback',
      'Priority': call.priority.charAt(0).toUpperCase() + call.priority.slice(1),
      'Caller/Called': call.caller_info || 'N/A'
    }

    if (options.includeMRN) {
      row['MRN'] = call.mrn || 'N/A'
    }

    if (options.includeNotes) {
      row['Notes'] = call.notes || 'N/A'
    }

    return row
  })
}

export function generateExcelFile(
  calls: ExportCall[], 
  options: ExportOptions,
  userName: string
): ArrayBuffer {
  // Format the data
  const formattedData = formatCallsForExport(calls, options)

  // Create workbook
  const workbook = XLSX.utils.book_new()

  // Add summary sheet
  const summaryData = generateSummaryData(calls, userName)
  const summaryWorksheet = XLSX.utils.json_to_sheet(summaryData)
  XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Summary')

  // Add call data sheet
  if (formattedData.length > 0) {
    const dataWorksheet = XLSX.utils.json_to_sheet(formattedData)
    
    // Auto-size columns
    const columnWidths = Object.keys(formattedData[0]).map(key => ({
      wch: Math.max(
        key.length,
        ...formattedData.map(row => String(row[key] || '').length)
      ) + 2
    }))
    dataWorksheet['!cols'] = columnWidths

    XLSX.utils.book_append_sheet(workbook, dataWorksheet, 'Call Data')
  }

  // Convert to array buffer
  return XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
}

function generateSummaryData(calls: ExportCall[], userName: string) {
  const totalCalls = calls.length
  const incomingCalls = calls.filter(c => c.call_type === 'incoming').length
  const callbacks = calls.filter(c => c.call_type === 'callback').length
  const completedCalls = calls.filter(c => c.end_time).length
  
  const totalDuration = calls
    .filter(c => c.duration_seconds)
    .reduce((sum, c) => sum + (c.duration_seconds || 0), 0)
    
  const avgDuration = completedCalls > 0 ? totalDuration / completedCalls : 0

  const priorityCounts = calls.reduce((acc, call) => {
    acc[call.priority] = (acc[call.priority] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const uniqueDates = new Set(calls.map(c => c.shifts.shift_date))
  const shiftsWorked = uniqueDates.size

  return [
    { 'Metric': 'Doctor Name', 'Value': userName },
    { 'Metric': 'Export Date', 'Value': format(new Date(), 'MM/dd/yyyy h:mm a') },
    { 'Metric': '', 'Value': '' },
    { 'Metric': 'Total Calls', 'Value': totalCalls },
    { 'Metric': 'Incoming Calls', 'Value': incomingCalls },
    { 'Metric': 'Callbacks Made', 'Value': callbacks },
    { 'Metric': 'Completed Calls', 'Value': completedCalls },
    { 'Metric': '', 'Value': '' },
    { 'Metric': 'Total Duration (hours)', 'Value': Math.round(totalDuration / 3600 * 100) / 100 },
    { 'Metric': 'Average Duration (minutes)', 'Value': Math.round(avgDuration / 60) },
    { 'Metric': '', 'Value': '' },
    { 'Metric': 'Urgent Calls', 'Value': priorityCounts.urgent || 0 },
    { 'Metric': 'High Priority', 'Value': priorityCounts.high || 0 },
    { 'Metric': 'Medium Priority', 'Value': priorityCounts.medium || 0 },
    { 'Metric': 'Low Priority', 'Value': priorityCounts.low || 0 },
    { 'Metric': '', 'Value': '' },
    { 'Metric': 'Shifts Worked', 'Value': shiftsWorked },
    {
      'Metric': 'Date Range',
      'Value': calls.length > 0
        ? `${format(new Date(Math.min(...calls.map(c => new Date(c.shifts.shift_date).getTime()))), 'MM/dd/yyyy')} - ${format(new Date(Math.max(...calls.map(c => new Date(c.shifts.shift_date).getTime()))), 'MM/dd/yyyy')}`
        : 'No data'
    }
  ]
}

export function downloadExcelFile(arrayBuffer: ArrayBuffer, filename: string) {
  const blob = new Blob([arrayBuffer], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  })
  
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

export function generateFilename(userName: string, options: ExportOptions): string {
  const date = format(new Date(), 'yyyy-MM-dd')
  const userPart = userName.replace(/[^a-zA-Z0-9]/g, '_')
  
  let rangePart = ''
  switch (options.dateRange) {
    case 'current':
      rangePart = '_current_shift'
      break
    case 'week':
      rangePart = '_this_week'
      break
    case 'month':
      rangePart = '_this_month'
      break
    case 'custom':
      if (options.startDate && options.endDate) {
        rangePart = `_${format(options.startDate, 'yyyy-MM-dd')}_to_${format(options.endDate, 'yyyy-MM-dd')}`
      }
      break
    case 'all':
      rangePart = '_all_data'
      break
  }
  
  return `MedCall_${userPart}${rangePart}_${date}.xlsx`
}