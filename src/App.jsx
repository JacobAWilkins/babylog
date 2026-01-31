/**
 * App Component - Main application container
 * 
 * This is the root component of the Baby Tracker application. It manages:
 * - Global state for all activities, settings, and UI state
 * - Page navigation (home vs analytics)
 * - Theme and unit preferences
 * - LocalStorage persistence for all user data
 * - Setup mode for first-time users
 * 
 * The app follows a React hooks pattern with centralized state management.
 */

import { useState, useEffect, useRef } from 'react'
import './App.css'
import Dashboard from './components/Dashboard'
import ActivityForm from './components/ActivityForm'
import ActivityHistory from './components/ActivityHistory'
import BabyProfile from './components/BabyProfile'
import Analytics from './components/Analytics'
import SettingsModal from './components/SettingsModal'

function App() {
  // ============================================
  // STATE MANAGEMENT
  // ============================================

  // Activity tracking state
  const [activities, setActivities] = useState([])  // Array of all logged activities
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])  // Currently selected date for viewing/adding activities
  const [showForm, setShowForm] = useState(false)  // Toggle for activity form visibility
  const [preSelectedActivityType, setPreSelectedActivityType] = useState(null)  // Pre-selected activity type when clicking stat cards

  // Baby information state
  const [babyName, setBabyName] = useState('Baby')  // Baby's name (personalization)
  const [babyBirthDate, setBabyBirthDate] = useState('')  // Baby's birth date (YYYY-MM-DD format)
  const [isSetupMode, setIsSetupMode] = useState(false)  // First-time user setup screen

  // UI state
  const [currentPage, setCurrentPage] = useState('home')  // Current page: 'home' or 'analytics'
  const [showSettings, setShowSettings] = useState(false)  // Settings modal visibility
  const [theme, setTheme] = useState('light')  // Theme preference: 'light', 'dark', 'pastel', 'ocean'

  // Unit preferences
  const [volumeUnit, setVolumeUnit] = useState('oz')  // Volume unit: 'ml' or 'oz'
  const [temperatureUnit, setTemperatureUnit] = useState('F')  // Temperature unit: 'F' or 'C'
  const [weightUnit, setWeightUnit] = useState('lbs')  // Weight unit: 'lbs' or 'kg'

  // Feature flags
  const [enableNotifications, setEnableNotifications] = useState(false)  // Notifications toggle

  // Refs
  const formRef = useRef(null)  // Ref to activity form for scrolling
  const hasInitialized = useRef(false)  // Track if we've loaded from localStorage

  // ============================================
  // INITIALIZATION - Load from localStorage
  // ============================================

  useEffect(() => {
    const savedActivities = localStorage.getItem('babyActivities')
    const savedBabyName = localStorage.getItem('babyName')
    const savedVolumeUnit = localStorage.getItem('volumeUnit')
    const savedTheme = localStorage.getItem('theme')
    const savedBabyBirthDate = localStorage.getItem('babyBirthDate')
    const savedTemperatureUnit = localStorage.getItem('temperatureUnit')
    const savedWeightUnit = localStorage.getItem('weightUnit')
    const savedNotifications = localStorage.getItem('enableNotifications')

    // Log storage status for debugging
    console.log('Loading from localStorage:', {
      activities: savedActivities ? `${JSON.parse(savedActivities).length} items` : 'none',
      babyName: savedBabyName || 'not set',
      theme: savedTheme || 'default'
    })
    console.log('Full localStorage contents:', {
      babyName: localStorage.getItem('babyName'),
      babyActivities: localStorage.getItem('babyActivities') ? 'exists' : 'missing',
      theme: localStorage.getItem('theme'),
      volumeUnit: localStorage.getItem('volumeUnit')
    })

    // Restore activities from storage
    if (savedActivities) {
      setActivities(JSON.parse(savedActivities))
    }

    // Restore baby name and exit setup mode if name exists
    if (savedBabyName && savedBabyName.trim()) {
      console.log('Setting baby name to:', savedBabyName)
      setBabyName(savedBabyName)
      setIsSetupMode(false)
    } else {
      console.log('No baby name found, entering setup mode')
      setIsSetupMode(true)
    }

    // Restore unit preferences
    if (savedVolumeUnit) {
      setVolumeUnit(savedVolumeUnit)
    }

    if (savedTheme) {
      setTheme(savedTheme)
      applyTheme(savedTheme)
    } else {
      applyTheme('light')
    }

    if (savedBabyBirthDate) {
      setBabyBirthDate(savedBabyBirthDate)
    }

    if (savedTemperatureUnit) {
      setTemperatureUnit(savedTemperatureUnit)
    }

    if (savedWeightUnit) {
      setWeightUnit(savedWeightUnit)
    }

    if (savedNotifications) {
      setEnableNotifications(JSON.parse(savedNotifications))
    }

    // Mark that we've finished initializing
    hasInitialized.current = true
    console.log('Initialization complete')
  }, [])

  // ============================================
  // PERSISTENCE - Save to localStorage on change
  // ============================================

  // Save activities whenever they change
  useEffect(() => {
    localStorage.setItem('babyActivities', JSON.stringify(activities))
  }, [activities])

  // Save volume unit preference
  useEffect(() => {
    localStorage.setItem('volumeUnit', volumeUnit)
  }, [volumeUnit])

  // Save baby name (but skip the initial render to avoid overwriting localStorage)
  useEffect(() => {
    if (!hasInitialized.current) {
      console.log('Skipping babyName save - still initializing')
      return
    }
    console.log('babyName useEffect triggered:', babyName)
    localStorage.setItem('babyName', babyName)
    console.log('Confirmed saved to localStorage:', localStorage.getItem('babyName'))
  }, [babyName])

  // Save theme and apply CSS variables for styling
  useEffect(() => {
    localStorage.setItem('theme', theme)
    applyTheme(theme)
  }, [theme])

  // Save baby birth date
  useEffect(() => {
    localStorage.setItem('babyBirthDate', babyBirthDate)
  }, [babyBirthDate])

  // Save temperature unit preference
  useEffect(() => {
    localStorage.setItem('temperatureUnit', temperatureUnit)
  }, [temperatureUnit])

  useEffect(() => {
    localStorage.setItem('weightUnit', weightUnit)
  }, [weightUnit])

  useEffect(() => {
    localStorage.setItem('enableNotifications', JSON.stringify(enableNotifications))
  }, [enableNotifications])

  // ============================================
  // SCROLL BEHAVIOR
  // ============================================

  /**
   * Scroll to activity form when it's opened
   * Provides smooth scrolling for better UX
   */
  useEffect(() => {
    if (showForm && formRef.current) {
      setTimeout(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    }
  }, [showForm])

  // ============================================
  // THEME SYSTEM
  // ============================================

  /**
   * Apply theme colors by updating CSS variables
   * @param {string} themeName - Theme name: 'light', 'dark', 'pastel', or 'ocean'
   * 
   * CSS variables updated:
   * - Color variables (primary, text, background)
   * - Shadow effects
   * These variables are used throughout the app via var(--variable-name)
   */
  const applyTheme = (themeName) => {
    const root = document.documentElement
    const themes = {
      light: {
        '--primary-color': '#ff69b4',
        '--primary-color-light': 'rgba(255, 105, 180, 0.1)',
        '--bg-primary': '#ffffff',
        '--bg-secondary': '#f9f9f9',
        '--bg-tertiary': '#f5f5f5',
        '--text-primary': '#333333',
        '--text-secondary': '#999999',
        '--border-color': '#eeeeee',
        '--shadow': '0 2px 8px rgba(0, 0, 0, 0.1)',
      },
      dark: {
        '--primary-color': '#ff69b4',
        '--primary-color-light': 'rgba(255, 105, 180, 0.2)',
        '--bg-primary': '#1a1a1a',
        '--bg-secondary': '#2d2d2d',
        '--bg-tertiary': '#3a3a3a',
        '--text-primary': '#ffffff',
        '--text-secondary': '#b0b0b0',
        '--border-color': '#444444',
        '--shadow': '0 2px 8px rgba(0, 0, 0, 0.3)',
      },
      pastel: {
        '--primary-color': '#ff69b4',
        '--primary-color-light': 'rgba(255, 105, 180, 0.1)',
        '--bg-primary': '#fff5f7',
        '--bg-secondary': '#fffbfc',
        '--bg-tertiary': '#fff0f3',
        '--text-primary': '#4a3f5e',
        '--text-secondary': '#8b7fa0',
        '--border-color': '#f0e5f0',
        '--shadow': '0 2px 8px rgba(255, 105, 180, 0.1)',
      },
      ocean: {
        '--primary-color': '#667eea',
        '--primary-color-light': 'rgba(102, 126, 234, 0.1)',
        '--bg-primary': '#f0f4ff',
        '--bg-secondary': '#f5f8ff',
        '--bg-tertiary': '#eef2ff',
        '--text-primary': '#1a2b5f',
        '--text-secondary': '#5a6f99',
        '--border-color': '#d9e3ff',
        '--shadow': '0 2px 8px rgba(102, 126, 234, 0.15)',
      },
    }

    const selectedTheme = themes[themeName] || themes.light
    Object.entries(selectedTheme).forEach(([key, value]) => {
      root.style.setProperty(key, value)
    })
  }

  // ============================================
  // EVENT HANDLERS
  // ============================================

  /**
   * Add a new activity to the activities list
   * @param {Object} activity - Activity object with type, amount, duration, etc.
   * Creates a unique ID and timestamp for the activity before storing
   */
  const handleAddActivity = (activity) => {
    const newActivity = {
      id: Date.now(),  // Unique ID based on current timestamp
      ...activity,
      date: activity.date || selectedDate,
      timestamp: new Date().toISOString(),
    }
    setActivities([newActivity, ...activities])
    setShowForm(false)
  }

  /**
   * Remove an activity by its ID
   * @param {number} id - Activity ID to delete
   */
  const handleDeleteActivity = (id) => {
    setActivities(activities.filter(activity => activity.id !== id))
  }

  /**
   * Complete setup process and store baby name
   * @param {string} name - Baby's name
   */
  const handleSetupComplete = (name) => {
    console.log('handleSetupComplete called with:', name)
    setBabyName(name)
    localStorage.setItem('babyName', name)
    console.log('Saved baby name to localStorage:', name)
    setIsSetupMode(false)
  }

  // ============================================
  // CONDITIONAL RENDERING
  // ============================================

  // Show setup screen if first time user (no baby name set)
  if (isSetupMode) {
    return (
      <div className="app">
        <div className="setup-container">
          <div className="setup-card">
            <h1>Baby Tracker</h1>
            <p>Welcome! Let's get started by naming your little one.</p>
            <SetupForm onComplete={handleSetupComplete} />
          </div>
        </div>
      </div>
    )
  }

  // Show analytics page if user clicked analytics button
  if (currentPage === 'analytics') {
    return <Analytics activities={activities} onBack={() => setCurrentPage('home')} />
  }

  // ============================================
  // MAIN APP RENDER
  // ============================================

  return (
    <div className="app">
      <header className="app-header">
        <h1>Baby Tracker</h1>
        <div className="header-actions">
          <button
            className="btn-analytics"
            onClick={() => setCurrentPage('analytics')}
            title="View Analytics"
          >
            📊
          </button>
          <button
            className="btn-settings"
            onClick={() => setShowSettings(true)}
            title="Open settings"
          >
            ⚙️
          </button>
        </div>
      </header>

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        babyName={babyName}
        onBabyNameChange={setBabyName}
        theme={theme}
        onThemeChange={setTheme}
        volumeUnit={volumeUnit}
        onVolumeUnitChange={setVolumeUnit}
        babyBirthDate={babyBirthDate}
        onBabyBirthDateChange={setBabyBirthDate}
        temperatureUnit={temperatureUnit}
        onTemperatureUnitChange={setTemperatureUnit}
        weightUnit={weightUnit}
        onWeightUnitChange={setWeightUnit}
        enableNotifications={enableNotifications}
        onNotificationsChange={setEnableNotifications}
      />

      <main className="app-main">
        <div className="container">
          <div className="header-section">
            <BabyProfile babyName={babyName} babyBirthDate={babyBirthDate} />
            <Dashboard
              activities={activities}
              selectedDate={selectedDate}
              babyName={babyName}
              volumeUnit={volumeUnit}
              onCardClick={(type) => {
                setPreSelectedActivityType(type)
                setShowForm(true)
              }}
            />
          </div>

          <div className="controls-section">
            <div className="date-selector">
              <label>Select Date:</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <button
              className="btn btn-primary"
              onClick={() => setShowForm(!showForm)}
            >
              {showForm ? '✕ Cancel' : '+ Add Activity'}
            </button>
          </div>

          {showForm && <ActivityForm ref={formRef} onAddActivity={handleAddActivity} selectedDate={selectedDate} volumeUnit={volumeUnit} preSelectedType={preSelectedActivityType} />}

          <ActivityHistory
            activities={activities}
            selectedDate={selectedDate}
            onDeleteActivity={handleDeleteActivity}
            volumeUnit={volumeUnit}
          />
        </div>
      </main>
    </div>
  )
}

function SetupForm({ onComplete }) {
  const [name, setName] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (name.trim()) {
      onComplete(name.trim())
    }
  }

  return (
    <form onSubmit={handleSubmit} className="setup-form">
      <input
        type="text"
        placeholder="Enter your baby's name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
      />
      <button type="submit" className="btn btn-primary">Get Started</button>
    </form>
  )
}

export default App
