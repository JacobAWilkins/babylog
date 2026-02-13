import { useState, useEffect } from 'react'
import { generatePDFReport, sharePDFReport, downloadPDFReport, DATE_RANGE_PRESETS, getActivitiesByDateRange, calculateReportStats } from '../utils/reportGenerator'
import './ReportModal.css'

function ReportModal({ activities, babyName, onClose, volumeUnit = 'oz', weightUnit = 'lbs', isPremium = false, onUpgrade }) {
  const [selectedPreset, setSelectedPreset] = useState('last7days')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [useCustomRange, setUseCustomRange] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [previewStats, setPreviewStats] = useState(null)

  // Generate preview on mount with default preset
  useEffect(() => {
    const preset = DATE_RANGE_PRESETS['last7days']
    const dateRange = preset.getValue(activities)
    const rangeActivities = getActivitiesByDateRange(
      activities,
      dateRange.startDate,
      dateRange.endDate
    )
    const stats = calculateReportStats(rangeActivities, volumeUnit, weightUnit)
    setPreviewStats(stats)
  }, [])

  // Get date range based on selection
  const getDateRange = () => {
    if (useCustomRange) {
      if (!customStartDate || !customEndDate) {
        alert('Please select both start and end dates')
        return null
      }
      return {
        startDate: customStartDate,
        endDate: customEndDate
      }
    } else {
      const preset = DATE_RANGE_PRESETS[selectedPreset]
      return preset.getValue(activities)
    }
  }

  // Update preview when dates change
  const handleDateChange = () => {
    const dateRange = getDateRange()
    if (dateRange) {
      const rangeActivities = getActivitiesByDateRange(
        activities,
        dateRange.startDate,
        dateRange.endDate
      )
      const stats = calculateReportStats(rangeActivities, volumeUnit, weightUnit)
      setPreviewStats(stats)
    }
  }

  // Generate and preview
  const handleGeneratePreview = () => {
    const dateRange = getDateRange()
    if (dateRange) {
      handleDateChange()
    }
  }

  // Generate and share
  const handleShare = async () => {
    if (!isPremium) {
      if (onUpgrade) onUpgrade()
      return
    }

    const dateRange = getDateRange()
    if (!dateRange) return

    setIsGenerating(true)
    try {
      const pdf = generatePDFReport(activities, babyName, dateRange, volumeUnit, weightUnit)
      const result = await sharePDFReport(pdf, babyName, dateRange)

      if (result.success) {
        onClose()
      } else if (result.message !== 'Share cancelled') {
        alert(result.message)
      }
    } catch (error) {
      alert(`Error generating report: ${error.message}`)
    } finally {
      setIsGenerating(false)
    }
  }

  // Generate and download
  const handleDownload = () => {
    if (!isPremium) {
      if (onUpgrade) onUpgrade()
      return
    }

    const dateRange = getDateRange()
    if (!dateRange) return

    setIsGenerating(true)
    try {
      const pdf = generatePDFReport(activities, babyName, dateRange, volumeUnit, weightUnit)
      downloadPDFReport(pdf, babyName, dateRange)
      onClose()
    } catch (error) {
      alert(`Error generating report: ${error.message}`)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📤 Generate Report</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* Date Range Selection */}
          <div className="report-section">
            <h3>Select Date Range</h3>

            <div className="preset-buttons">
              {Object.entries(DATE_RANGE_PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  className={`preset-btn ${selectedPreset === key && !useCustomRange ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedPreset(key)
                    setUseCustomRange(false)
                    handleDateChange()
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="custom-range-toggle">
              <label>
                <input
                  type="checkbox"
                  checked={useCustomRange}
                  onChange={(e) => {
                    setUseCustomRange(e.target.checked)
                    if (e.target.checked) {
                      handleDateChange()
                    }
                  }}
                />
                Custom Date Range
              </label>
            </div>

            {useCustomRange && (
              <div className="custom-date-inputs">
                <div className="date-input-group">
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    onChangeCapture={handleDateChange}
                  />
                </div>
                <div className="date-input-group">
                  <label>End Date</label>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    onChangeCapture={handleDateChange}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Preview Stats */}
          {previewStats && (
            <div className="report-section preview-stats">
              <h3>📈 Report Preview</h3>
              <div className="stats-grid-compact">
                <div className="stat-item">
                  <span className="stat-label">Total Activities</span>
                  <span className="stat-value">{previewStats.totalActivities}</span>
                </div>
                {previewStats.feeding.count > 0 && (
                  <div className="stat-item">
                    <span className="stat-label">🍼 Feedings</span>
                    <span className="stat-value">{previewStats.feeding.count}</span>
                  </div>
                )}
                {previewStats.breastfeeding.count > 0 && (
                  <div className="stat-item">
                    <span className="stat-label">🤱 Breastfeeding</span>
                    <span className="stat-value">{previewStats.breastfeeding.count}</span>
                  </div>
                )}
                {previewStats.pumping.count > 0 && (
                  <div className="stat-item">
                    <span className="stat-label">💪 Pumping</span>
                    <span className="stat-value">{previewStats.pumping.count}</span>
                  </div>
                )}
                {previewStats.diaper.count > 0 && (
                  <div className="stat-item">
                    <span className="stat-label">💩 Diaper</span>
                    <span className="stat-value">{previewStats.diaper.count}</span>
                  </div>
                )}
                {previewStats.sleep.count > 0 && (
                  <div className="stat-item">
                    <span className="stat-label">😴 Sleep</span>
                    <span className="stat-value">{(previewStats.sleep.totalDuration / 60).toFixed(1)}h</span>
                  </div>
                )}
                {previewStats.temperature.count > 0 && (
                  <div className="stat-item">
                    <span className="stat-label">🌡️ Temps</span>
                    <span className="stat-value">{previewStats.temperature.count}</span>
                  </div>
                )}
                {previewStats.growth.count > 0 && (
                  <div className="stat-item">
                    <span className="stat-label">📏 Growth</span>
                    <span className="stat-value">{previewStats.growth.count}</span>
                  </div>
                )}
                {previewStats.mood.count > 0 && (
                  <div className="stat-item">
                    <span className="stat-label">😊 Moods</span>
                    <span className="stat-value">{previewStats.mood.count}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {!previewStats && (
            <div className="report-section">
              <button className="btn-preview" onClick={handleGeneratePreview}>
                Preview Report
              </button>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            className="btn-secondary"
            onClick={onClose}
            disabled={isGenerating}
          >
            Cancel
          </button>
          <button
            className="btn-primary"
            onClick={handleDownload}
            disabled={isGenerating || !previewStats}
          >
            {isGenerating ? 'Generating...' : '⬇️ Download PDF'}
          </button>
          {navigator.share && (
            <button
              className="btn-accent"
              onClick={handleShare}
              disabled={isGenerating || !previewStats}
            >
              {isGenerating ? 'Generating...' : '📤 Share'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default ReportModal
