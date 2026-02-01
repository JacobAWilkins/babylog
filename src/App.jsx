/**
 * App Component - Main application container
 * 
 * This is the root component of the BabyLog application. It manages:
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
import HealthTracker from './components/HealthTracker'
import Auth from './components/Auth'
import { supabase } from './lib/supabaseClient'
import { Analytics as VercelAnalytics } from '@vercel/analytics/react'

function App() {
  // ============================================
  // STATE MANAGEMENT
  // ============================================

  // Activity tracking state
  const [activities, setActivities] = useState(() => {
    const saved = localStorage.getItem('babyActivities')
    return saved ? JSON.parse(saved) : []
  })  // Array of all logged activities
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])  // Currently selected date for viewing/adding activities
  const [showForm, setShowForm] = useState(false)  // Toggle for activity form visibility
  const [preSelectedActivityType, setPreSelectedActivityType] = useState(null)  // Pre-selected activity type when clicking stat cards

  // Baby information state
  const [babyName, setBabyName] = useState(() => {
    const saved = localStorage.getItem('babyName')
    return saved || ''  // Empty string if no saved name (so setup screen appears)
  })  // Baby's name (personalization)
  const [babyBirthDate, setBabyBirthDate] = useState(() => {
    return localStorage.getItem('babyBirthDate') || ''
  })  // Baby's birth date (YYYY-MM-DD format)
  const [isSetupMode, setIsSetupMode] = useState(() => {
    const saved = localStorage.getItem('babyName')
    console.log('isSetupMode initializing, saved babyName:', saved)
    return !saved  // Only in setup mode if no baby name saved
  })  // First-time user setup screen

  // UI state
  const [currentPage, setCurrentPage] = useState('home')  // Current page: 'home' or 'analytics'
  const [showSettings, setShowSettings] = useState(false)  // Settings modal visibility
  const [theme, setTheme] = useState('light')  // Theme preference: 'light', 'dark', 'pastel', 'ocean'

  // Auth state
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [dataLoaded, setDataLoaded] = useState(false)

  // Unit preferences
  const [volumeUnit, setVolumeUnit] = useState('oz')  // Volume unit: 'ml' or 'oz'
  const [temperatureUnit, setTemperatureUnit] = useState('F')  // Temperature unit: 'F' or 'C'
  const [weightUnit, setWeightUnit] = useState('lbs')  // Weight unit: 'lbs' or 'kg'

  // Feature flags
  const [enableNotifications, setEnableNotifications] = useState(false)  // Notifications toggle

  // Health tracking state
  const [healthData, setHealthData] = useState(() => {
    const saved = localStorage.getItem('babyHealth')
    return saved ? JSON.parse(saved) : { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] }
  })  // Baby health information: medications, allergies, conditions, symptoms, vaccines

  // Refs
  const formRef = useRef(null)  // Ref to activity form for scrolling
  const saveTimeoutRef = useRef(null)

  // ============================================
  // INITIALIZATION - Load from localStorage
  // ============================================

  useEffect(() => {
    const savedVolumeUnit = localStorage.getItem('volumeUnit')
    const savedTheme = localStorage.getItem('theme')
    const savedTemperatureUnit = localStorage.getItem('temperatureUnit')
    const savedWeightUnit = localStorage.getItem('weightUnit')
    const savedNotifications = localStorage.getItem('enableNotifications')

    // Log storage status for debugging
    console.log('Loading from localStorage:', {
      babyName: localStorage.getItem('babyName') || 'not set',
      theme: savedTheme || 'default'
    })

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

    if (savedTemperatureUnit) {
      setTemperatureUnit(savedTemperatureUnit)
    }

    if (savedWeightUnit) {
      setWeightUnit(savedWeightUnit)
    }

    if (savedNotifications) {
      setEnableNotifications(JSON.parse(savedNotifications))
    }
  }, [])

  // ============================================
  // AUTH INITIALIZATION
  // ============================================

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false)
      return
    }

    let isMounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return
      setSession(data.session || null)
      setAuthLoading(false)
    })

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null)
    })

    return () => {
      isMounted = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  // ============================================
  // LOAD USER DATA FROM SUPABASE
  // ============================================

  useEffect(() => {
    const loadUserData = async () => {
      if (!supabase || !session?.user?.id) return

      setDataLoaded(false)

      const { data, error } = await supabase
        .from('user_data')
        .select('data')
        .eq('user_id', session.user.id)
        .maybeSingle()

      if (error) {
        console.error('Failed to load user data:', error.message)
        setDataLoaded(true)
        return
      }

      if (data?.data) {
        const saved = data.data
        setActivities(saved.activities || [])
        setBabyName(saved.babyName || '')
        setBabyBirthDate(saved.babyBirthDate || '')
        setTheme(saved.theme || 'light')
        setVolumeUnit(saved.volumeUnit || 'oz')
        setTemperatureUnit(saved.temperatureUnit || 'F')
        setWeightUnit(saved.weightUnit || 'lbs')
        setEnableNotifications(Boolean(saved.enableNotifications))
        setHealthData(saved.healthData || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] })
        setIsSetupMode(!saved.babyName)
      }

      setDataLoaded(true)
    }

    loadUserData()
  }, [session?.user?.id])

  // ============================================
  // SAVE USER DATA TO SUPABASE
  // ============================================

  useEffect(() => {
    if (!supabase || !session?.user?.id || !dataLoaded) return

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    const payload = {
      activities,
      babyName,
      babyBirthDate,
      theme,
      volumeUnit,
      temperatureUnit,
      weightUnit,
      enableNotifications,
      healthData,
    }

    saveTimeoutRef.current = setTimeout(async () => {
      const { error } = await supabase
        .from('user_data')
        .upsert(
          {
            user_id: session.user.id,
            data: payload,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )

      if (error) {
        console.error('Failed to save user data:', error.message)
      }
    }, 600)

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [
    activities,
    babyName,
    babyBirthDate,
    theme,
    volumeUnit,
    temperatureUnit,
    weightUnit,
    enableNotifications,
    healthData,
    dataLoaded,
    session?.user?.id,
  ])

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

  // Save baby name
  useEffect(() => {
    console.log('Saving baby name to localStorage:', babyName)
    localStorage.setItem('babyName', babyName)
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

  // Save health data
  useEffect(() => {
    localStorage.setItem('babyHealth', JSON.stringify(healthData))
  }, [healthData])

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
   * Navigate to previous day
   */
  const handlePreviousDay = () => {
    const date = new Date(selectedDate + 'T00:00:00')
    date.setDate(date.getDate() - 1)
    setSelectedDate(date.toISOString().split('T')[0])
  }

  /**
   * Navigate to next day
   */
  const handleNextDay = () => {
    const date = new Date(selectedDate + 'T00:00:00')
    date.setDate(date.getDate() + 1)
    setSelectedDate(date.toISOString().split('T')[0])
  }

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
   * Complete setup process and store baby name and birth date
   * @param {string} name - Baby's name
   * @param {string} birthDate - Baby's birth date
   */
  const handleSetupComplete = (name, birthDate) => {
    console.log('handleSetupComplete called with:', name, birthDate)
    setBabyName(name)
    localStorage.setItem('babyName', name)
    console.log('Saved baby name to localStorage:', name)
    if (birthDate) {
      setBabyBirthDate(birthDate)
      localStorage.setItem('babyBirthDate', birthDate)
      console.log('Saved baby birth date to localStorage:', birthDate)
    }
    setIsSetupMode(false)
  }

  const handleSignOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  }

  // ============================================
  // CONDITIONAL RENDERING
  // ============================================

  if (!supabase) {
    return (
      <div className="app">
        <div className="auth-container">
          <div className="auth-card">
            <h1>BabyLog</h1>
            <p className="auth-subtitle">Supabase is not configured.</p>
            <div className="auth-note">
              Add <strong>VITE_SUPABASE_URL</strong> and <strong>VITE_SUPABASE_ANON_KEY</strong> to your .env file.
            </div>
          </div>
        </div>
        <VercelAnalytics />
      </div>
    )
  }

  if (authLoading) {
    return (
      <div className="app">
        <div className="auth-container">
          <div className="auth-card">
            <h1>BabyLog</h1>
            <p className="auth-subtitle">Loading...</p>
          </div>
        </div>
        <VercelAnalytics />
      </div>
    )
  }

  if (!session) {
    return (
      <>
        <Auth />
        <VercelAnalytics />
      </>
    )
  }

  // Show setup screen if first time user (no baby name set)
  if (isSetupMode) {
    return (
      <div className="app">
        <div className="setup-container">
          <div className="setup-card">
            <h1>BabyLog</h1>
            <p>Welcome! Let's get started by naming your little one.</p>
            <SetupForm onComplete={handleSetupComplete} />
            <button className="auth-toggle" onClick={handleSignOut}>Sign out</button>
          </div>
        </div>
        <VercelAnalytics />
      </div>
    )
  }

  // Show analytics page if user clicked analytics button
  if (currentPage === 'analytics') {
    return (
      <>
        <Analytics activities={activities} volumeUnit={volumeUnit} onBack={() => setCurrentPage('home')} />
        <VercelAnalytics />
      </>
    )
  }

  // Show health tracker page if user clicked health button
  if (currentPage === 'health') {
    return (
      <div className="app">
        <header className="app-header">
          <button className="btn-back" onClick={() => setCurrentPage('home')}>← Back</button>
          <h1>💊 Health & Medical</h1>
          <div className="header-actions">
            <button
              className="btn-logout"
              onClick={handleSignOut}
              title="Sign out"
            >
              🚪
            </button>
          </div>
        </header>
        <main className="app-main">
          <HealthTracker
            healthData={healthData}
            onUpdateHealth={setHealthData}
          />
        </main>
        <VercelAnalytics />
      </div>
    )
  }

  // ============================================
  // MAIN APP RENDER
  // ============================================

  return (
    <div className="app">
      <header className="app-header">
        <h1>BabyLog</h1>
        <div className="header-actions">
          <button
            className="btn-analytics"
            onClick={() => setCurrentPage('analytics')}
            title="View Analytics"
          >
            📊
          </button>
          <button
            className="btn-health"
            onClick={() => setCurrentPage('health')}
            title="View Health Info"
          >
            💊
          </button>
          <button
            className="btn-settings"
            onClick={() => setShowSettings(true)}
            title="Open settings"
          >
            ⚙️
          </button>
          <button
            className="btn-logout"
            onClick={handleSignOut}
            title="Sign out"
          >
            🚪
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
            <div className="controls-row">
              <div className="date-selector">
                <button className="btn-nav-prev" onClick={handlePreviousDay} title="Previous day">
                  ‹
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
                <button className="btn-nav-next" onClick={handleNextDay} title="Next day">
                  ›
                </button>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => setShowForm(!showForm)}
              >
                {showForm ? '✕ Cancel' : '+ Add Activity'}
              </button>
            </div>
          </div>

          {showForm && <ActivityForm
            ref={formRef}
            onAddActivity={handleAddActivity}
            selectedDate={selectedDate}
            volumeUnit={volumeUnit}
            onVolumeUnitChange={setVolumeUnit}
            temperatureUnit={temperatureUnit}
            onTemperatureUnitChange={setTemperatureUnit}
            preSelectedType={preSelectedActivityType}
          />}

          <ActivityHistory
            activities={activities}
            selectedDate={selectedDate}
            onDeleteActivity={handleDeleteActivity}
            volumeUnit={volumeUnit}
          />
        </div>
      </main>
      <VercelAnalytics />
    </div>
  )
}

function SetupForm({ onComplete }) {
  const [name, setName] = useState('')
  const [birthDate, setBirthDate] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (name.trim()) {
      onComplete(name.trim(), birthDate)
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
        required
      />
      <div className="input-group">
        <label htmlFor="birth-date">Birth Date (Optional)</label>
        <input
          id="birth-date"
          type="date"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary">Get Started</button>
    </form>
  )
}

export default App
