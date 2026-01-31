/**
 * ActivityForm Component
 * 
 * Form for logging baby activities with type-specific input fields
 * 
 * Activity Types:
 * - Feeding/Breastfeeding: Amount in ml/oz
 * - Pumping: Amount in ml/oz
 * - Sleep: Duration in minutes
 * - Diaper: Just timestamp and notes
 * - Temperature: Fahrenheit or Celsius
 * - Weight: Pounds or kilograms
 * - Mood: Selection from happy, calm, fussy, sleeping
 * 
 * Features:
 * - Automatic unit conversion (oz to ml for storage)
 * - Dynamic fields based on activity type
 * - Auto-filled current time
 * - Optional notes for any activity
 */

import { useState } from 'react'
import { ozToMl, mlToOz } from '../utils/analytics'
import './ActivityForm.css'

/**
 * Available activity types with icons
 * Used to render activity selection buttons
 */
const ACTIVITY_TYPES = [
  { id: 'feeding', label: 'Feeding (Bottle)', icon: '🍼' },
  { id: 'breastfeeding', label: 'Breastfeeding', icon: '🤱' },
  { id: 'diaper', label: 'Diaper Change', icon: '🩷' },
  { id: 'pumping', label: 'Milk Pumping', icon: '💪' },
  { id: 'sleep', label: 'Sleep', icon: '😴' },
  { id: 'temperature', label: 'Temperature', icon: '🌡️' },
  { id: 'weight', label: 'Weight', icon: '⚖️' },
  { id: 'mood', label: 'Mood', icon: '😊' },
]

/**
 * @param {Function} onAddActivity - Callback when activity is submitted
 * @param {string} selectedDate - Current selected date (YYYY-MM-DD)
 * @param {string} volumeUnit - Volume unit preference ('ml' or 'oz')
 */
