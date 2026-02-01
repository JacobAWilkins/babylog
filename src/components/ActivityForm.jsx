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

import { useState, forwardRef } from 'react'
import { ozToMl, mlToOz } from '../utils/analytics'
import ActivityTimer from './ActivityTimer'
import './ActivityForm.css'

/**
 * Available activity types with icons
 * Used to render activity selection buttons
 */
const ACTIVITY_TYPES = [
  { id: 'feeding', label: 'Feeding (Bottle)', emoji: '🍼' },
  { id: 'breastfeeding', label: 'Breastfeeding', emoji: '🤱' },
  { id: 'diaper', label: 'Diaper Change', emoji: '💩' },
  { id: 'pumping', label: 'Milk Pumping', emoji: '💪' },
  { id: 'sleep', label: 'Sleep', emoji: '😴' },
  { id: 'temperature', label: 'Temperature', emoji: '🌡️' },
  { id: 'weight', label: 'Weight', emoji: '⚖️' },
  { id: 'mood', label: 'Mood', emoji: '😊' },
]

/**
 * @param {Function} onAddActivity - Callback when activity is submitted
 * @param {string} selectedDate - Current selected date (YYYY-MM-DD)
 * @param {string} volumeUnit - Volume unit preference ('ml' or 'oz')
 * @param {Function} onVolumeUnitChange - Callback to toggle volume unit
 * @param {string} temperatureUnit - Temperature unit preference ('F' or 'C')
 * @param {Function} onTemperatureUnitChange - Callback to toggle temperature unit
 * @param {string} preSelectedType - Pre-selected activity type (e.g., from clicking a stat card)
 */
