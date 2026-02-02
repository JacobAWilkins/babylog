/**
 * Report Generation Utilities
 * 
 * Handles PDF report generation with activity summaries,
 * date range filtering, and data visualization
 */

import jsPDF from 'jspdf'
import { mlToOz, lbsToKg } from './analytics'
import { formatDate } from './dateTime'

/**
 * Date range presets for report generation
 */
export const DATE_RANGE_PRESETS = {
  last7days: {
    label: 'Last 7 Days',
    getValue: () => {
      const end = new Date()
      const start = new Date(end)
      start.setDate(start.getDate() - 6)
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      }
    }
  },
  last30days: {
    label: 'Last 30 Days',
    getValue: () => {
      const end = new Date()
      const start = new Date(end)
      start.setDate(start.getDate() - 29)
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      }
    }
  },
  last3months: {
    label: 'Last 3 Months',
    getValue: () => {
      const end = new Date()
      const start = new Date(end)
      start.setMonth(start.getMonth() - 3)
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      }
    }
  },
  last6months: {
    label: 'Last 6 Months',
    getValue: () => {
      const end = new Date()
      const start = new Date(end)
      start.setMonth(start.getMonth() - 6)
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      }
    }
  },
  allTime: {
    label: 'All Time',
    getValue: (activities) => {
      if (activities.length === 0) {
        const today = new Date().toISOString().split('T')[0]
        return { startDate: today, endDate: today }
      }
      const startDate = activities.reduce((earliest, activity) => {
        return activity.date < earliest ? activity.date : earliest
      }, activities[0].date)
      const endDate = new Date().toISOString().split('T')[0]
      return { startDate, endDate }
    }
  }
}

/**
 * Get activities within a date range
 */
export const getActivitiesByDateRange = (activities, startDate, endDate) => {
  return activities.filter(a =>
    a.date >= startDate && a.date <= endDate
  )
}

/**
 * Calculate summary statistics for activities in a date range
 */
export const calculateReportStats = (activities, volumeUnit = 'oz', weightUnit = 'lbs') => {
  const stats = {
    totalActivities: activities.length,
    feeding: {
      count: 0,
      totalAmount: 0,
      averageAmount: 0
    },
    breastfeeding: {
      count: 0,
      totalDuration: 0,
      averageDuration: 0
    },
    pumping: {
      count: 0,
      totalAmount: 0,
      averageAmount: 0
    },
    diaper: {
      count: 0,
      types: { wet: 0, dirty: 0, mixed: 0, dry: 0 }
    },
    sleep: {
      count: 0,
      totalDuration: 0,
      averageDuration: 0
    },
    temperature: {
      count: 0,
      readings: []
    },
    growth: {
      count: 0,
      entries: []
    },
    mood: {
      count: 0,
      entries: []
    }
  }

  activities.forEach(activity => {
    switch (activity.type) {
      case 'feeding':
        stats.feeding.count++
        if (activity.amount) {
          stats.feeding.totalAmount += parseFloat(activity.amount)
        }
        break
      case 'breastfeeding':
        stats.breastfeeding.count++
        const leftDur = parseFloat(activity.leftDuration || 0)
        const rightDur = parseFloat(activity.rightDuration || 0)
        stats.breastfeeding.totalDuration += leftDur + rightDur
        break
      case 'pumping':
        stats.pumping.count++
        if (activity.amount) {
          stats.pumping.totalAmount += parseFloat(activity.amount)
        }
        break
      case 'diaper':
        stats.diaper.count++
        if (activity.diaperType) {
          stats.diaper.types[activity.diaperType]++
        }
        break
      case 'sleep':
        stats.sleep.count++
        if (activity.duration) {
          stats.sleep.totalDuration += parseFloat(activity.duration)
        }
        break
      case 'temperature':
        stats.temperature.count++
        stats.temperature.readings.push(activity.temperature)
        break
      case 'growth':
        stats.growth.count++
        stats.growth.entries.push(activity)
        break
      case 'mood':
        stats.mood.count++
        stats.mood.entries.push(activity)
        break
      default:
        break
    }
  })

  // Calculate averages
  if (stats.feeding.count > 0) {
    stats.feeding.averageAmount = stats.feeding.totalAmount / stats.feeding.count
  }
  if (stats.breastfeeding.count > 0) {
    stats.breastfeeding.averageDuration = stats.breastfeeding.totalDuration / stats.breastfeeding.count
  }
  if (stats.pumping.count > 0) {
    stats.pumping.averageAmount = stats.pumping.totalAmount / stats.pumping.count
  }
  if (stats.sleep.count > 0) {
    stats.sleep.averageDuration = stats.sleep.totalDuration / stats.sleep.count
  }

  return stats
}

/**
 * Format amount for display with proper unit conversion
 */
const formatAmount = (ml, volumeUnit) => {
  if (!ml) return '—'
  const value = volumeUnit === 'oz' ? mlToOz(ml) : ml
  return `${value}${volumeUnit}`
}

/**
 * Format weight for display with proper unit conversion
 */
const formatWeight = (lbs, weightUnit) => {
  if (!lbs) return '—'
  const value = weightUnit === 'kg' ? lbsToKg(lbs) : lbs
  return `${value}${weightUnit}`
}

/**
 * Generate PDF report from activities
 */