function ActivityForm({ onAddActivity, selectedDate, volumeUnit = 'oz' }) {
  // Form state - type-specific fields
  const [type, setType] = useState('feeding')
  const [amount, setAmount] = useState('')
  const [duration, setDuration] = useState('')
  const [temperature, setTemperature] = useState('')
  const [weight, setWeight] = useState('')
  const [mood, setMood] = useState('happy')
  const [notes, setNotes] = useState('')
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5))

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!type) {
      alert('Please select an activity type')
      return
    }

    // Build activity object with type-specific fields
    const activity = {
      type,
      date: selectedDate,
      time,
      notes,
    }

    // Feeding & Breastfeeding: Store amount (convert oz to ml if needed)
    if (type === 'feeding' || type === 'breastfeeding') {
      if (amount) {
        // Always store as ml internally, convert if user selected oz
        const amountInMl = volumeUnit === 'oz' ? ozToMl(amount) : amount
        activity.amount = amountInMl
      }
    }
    // Pumping: Store amount (convert oz to ml if needed)
    if (type === 'pumping') {
      if (amount) {
        const amountInMl = volumeUnit === 'oz' ? ozToMl(amount) : amount
        activity.amount = amountInMl
      }
    }
    // Sleep: Store duration in minutes
    if (type === 'sleep') {
      if (duration) activity.duration = duration
    }
    // Temperature: Store temperature reading
    if (type === 'temperature') {
      if (temperature) activity.temperature = temperature
    }
    // Weight: Store weight reading
    if (type === 'weight') {
      if (weight) activity.weight = weight
    }
    // Mood: Store mood selection
    if (type === 'mood') {
      activity.mood = mood
    }

    // Send activity to parent component
    onAddActivity(activity)

    // Reset form fields
    setAmount('')
    setDuration('')
    setTemperature('')
    setWeight('')
    setNotes('')
    setTime(new Date().toTimeString().slice(0, 5))
  }

  /**
   * TimeWheel component
   * Renders hour and minute selects. On mobile, native selects show a picker wheel.
   * Keeps time in HH:MM format to match existing logic elsewhere in the app.
   */
  const TimeWheel = ({ time, onChange }) => {
    const [hh, mm] = (time || '00:00').split(':')

    const handleHour = (e) => {
      const newH = e.target.value.padStart(2, '0')
      onChange(`${newH}:${mm}`)
    }

    const handleMinute = (e) => {
      const newM = e.target.value.padStart(2, '0')
      onChange(`${hh}:${newM}`)
    }

    return (
      <div className="time-wheel">
        <select className="time-select time-hour" value={hh} onChange={handleHour} aria-label="Hour">
          {Array.from({ length: 24 }).map((_, i) => {
            const v = String(i).padStart(2, '0')
            return <option key={v} value={v}>{v}</option>
          })}
        </select>

        <select className="time-select time-minute" value={mm} onChange={handleMinute} aria-label="Minute">
          {Array.from({ length: 12 }).map((_, i) => {
            const val = i * 5
            const v = String(val).padStart(2, '0')
            return <option key={v} value={v}>{v}</option>
          })}
        </select>
      </div>
    )
  }

  const activityType = ACTIVITY_TYPES.find(a => a.id === type)

  return (
    <form className="activity-form" onSubmit={handleSubmit}>
      <h3>Add Activity</h3>

      <div className="form-section">
        <label>Activity Type</label>
        <div className="activity-types">
          {ACTIVITY_TYPES.map(a => (
            <button
              key={a.id}
              type="button"
              className={`activity-btn ${type === a.id ? 'active' : ''}`}
              onClick={() => setType(a.id)}
            >
              <span className="activity-icon">{a.icon}</span>
              <span className="activity-label">{a.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="form-section">
        <label>Time</label>
        <TimeWheel time={time} onChange={setTime} />
      </div>

      {(type === 'feeding' || type === 'breastfeeding') && (
        <div className="form-section">
          <label>Amount ({volumeUnit}) {type === 'breastfeeding' ? '(optional - just for notes)' : ''}</label>
          <input
            type="number"
            min="0"
            step={volumeUnit === 'oz' ? '0.1' : '5'}
            placeholder={volumeUnit === 'oz' ? 'e.g., 4.2' : 'e.g., 120'}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
      )}

      {type === 'pumping' && (
        <div className="form-section">
          <label>Amount ({volumeUnit})</label>
          <input
            type="number"
            min="0"
            step={volumeUnit === 'oz' ? '0.1' : '5'}
            placeholder={volumeUnit === 'oz' ? 'e.g., 3.4' : 'e.g., 100'}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
      )}

      {type === 'sleep' && (
        <div className="form-section">
          <label>Duration (minutes)</label>
          <input
            type="number"
            min="0"
            step="5"
            placeholder="e.g., 60"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            required
          />
        </div>
      )}

      {type === 'temperature' && (
        <div className="form-section">
          <label>Temperature (°F)</label>
          <input
            type="number"
            min="95"
            max="105"
            step="0.1"
            placeholder="e.g., 98.6"
            value={temperature}
            onChange={(e) => setTemperature(e.target.value)}
            required
          />
        </div>
      )}

      {type === 'weight' && (
        <div className="form-section">
          <label>Weight (lbs)</label>
          <input
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g., 8.5"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            required
          />
        </div>
      )}

      {type === 'mood' && (
        <div className="form-section">
          <label>Mood</label>
          <div className="mood-selector">
            {['happy', 'calm', 'fussy', 'sleeping'].map(m => (
              <button
                key={m}
                type="button"
                className={`mood-btn ${mood === m ? 'active' : ''}`}
                onClick={() => setMood(m)}
              >
                {m === 'happy' && '😊'}
                {m === 'calm' && '😌'}
                {m === 'fussy' && '😤'}
                {m === 'sleeping' && '😴'}
                <span>{m.charAt(0).toUpperCase() + m.slice(1)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="form-section">
        <label>Notes (optional)</label>
        <textarea
          placeholder="Any additional notes..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows="2"
        />
      </div>

      <button type="submit" className="btn btn-primary btn-block">
        Save Activity
      </button>
    </form>
  )
}

export default ActivityForm