const ActivityForm = forwardRef(function ActivityForm({
  onAddActivity,
  selectedDate,
  volumeUnit = 'oz',
  onVolumeUnitChange,
  temperatureUnit = 'F',
  onTemperatureUnitChange,
  preSelectedType
}, ref) {
  // Form state - type-specific fields
  const [type, setType] = useState(preSelectedType || 'feeding')
  const [amount, setAmount] = useState('')
  const [duration, setDuration] = useState('')
  const [temperature, setTemperature] = useState('')
  const [weight, setWeight] = useState('')
  const [mood, setMood] = useState('happy')
  const [diaperType, setDiaperType] = useState('mixed')
  const [notes, setNotes] = useState('')
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5))
  const [showTimer, setShowTimer] = useState(false)

  // Left/Right breast tracking for breastfeeding and pumping
  const [leftDuration, setLeftDuration] = useState('')
  const [rightDuration, setRightDuration] = useState('')
  const [leftAmount, setLeftAmount] = useState('')
  const [rightAmount, setRightAmount] = useState('')

  const handleTimerSave = (timerData) => {
    // Set the left/right duration and amount from timer
    if (timerData.leftDuration) {
      setLeftDuration(Math.ceil(timerData.leftDuration / 60))
    }
    if (timerData.rightDuration) {
      setRightDuration(Math.ceil(timerData.rightDuration / 60))
    }
    if (timerData.leftAmount !== undefined) {
      setLeftAmount(timerData.leftAmount)
    }
    if (timerData.rightAmount !== undefined) {
      setRightAmount(timerData.rightAmount)
    }
    setShowTimer(false)
  }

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

    // Feeding: Store amount (convert oz to ml if needed)
    if (type === 'feeding') {
      if (amount) {
        // Always store as ml internally, convert if user selected oz
        const amountInMl = volumeUnit === 'oz' ? ozToMl(amount) : amount
        activity.amount = amountInMl
      }
    }
    // Breastfeeding: Store only duration for left/right breast
    if (type === 'breastfeeding') {
      if (leftDuration) activity.leftDuration = parseInt(leftDuration)
      if (rightDuration) activity.rightDuration = parseInt(rightDuration)
    }
    // Pumping: Store amount (convert oz to ml if needed)
    if (type === 'pumping') {
      if (amount) {
        const amountInMl = volumeUnit === 'oz' ? ozToMl(amount) : amount
        activity.amount = amountInMl
      }
      // Add left/right breast data for pumping
      if (leftDuration) activity.leftDuration = parseInt(leftDuration)
      if (rightDuration) activity.rightDuration = parseInt(rightDuration)
      if (leftAmount) {
        const leftAmountInMl = volumeUnit === 'oz' ? ozToMl(leftAmount) : leftAmount
        activity.leftAmount = parseFloat(leftAmountInMl)
      }
      if (rightAmount) {
        const rightAmountInMl = volumeUnit === 'oz' ? ozToMl(rightAmount) : rightAmount
        activity.rightAmount = parseFloat(rightAmountInMl)
      }
      // Calculate total from left and right if available
      if (activity.leftAmount || activity.rightAmount) {
        activity.amount = (activity.leftAmount || 0) + (activity.rightAmount || 0)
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
    // Diaper: Store diaper type (wet, dirty, mixed, dry)
    if (type === 'diaper') {
      activity.diaperType = diaperType
    }

    // Send activity to parent component
    onAddActivity(activity)

    // Reset form fields
    setAmount('')
    setDuration('')
    setTemperature('')
    setWeight('')
    setDiaperType('mixed')
    setNotes('')
    setTime(new Date().toTimeString().slice(0, 5))
    setLeftDuration('')
    setRightDuration('')
    setLeftAmount('')
    setRightAmount('')
  }

  const activityType = ACTIVITY_TYPES.find(a => a.id === type)

  return (
    <form ref={ref} className="activity-form" onSubmit={handleSubmit}>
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
              <span className="activity-icon">{a.emoji}</span>
              <span className="activity-label">{a.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="form-section">
        <label>Time</label>
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          required
        />
      </div>

      {type === 'breastfeeding' && (
        <>
          <div className="form-section">
            <label>Left Breast</label>
            <div className="breast-input-group">
              <label htmlFor="left-duration">Duration (min)</label>
              <input
                id="left-duration"
                type="number"
                min="0"
                step="1"
                placeholder="e.g., 10"
                value={leftDuration}
                onChange={(e) => setLeftDuration(e.target.value)}
              />
            </div>
          </div>

          <div className="form-section">
            <label>Right Breast</label>
            <div className="breast-input-group">
              <label htmlFor="right-duration">Duration (min)</label>
              <input
                id="right-duration"
                type="number"
                min="0"
                step="1"
                placeholder="e.g., 10"
                value={rightDuration}
                onChange={(e) => setRightDuration(e.target.value)}
              />
            </div>
          </div>
        </>
      )}

      {type === 'feeding' && (
        <div className="form-section">
          <div className="label-with-toggle">
            <label>Amount ({volumeUnit})</label>
            <button
              type="button"
              className="unit-toggle"
              onClick={() => onVolumeUnitChange && onVolumeUnitChange(volumeUnit === 'oz' ? 'ml' : 'oz')}
              title="Toggle unit"
            >
              {volumeUnit === 'oz' ? 'Switch to ml' : 'Switch to oz'}
            </button>
          </div>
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
        <>
          <div className="form-section">
            <label>Left Breast</label>
            <div className="breast-tracking-row">
              <div className="breast-input-group">
                <label htmlFor="pump-left-duration">Duration (min)</label>
                <input
                  id="pump-left-duration"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g., 15"
                  value={leftDuration}
                  onChange={(e) => setLeftDuration(e.target.value)}
                />
              </div>
              <div className="breast-input-group">
                <label htmlFor="pump-left-amount">Amount ({volumeUnit})</label>
                <input
                  id="pump-left-amount"
                  type="number"
                  min="0"
                  step={volumeUnit === 'oz' ? '0.1' : '5'}
                  placeholder={volumeUnit === 'oz' ? 'e.g., 3.0' : 'e.g., 90'}
                  value={leftAmount}
                  onChange={(e) => setLeftAmount(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <label>Right Breast</label>
            <div className="breast-tracking-row">
              <div className="breast-input-group">
                <label htmlFor="pump-right-duration">Duration (min)</label>
                <input
                  id="pump-right-duration"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g., 15"
                  value={rightDuration}
                  onChange={(e) => setRightDuration(e.target.value)}
                />
              </div>
              <div className="breast-input-group">
                <label htmlFor="pump-right-amount">Amount ({volumeUnit})</label>
                <input
                  id="pump-right-amount"
                  type="number"
                  min="0"
                  step={volumeUnit === 'oz' ? '0.1' : '5'}
                  placeholder={volumeUnit === 'oz' ? 'e.g., 3.0' : 'e.g., 90'}
                  value={rightAmount}
                  onChange={(e) => setRightAmount(e.target.value)}
                />
              </div>
            </div>
          </div>

          {(leftAmount || rightAmount) && (
            <div className="form-section total-display">
              <strong>Total Amount:</strong> {' '}
              {volumeUnit === 'oz'
                ? ((parseFloat(leftAmount) || 0) + (parseFloat(rightAmount) || 0)).toFixed(1)
                : Math.round((parseFloat(leftAmount) || 0) + (parseFloat(rightAmount) || 0))
              }{volumeUnit}
            </div>
          )}

          <div className="form-section">
            <div className="label-with-toggle">
              <label>Volume Unit</label>
              <button
                type="button"
                className="unit-toggle"
                onClick={() => onVolumeUnitChange && onVolumeUnitChange(volumeUnit === 'oz' ? 'ml' : 'oz')}
                title="Toggle unit"
              >
                {volumeUnit === 'oz' ? 'Switch to ml' : 'Switch to oz'}
              </button>
            </div>
          </div>
        </>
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

      {type === 'diaper' && (
        <div className="form-section">
          <label>Diaper Type</label>
          <div className="diaper-selector">
            {['wet', 'dirty', 'mixed', 'dry'].map(dt => (
              <button
                key={dt}
                type="button"
                className={`diaper-btn ${diaperType === dt ? 'active' : ''}`}
                onClick={() => setDiaperType(dt)}
              >
                <span className="diaper-emoji">
                  {dt === 'wet' && '💧'}
                  {dt === 'dirty' && '💩'}
                  {dt === 'mixed' && '💧💩'}
                  {dt === 'dry' && '✨'}
                </span>
                <span>{dt.charAt(0).toUpperCase() + dt.slice(1)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {type === 'temperature' && (
        <div className="form-section">
          <div className="label-with-toggle">
            <label>Temperature (°{temperatureUnit})</label>
            <button
              type="button"
              className="unit-toggle"
              onClick={() => onTemperatureUnitChange && onTemperatureUnitChange(temperatureUnit === 'F' ? 'C' : 'F')}
              title="Toggle unit"
            >
              {temperatureUnit === 'F' ? 'Switch to °C' : 'Switch to °F'}
            </button>
          </div>
          <input
            type="number"
            min={temperatureUnit === 'F' ? '95' : '35'}
            max={temperatureUnit === 'F' ? '105' : '41'}
            step="0.1"
            placeholder={temperatureUnit === 'F' ? 'e.g., 98.6' : 'e.g., 37.0'}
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
                <span className="mood-emoji">
                  {m === 'happy' && '😊'}
                  {m === 'calm' && '😌'}
                  {m === 'fussy' && '😤'}
                  {m === 'sleeping' && '😴'}
                </span>
                <span>{m.charAt(0).toUpperCase() + m.slice(1)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {(type === 'breastfeeding' || type === 'pumping') && (
        <div className="form-section">
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={() => setShowTimer(!showTimer)}
          >
            {showTimer ? 'Hide Timer' : 'Use Timer ⏱️'}
          </button>
          {showTimer && (
            <ActivityTimer
              onTimerSave={handleTimerSave}
              activityType={type}
              volumeUnit={volumeUnit}
            />
          )}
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
})

ActivityForm.displayName = 'ActivityForm'

export default ActivityForm
