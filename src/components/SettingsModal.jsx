import { useState, useEffect, useRef } from 'react'
import './SettingsModal.css'

const THEMES = [
  { id: 'light', name: 'Light', icon: '☀️' },
  { id: 'dark', name: 'Dark', icon: '🌙' },
  { id: 'pastel', name: 'Pastel', icon: '🎨' },
  { id: 'ocean', name: 'Ocean', icon: '🌊' },
]

const TEMPERATURE_UNITS = [
  { id: 'F', name: 'Fahrenheit (°F)' },
  { id: 'C', name: 'Celsius (°C)' },
]

const WEIGHT_UNITS = [
  { id: 'lbs', name: 'Pounds (lbs)' },
  { id: 'kg', name: 'Kilograms (kg)' },
]

function SettingsModal({
  isOpen,
  onClose,
  babyName,
  onBabyNameChange,
  theme,
  onThemeChange,
  volumeUnit,
  onVolumeUnitChange,
  babyBirthDate,
  onBabyBirthDateChange,
  temperatureUnit,
  onTemperatureUnitChange,
  weightUnit,
  onWeightUnitChange,
  enableNotifications,
  onNotificationsChange,
}) {
  const [localBabyName, setLocalBabyName] = useState(babyName)
  const babyNameInputRef = useRef(null)

  useEffect(() => {
    setLocalBabyName(babyName)
  }, [babyName])

  // Auto-focus and select baby name input when modal opens
  useEffect(() => {
    if (isOpen && babyNameInputRef.current) {
      babyNameInputRef.current.focus()
      babyNameInputRef.current.select()
    }
  }, [isOpen])

  const handleSave = () => {
    const trimmedName = localBabyName.trim()
    if (trimmedName) {
      onBabyNameChange(trimmedName)
      localStorage.setItem('babyName', trimmedName)
      console.log('Saved baby name to localStorage:', trimmedName)
    } else {
      console.log('Baby name is empty, not saving')
    }
    onClose()
  }

  const handleExportData = () => {
    const activities = localStorage.getItem('babyActivities')
    const data = {
      babyName,
      babyBirthDate,
      activities: activities ? JSON.parse(activities) : [],
      exportDate: new Date().toISOString(),
    }

    const dataStr = JSON.stringify(data, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `baby-tracker-backup-${new Date().toISOString().split('T')[0]}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleImportData = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json'
    input.onchange = (e) => {
      const file = e.target.files[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target.result)
            if (data.activities && Array.isArray(data.activities)) {
              localStorage.setItem('babyActivities', JSON.stringify(data.activities))
              if (data.babyName) {
                onBabyNameChange(data.babyName)
              }
              if (data.babyBirthDate) {
                onBabyBirthDateChange(data.babyBirthDate)
              }
              alert('Data imported successfully!')
              window.location.reload()
            }
          } catch (error) {
            alert('Error importing data: ' + error.message)
          }
        }
        reader.readAsText(file)
      }
    }
    input.click()
  }

  if (!isOpen) return null

  return (
    <div className="settings-modal-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="settings-content">
          {/* Baby Information */}
          <div className="settings-section">
            <h3>👶 Baby Information</h3>
            <div className="setting-item">
              <label>Baby's Name</label>
              <input
                ref={babyNameInputRef}
                type="text"
                value={localBabyName}
                onChange={(e) => setLocalBabyName(e.target.value)}
                placeholder="Enter baby's name"
              />
            </div>
            <div className="setting-item">
              <label>Birth Date</label>
              <input
                type="date"
                value={babyBirthDate || ''}
                onChange={(e) => onBabyBirthDateChange(e.target.value)}
              />
              {babyBirthDate && (
                <p className="hint">
                  Age: {calculateAge(babyBirthDate)}
                </p>
              )}
            </div>
          </div>

          {/* Theme Settings */}
          <div className="settings-section">
            <h3>🎨 Appearance</h3>
            <div className="setting-item">
              <label>Color Theme</label>
              <div className="theme-grid">
                {THEMES.map(t => (
                  <button
                    key={t.id}
                    className={`theme-btn ${theme === t.id ? 'active' : ''}`}
                    onClick={() => onThemeChange(t.id)}
                    title={t.name}
                  >
                    <span className={`theme-preview theme-${t.id}`}></span>
                    <span>{t.icon}</span>
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Unit Settings */}
          <div className="settings-section">
            <h3>📏 Units of Measure</h3>
            <div className="setting-item">
              <label>Volume (Milk/Feeding)</label>
              <div className="unit-options">
                {['ml', 'oz'].map(unit => (
                  <label key={unit} className="radio-label">
                    <input
                      type="radio"
                      name="volumeUnit"
                      value={unit}
                      checked={volumeUnit === unit}
                      onChange={(e) => onVolumeUnitChange(e.target.value)}
                    />
                    <span>{unit === 'ml' ? 'Milliliters (ml)' : 'Fluid Ounces (fl oz)'}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="setting-item">
              <label>Temperature</label>
              <div className="unit-options">
                {TEMPERATURE_UNITS.map(unit => (
                  <label key={unit.id} className="radio-label">
                    <input
                      type="radio"
                      name="temperatureUnit"
                      value={unit.id}
                      checked={temperatureUnit === unit.id}
                      onChange={(e) => onTemperatureUnitChange(e.target.value)}
                    />
                    <span>{unit.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="setting-item">
              <label>Weight</label>
              <div className="unit-options">
                {WEIGHT_UNITS.map(unit => (
                  <label key={unit.id} className="radio-label">
                    <input
                      type="radio"
                      name="weightUnit"
                      value={unit.id}
                      checked={weightUnit === unit.id}
                      onChange={(e) => onWeightUnitChange(e.target.value)}
                    />
                    <span>{unit.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="settings-section">
            <h3>🔔 Notifications</h3>
            <div className="setting-item">
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={enableNotifications}
                  onChange={(e) => onNotificationsChange(e.target.checked)}
                />
                <span className="toggle-switch"></span>
                <span>Enable Activity Reminders</span>
              </label>
              <p className="hint">Get reminded for regular feeding, diaper changes, and sleep</p>
            </div>
          </div>

          {/* Data Management */}
          <div className="settings-section">
            <h3>💾 Data Management</h3>
            <div className="setting-item">
              <p className="hint">Backup and restore your baby tracking data</p>
              <div className="button-group">
                <button className="btn btn-secondary" onClick={handleExportData}>
                  📥 Export Data
                </button>
                <button className="btn btn-secondary" onClick={handleImportData}>
                  📤 Import Data
                </button>
              </div>
            </div>
          </div>

          {/* About */}
          <div className="settings-section">
            <h3>ℹ️ About</h3>
            <div className="setting-item">
              <p className="hint">BabyLog v1.0.0</p>
              <p className="hint">A professional baby activity tracking application</p>
            </div>
          </div>
        </div>

        <div className="settings-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Save Settings
          </button>
        </div>
      </div>
    </div>
  )
}

function calculateAge(birthDate) {
  const birth = new Date(birthDate)
  const today = new Date()
  let months = today.getMonth() - birth.getMonth()
  let years = today.getFullYear() - birth.getFullYear()
  const days = today.getDate() - birth.getDate()

  if (days < 0) {
    months--
  }

  if (months < 0) {
    years--
    months += 12
  }

  if (years === 0) {
    if (months === 0) {
      const daysDiff = Math.floor((today - birth) / (1000 * 60 * 60 * 24))
      return `${daysDiff} day${daysDiff !== 1 ? 's' : ''} old`
    }
    return `${months} month${months !== 1 ? 's' : ''} old`
  }

  return `${years} year${years !== 1 ? 's' : ''} and ${months} month${months !== 1 ? 's' : ''} old`
}

export default SettingsModal