export const generatePDFReport = (activities, babyName, dateRange, volumeUnit = 'oz', weightUnit = 'lbs') => {
  const pdf = new jsPDF()
  let yPosition = 20

  // Set up fonts
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(18)
  pdf.text(`${babyName}'s Activity Report`, 20, yPosition)

  yPosition += 12
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(11)
  pdf.text(
    `${formatDate(dateRange.startDate)} to ${formatDate(dateRange.endDate)}`,
    20,
    yPosition
  )

  yPosition += 15

  // Get activities in range
  const rangeActivities = getActivitiesByDateRange(
    activities,
    dateRange.startDate,
    dateRange.endDate
  )

  // Calculate stats
  const stats = calculateReportStats(rangeActivities, volumeUnit, weightUnit)

  // Title for summary
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(13)
  pdf.text('Summary', 20, yPosition)
  yPosition += 8

  // Summary section
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(10)
  pdf.text(`Total Activities: ${stats.totalActivities}`, 20, yPosition)
  yPosition += 6
  pdf.text(`Date Range: ${Math.ceil((new Date(dateRange.endDate) - new Date(dateRange.startDate)) / (1000 * 60 * 60 * 24)) + 1} days`, 20, yPosition)
  yPosition += 12

  // Activity details
  const addActivitySection = (title, data) => {
    if (data.count === 0) return

    if (yPosition > 250) {
      pdf.addPage()
      yPosition = 20
    }

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text(`${title}`, 20, yPosition)
    yPosition += 6

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)

    Object.entries(data).forEach(([key, value]) => {
      if (key !== 'count' && key !== 'entries' && key !== 'readings' && key !== 'types') {
        let displayValue = value
        if (typeof value === 'number') {
          displayValue = value.toFixed(1)
        }
        const label = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, str => str.toUpperCase())
        pdf.text(`${label}: ${displayValue}`, 25, yPosition)
        yPosition += 5
      }
    })

    // Handle types for diaper
    if (data.types) {
      pdf.text(`Wet: ${data.types.wet} | Dirty: ${data.types.dirty} | Mixed: ${data.types.mixed} | Dry: ${data.types.dry}`, 25, yPosition)
      yPosition += 5
    }

    yPosition += 5
  }

  // Add sections for each activity type
  addActivitySection('🍼 Bottle Feeding', stats.feeding)
  addActivitySection('🤱 Breastfeeding', stats.breastfeeding)
  addActivitySection('💪 Pumping', stats.pumping)
  addActivitySection('💩 Diaper Changes', stats.diaper)
  addActivitySection('😴 Sleep', stats.sleep)

  if (stats.temperature.count > 0) {
    if (yPosition > 250) {
      pdf.addPage()
      yPosition = 20
    }
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text('🌡️ Temperature', 20, yPosition)
    yPosition += 6
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    const avgTemp = (stats.temperature.readings.reduce((a, b) => a + parseFloat(b), 0) / stats.temperature.count).toFixed(1)
    pdf.text(`Readings: ${stats.temperature.count} | Average: ${avgTemp}°F`, 25, yPosition)
    yPosition += 10
  }

  if (stats.growth.count > 0) {
    if (yPosition > 250) {
      pdf.addPage()
      yPosition = 20
    }
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text('📏 Growth', 20, yPosition)
    yPosition += 6
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    const latestGrowth = stats.growth.entries[stats.growth.entries.length - 1]
    if (latestGrowth) {
      if (latestGrowth.weight) {
        pdf.text(`Weight: ${formatWeight(latestGrowth.weight, weightUnit)}`, 25, yPosition)
        yPosition += 4
      }
      if (latestGrowth.length) {
        pdf.text(`Length: ${latestGrowth.length}"`, 25, yPosition)
        yPosition += 4
      }
      if (latestGrowth.headCircumference) {
        pdf.text(`Head Circumference: ${latestGrowth.headCircumference}"`, 25, yPosition)
        yPosition += 4
      }
      if (latestGrowth.bmi) {
        pdf.text(`BMI: ${latestGrowth.bmi}`, 25, yPosition)
        yPosition += 4
      }
    }
    yPosition += 5
  }

  if (stats.mood.count > 0) {
    if (yPosition > 250) {
      pdf.addPage()
      yPosition = 20
    }
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text('😊 Mood', 20, yPosition)
    yPosition += 6
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    const latestMood = stats.mood.entries[stats.mood.entries.length - 1]
    if (latestMood) {
      pdf.text(`Latest: ${latestMood.mood.charAt(0).toUpperCase() + latestMood.mood.slice(1)}`, 25, yPosition)
    }
  }

  return pdf
}

/**
 * Share PDF report using Web Share API
 */
export const sharePDFReport = async (pdf, babyName, dateRange) => {
  try {
    const pdfBlob = pdf.output('blob')
    const fileName = `${babyName}-report-${dateRange.startDate}-to-${dateRange.endDate}.pdf`

    // Check if Web Share API is available
    if (navigator.share) {
      await navigator.share({
        title: `${babyName}'s Activity Report`,
        text: `Activity report from ${formatDate(dateRange.startDate)} to ${formatDate(dateRange.endDate)}`,
        files: [new File([pdfBlob], fileName, { type: 'application/pdf' })]
      })
      return { success: true, message: 'Report shared successfully' }
    } else {
      // Fallback: download the file
      downloadPDFReport(pdf, babyName, dateRange)
      return { success: true, message: 'Report downloaded (Web Share not supported)' }
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      return { success: false, message: 'Share cancelled' }
    }
    return { success: false, message: `Error sharing report: ${error.message}` }
  }
}

/**
 * Download PDF report directly
 */
export const downloadPDFReport = (pdf, babyName, dateRange) => {
  const fileName = `${babyName}-report-${dateRange.startDate}-to-${dateRange.endDate}.pdf`
  pdf.save(fileName)
}
