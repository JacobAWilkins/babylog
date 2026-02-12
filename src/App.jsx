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
import Navigation from './components/Navigation'
import PageHeader from './components/PageHeader'
import AddBabyModal from './components/AddBabyModal'
import DashboardCustomizer from './components/DashboardCustomizer'
import ReportModal from './components/ReportModal'
import GrowthChart from './components/GrowthChart'
import MilestoneTracker from './components/MilestoneTracker'
import PhotoTimeline from './components/PhotoTimeline'
import PhotoGallery from './components/PhotoGallery'
import CollageGenerator from './components/CollageGenerator'
import FloatingVoiceButton from './components/FloatingVoiceButton'
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  loadNotificationSettings,
  saveNotificationSettings,
  scheduleFeedingReminder,
  scheduleDiaperReminder,
  scheduleBedtimeReminder,
  showNotification
} from './utils/notifications'
import { exportMemoryBook } from './utils/memoryBookExport'
import { supabase } from './lib/supabaseClient'
import { Analytics as VercelAnalytics } from '@vercel/analytics/react'

// Utility function to generate unique IDs
const generateId = () => `baby_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

function App() {
  // ============================================
  // STATE MANAGEMENT
  // ============================================

  // Multi-baby support
  const [babies, setBabies] = useState(() => {
    const saved = localStorage.getItem('babies')
    if (saved) {
      const parsedBabies = JSON.parse(saved)
      // Migration: Add pinnedActivities to babies that don't have it
      // Also migrate 'weight' to 'growth' if present
      return parsedBabies.map(baby => {
        const pinnedActivities = baby.pinnedActivities || ['feeding', 'diaper', 'pumping', 'sleep']
        const migratedPinned = pinnedActivities.map(activity =>
          activity === 'weight' ? 'growth' : activity
        )
        // Ensure healthData structure is complete and remove old separate medications array
        const healthData = baby.healthData || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] }
        const milestoneData = baby.milestoneData || { completed: {}, notes: {}, customMilestones: [] }
        return {
          ...baby,
          pinnedActivities: migratedPinned,
          healthData,
          milestoneData,
          medications: undefined // Remove old separate medications array
        }
      })
    }
    // Migration: Check for legacy single-baby data
    const legacyName = localStorage.getItem('babyName')
    const legacyBirthDate = localStorage.getItem('babyBirthDate')
    const legacyActivities = localStorage.getItem('babyActivities')
    const legacyHealth = localStorage.getItem('babyHealth')
    const legacyImage = localStorage.getItem('babyImage')

    if (legacyName) {
      // Migrate legacy data to new multi-baby structure
      const babyId = generateId()
      return [{
        id: babyId,
        name: legacyName,
        birthDate: legacyBirthDate || '',
        photoUrl: legacyImage || '',
        activities: legacyActivities ? JSON.parse(legacyActivities) : [],
        healthData: legacyHealth ? JSON.parse(legacyHealth) : { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
        milestoneData: { completed: {}, notes: {}, customMilestones: [] },
        pinnedActivities: ['feeding', 'diaper', 'pumping', 'sleep']
      }]
    }
    return []
  })

  const [activeBabyId, setActiveBabyId] = useState(() => {
    const saved = localStorage.getItem('activeBabyId')
    return saved || null
  })

  // Get active baby and its data
  const activeBaby = babies.find(b => b.id === activeBabyId) || babies[0]
  const activities = activeBaby?.activities || []
  const babyName = activeBaby?.name || ''
  const babyBirthDate = activeBaby?.birthDate || ''
  const healthData = activeBaby?.healthData || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] }
  const milestoneData = activeBaby?.milestoneData || { completed: {}, notes: {}, customMilestones: [] }

  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])  // Currently selected date for viewing/adding activities
  const [showForm, setShowForm] = useState(false)  // Toggle for activity form visibility
  const [preSelectedActivityType, setPreSelectedActivityType] = useState(null)  // Pre-selected activity type when clicking stat cards
  const [showAddBabyModal, setShowAddBabyModal] = useState(false)  // Add baby modal visibility
  const [isSetupMode, setIsSetupMode] = useState(() => {
    return babies.length === 0  // Setup mode if no babies exist
  })  // First-time user setup screen

  // UI state
  const [currentPage, setCurrentPage] = useState('home')  // Current page: 'home' or 'analytics'
  const [showSettings, setShowSettings] = useState(false)  // Settings modal visibility
  const [showDashboardCustomizer, setShowDashboardCustomizer] = useState(false)  // Dashboard customizer modal visibility
  const [showReport, setShowReport] = useState(false)  // Report modal visibility
  const [theme, setTheme] = useState('light')  // Theme preference: 'light', 'dark', 'pastel', 'ocean'
  const [editingActivity, setEditingActivity] = useState(null)  // Activity being edited

  // Photo feature state
  const [selectedPhoto, setSelectedPhoto] = useState(null)  // Photo for gallery view
  const [showPhotoGallery, setShowPhotoGallery] = useState(false)  // Photo gallery modal visibility
  const [showCollageGenerator, setShowCollageGenerator] = useState(false)  // Collage generator modal visibility
  const [collagePhotos, setCollagePhotos] = useState([])  // Photos for collage
  const [collageMonth, setCollageMonth] = useState('')  // Month for collage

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
  const [notificationSettings, setNotificationSettings] = useState(DEFAULT_NOTIFICATION_SETTINGS)

  // Notification timers
  const notificationTimersRef = useRef({
    feeding: null,
    diaper: null,
    bedtime: null,
  })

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

    // Load notification settings
    const loadedSettings = loadNotificationSettings()
    setNotificationSettings(loadedSettings)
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

        // Load multi-baby data or migrate legacy data
        if (saved.babies && Array.isArray(saved.babies)) {
          setBabies(saved.babies)
          setActiveBabyId(saved.activeBabyId || saved.babies[0]?.id || null)
        } else if (saved.babyName) {
          // Migrate legacy single-baby data from Supabase
          const babyId = generateId()
          setBabies([{
            id: babyId,
            name: saved.babyName,
            birthDate: saved.babyBirthDate || '',
            photoUrl: saved.babyImage || '',
            activities: saved.activities || [],
            healthData: saved.healthData || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] }
          }])
          setActiveBabyId(babyId)
        }

        setTheme(saved.theme || 'light')
        setVolumeUnit(saved.volumeUnit || 'oz')
        setTemperatureUnit(saved.temperatureUnit || 'F')
        setWeightUnit(saved.weightUnit || 'lbs')
        setEnableNotifications(Boolean(saved.enableNotifications))
        setIsSetupMode((!saved.babies || saved.babies.length === 0) && !saved.babyName)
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
      babies,
      activeBabyId,
      theme,
      volumeUnit,
      temperatureUnit,
      weightUnit,
      enableNotifications,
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
    babies,
    activeBabyId,
    theme,
    volumeUnit,
    temperatureUnit,
    weightUnit,
    enableNotifications,
    dataLoaded,
    session?.user?.id,
  ])

  // ============================================
  // PERSISTENCE - Save to localStorage on change
  // ============================================

  // Save babies array
  useEffect(() => {
    localStorage.setItem('babies', JSON.stringify(babies))
  }, [babies])

  // Save active baby ID
  useEffect(() => {
    if (activeBabyId) {
      localStorage.setItem('activeBabyId', activeBabyId)
    }
  }, [activeBabyId])

  // Save volume unit preference
  useEffect(() => {
    localStorage.setItem('volumeUnit', volumeUnit)
  }, [volumeUnit])

  // Save theme and apply CSS variables for styling
  useEffect(() => {
    localStorage.setItem('theme', theme)
    applyTheme(theme)
  }, [theme])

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

  // Save notification settings
  useEffect(() => {
    saveNotificationSettings(notificationSettings)
  }, [notificationSettings])

  // Schedule notification reminders
  useEffect(() => {
    // Clear existing timers
    Object.values(notificationTimersRef.current).forEach(timer => {
      if (timer) clearTimeout(timer)
    })

    if (!enableNotifications || !notificationSettings.enabled) {
      return
    }

    const currentBaby = babies.find(b => b.id === activeBabyId)
    if (!currentBaby) return

    const babyActivities = activities[activeBabyId] || []

    // Schedule feeding reminder
    if (notificationSettings.feeding.enabled) {
      const lastFeeding = babyActivities
        .filter(a => a.type === 'feeding')
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0]

      if (lastFeeding) {
        notificationTimersRef.current.feeding = scheduleFeedingReminder(
          lastFeeding,
          notificationSettings,
          () => {
            console.log('Feeding reminder triggered')
          }
        )
      }
    }

    // Schedule diaper reminder
    if (notificationSettings.diaper.enabled) {
      const lastDiaper = babyActivities
        .filter(a => a.type === 'diaper')
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0]

      if (lastDiaper) {
        notificationTimersRef.current.diaper = scheduleDiaperReminder(
          lastDiaper,
          notificationSettings,
          () => {
            console.log('Diaper reminder triggered')
          }
        )
      }
    }

    // Schedule bedtime reminder
    if (notificationSettings.sleep.enabled && notificationSettings.sleep.bedtimeReminder) {
      notificationTimersRef.current.bedtime = scheduleBedtimeReminder(
        notificationSettings,
        () => {
          console.log('Bedtime reminder triggered')
        }
      )
    }

    return () => {
      // Cleanup on unmount
      Object.values(notificationTimersRef.current).forEach(timer => {
        if (timer) clearTimeout(timer)
      })
    }
  }, [enableNotifications, notificationSettings, activities, activeBabyId, babies])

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
    if (!activeBaby) return

    // If editing, update existing activity
    if (editingActivity) {
      setBabies(babies.map(baby =>
        baby.id === activeBabyId
          ? {
            ...baby,
            activities: baby.activities.map(act =>
              act.id === editingActivity.id
                ? {
                  ...editingActivity,
                  ...activity,
                  id: editingActivity.id,  // Keep the original ID
                  timestamp: editingActivity.timestamp  // Keep original timestamp
                }
                : act
            )
          }
          : baby
      ))
      setEditingActivity(null)
    } else {
      // Add new activity
      const newActivity = {
        id: Date.now(),  // Unique ID based on current timestamp
        ...activity,
        date: activity.date || selectedDate,
        timestamp: new Date().toISOString(),
      }

      // Update the active baby's activities
      setBabies(babies.map(baby =>
        baby.id === activeBabyId
          ? { ...baby, activities: [newActivity, ...baby.activities] }
          : baby
      ))
    }
    setShowForm(false)
  }

  /**
   * Handle voice command from floating button
   * @param {Object} parsed - Parsed voice command
   */
  const handleVoiceCommand = (parsed) => {
    if (!parsed.activityType) return

    // Build activity object from parsed command
    const activity = {
      type: parsed.activityType,
      date: selectedDate,
      time: parsed.time || new Date().toTimeString().slice(0, 5),
    }

    // Add activity-specific fields
    if (parsed.amount) {
      activity.amount = parsed.amount
    }
    if (parsed.duration) {
      activity.duration = parsed.duration
    }
    if (parsed.diaperType) {
      activity.diaperType = parsed.diaperType
    }
    if (parsed.mood) {
      activity.mood = parsed.mood
    }
    if (parsed.temperature) {
      activity.temperature = parsed.temperature
    }
    if (parsed.notes) {
      activity.notes = parsed.notes
    }

    // Add the activity
    handleAddActivity(activity)

    // Show success notification
    showNotification('Activity Added', `${parsed.activityType} logged via voice command`)
  }

  /**
   * Update an existing activity
   * @param {Object} activity - Updated activity object
   */
  const handleUpdateActivity = (activity) => {
    handleAddActivity(activity)
  }

  /**
   * Set up form for editing an activity
   * @param {Object} activity - Activity to edit
   */
  const handleEditActivity = (activity) => {
    setEditingActivity(activity)
    setPreSelectedActivityType(activity.type)
    setShowForm(true)
  }

  /**
   * Remove an activity by its ID
   * @param {number} id - Activity ID to delete
   */
  const handleDeleteActivity = (id) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, activities: baby.activities.filter(activity => activity.id !== id) }
        : baby
    ))
  }

  /**
   * Add a new medication for the active baby
   * @param {Object} medication - Medication object with name and defaultAmount
   */
  const handleAddMedication = (medication) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? {
          ...baby,
          healthData: {
            ...baby.healthData,
            medications: [...(baby.healthData?.medications || []), medication]
          }
        }
        : baby
    ))
  }

  /**
   * Complete setup process and create first baby
   * @param {string} name - Baby's name
   * @param {string} birthDate - Baby's birth date
   * @param {string} photoUrl - Baby's profile photo (optional)
   */
  const handleSetupComplete = (name, birthDate, gender = 'boy', photoUrl = '') => {
    const babyId = generateId()
    const newBaby = {
      id: babyId,
      name: name,
      birthDate: birthDate || '',
      gender: gender || 'boy',
      photoUrl: photoUrl || '',
      activities: [],
      healthData: { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
      milestoneData: { completed: {}, notes: {}, customMilestones: [] },
      pinnedActivities: ['feeding', 'diaper', 'pumping', 'sleep']
    }

    setBabies([newBaby])
    setActiveBabyId(babyId)
    setIsSetupMode(false)
  }

  /**
   * Add a new baby profile
   * @param {string} name - Baby's name
   * @param {string} birthDate - Baby's birth date (optional)
   * @param {string} photoUrl - Baby's profile photo (optional)
   */
  const handleAddBaby = (name, birthDate = '', photoUrl = '') => {
    const babyId = generateId()
    const newBaby = {
      id: babyId,
      name: name,
      birthDate: birthDate,
      photoUrl: photoUrl || '',
      activities: [],
      healthData: { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
      milestoneData: { completed: {}, notes: {}, customMilestones: [] },
      pinnedActivities: ['feeding', 'diaper', 'pumping', 'sleep']
    }

    setBabies([...babies, newBaby])
    setActiveBabyId(babyId)
  }

  /**
   * Open add baby modal
   */
  const handleOpenAddBaby = () => {
    setShowAddBabyModal(true)
  }

  /**
   * Switch to a different baby
   * @param {string} babyId - ID of baby to switch to
   */
  const handleSelectBaby = (babyId) => {
    setActiveBabyId(babyId)
  }

  /**
   * Update baby profile information
   * @param {string} name - Updated baby name
   * @param {string} birthDate - Updated birth date
   * @param {string} gender - Baby's gender (boy/girl)
   */
  const handleUpdateBabyProfile = (name, birthDate, gender) => {
    if (!activeBaby) return

    const updates = { name: name, birthDate: birthDate }
    if (gender !== undefined) {
      updates.gender = gender
    }

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, ...updates }
        : baby
    ))
  }

  /**
   * Update baby photo
   * @param {string} photoUrl - Updated photo URL (base64)
   */
  const handleUpdateBabyPhoto = (photoUrl) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, photoUrl: photoUrl || '' }
        : baby
    ))
  }

  /**
   * Update milestone data for active baby
   * @param {Object} milestoneData - Updated milestone data
   */
  const handleUpdateMilestones = (milestoneData) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, milestoneData }
        : baby
    ))
  }

  const handleUpdateHealthData = (newHealthData) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, healthData: newHealthData }
        : baby
    ))
  }

  const handleUpdatePinnedActivities = (pinnedActivities) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, pinnedActivities: pinnedActivities }
        : baby
    ))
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

  // Render analytics page with new navigation
  const renderAnalyticsPage = () => (
    <div className="page-content">
      <Analytics
        activities={activities}
        volumeUnit={volumeUnit}
        onNavigateGrowth={() => setCurrentPage('growth')}
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
      />
    </div>
  )

  // Render growth chart page with new navigation
  const renderGrowthPage = () => (
    <div className="page-content">
      <GrowthChart
        activities={activities}
        birthDate={babyBirthDate}
        gender={activeBaby?.gender || 'boy'}
        weightUnit={weightUnit}
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
      />
    </div>
  )

  // Render milestone tracker page with new navigation
  const renderMilestonesPage = () => (
    <div className="page-content">
      <PageHeader
        title="Milestone Tracker"
        subtitle="Track your baby's developmental milestones"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
      />
      <div className="page-body">
        <MilestoneTracker
          milestoneData={milestoneData}
          onUpdateMilestones={handleUpdateMilestones}
          babyBirthDate={babyBirthDate}
          babyName={babyName}
        />
      </div>
    </div>
  )

  // Render health tracker page with new navigation
  const renderHealthPage = () => (
    <div className="page-content">
      <PageHeader
        title="Health & Medical"
        subtitle="Track medications, symptoms, and health records"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
      />
      <div className="page-body">
        <HealthTracker
          healthData={healthData}
          onUpdateHealth={handleUpdateHealthData}
          activities={activities}
          babyName={babyName}
          babyBirthDate={babyBirthDate}
          babyGender={activeBaby?.gender || 'male'}
          milestoneData={milestoneData}
          volumeUnit={volumeUnit}
          weightUnit={weightUnit}
        />
      </div>
    </div>
  )

  // Render photos page with timeline
  const renderPhotosPage = () => (
    <div className="page-content">
      <PageHeader
        title="Photo Timeline & Memories"
        subtitle="Capture and cherish precious moments"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
      />
      <div className="page-body">
        <PhotoTimeline
          activities={activities}
          onPhotoClick={handlePhotoClick}
          onGenerateCollage={handleGenerateCollage}
        />

        <div className="memory-book-section" style={{ marginTop: '32px', textAlign: 'center' }}>
          <button
            className="btn-memory-book"
            onClick={handleExportMemoryBook}
            style={{
              padding: '16px 32px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '700',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
              transition: 'all 0.3s ease'
            }}
          >
            📖 Export Memory Book
          </button>
        </div>
      </div>
    </div>
  )

  // Photo handlers
  const handlePhotoClick = (photo) => {
    // Get all photos from activities for gallery navigation
    const allPhotos = []
    activities.forEach(activity => {
      if (activity.photos && activity.photos.length > 0) {
        activity.photos.forEach(p => {
          allPhotos.push({
            ...p,
            activityId: activity.id,
            activityType: activity.type,
            activityDate: activity.date,
            activityTime: activity.time,
            milestone: activity.milestone,
            notes: activity.notes,
            otherActivityType: activity.otherActivityType
          })
        })
      }
    })

    setSelectedPhoto({ ...photo, allPhotos })
    setShowPhotoGallery(true)
  }

  const handleGenerateCollage = (photos, month) => {
    setCollagePhotos(photos)
    setCollageMonth(month)
    setShowCollageGenerator(true)
  }

  const handleExportMemoryBook = () => {
    // Get all photos from activities
    const allPhotos = []
    activities.forEach(activity => {
      if (activity.photos && activity.photos.length > 0) {
        activity.photos.forEach(photo => {
          allPhotos.push({
            ...photo,
            activityDate: activity.date,
            activityTime: activity.time,
            milestone: activity.milestone
          })
        })
      }
    })

    // Get date range (earliest to latest activity)
    const dates = activities.map(a => a.date).sort()
    const dateRange = {
      start: dates[0] || selectedDate,
      end: dates[dates.length - 1] || selectedDate
    }

    const babyProfile = {
      name: babyName,
      birthDate: babyBirthDate,
      photoUrl: activeBaby?.photoUrl
    }

    exportMemoryBook(activities, allPhotos, babyProfile, dateRange)
  }

  // ============================================
  // MAIN APP RENDER
  // ============================================


  // ============================================
  // MAIN APP RENDER
  // ============================================

  // Render the current page based on currentPage state
  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'analytics':
        return renderAnalyticsPage()
      case 'milestones':
        return renderMilestonesPage()
      case 'growth':
        return renderGrowthPage()
      case 'health':
        return renderHealthPage()
      case 'photos':
        return renderPhotosPage()
      default: // 'home'
        return (
          <div className="page-content">
            <PageHeader
              title="Dashboard"
              subtitle={`Track ${babyName}'s activities`}
              babies={babies}
              activeBabyId={activeBabyId}
              onSelectBaby={handleSelectBaby}
              onAddBaby={handleOpenAddBaby}
            />
            <main className="app-main">
              <div className="container">
                <div className="header-section">
                  <BabyProfile
                    babyName={babyName}
                    babyBirthDate={babyBirthDate}
                    babyPhotoUrl={activeBaby?.photoUrl || ''}
                    onImageUpdate={handleUpdateBabyPhoto}
                  />
                  <Dashboard
                    activities={activities}
                    selectedDate={selectedDate}
                    babyName={babyName}
                    babyBirthDate={babyBirthDate}
                    babyGender={activeBaby?.gender || 'boy'}
                    volumeUnit={volumeUnit}
                    weightUnit={weightUnit}
                    pinnedActivities={activeBaby?.pinnedActivities || ['feeding', 'diaper', 'pumping', 'sleep']}
                    onCardClick={(type) => {
                      setPreSelectedActivityType(type)
                      setShowForm(true)
                    }}
                    onCustomize={() => setShowDashboardCustomizer(true)}
                    onOpenReport={() => setShowReport(true)}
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
                  weightUnit={weightUnit}
                  onWeightUnitChange={setWeightUnit}
                  medications={healthData?.medications || []}
                  onAddMedication={handleAddMedication}
                  preSelectedType={preSelectedActivityType}
                  editingActivity={editingActivity}
                />}

                <ActivityHistory
                  activities={activities}
                  selectedDate={selectedDate}
                  onDeleteActivity={handleDeleteActivity}
                  onEditActivity={handleEditActivity}
                  volumeUnit={volumeUnit}
                  weightUnit={weightUnit}
                />
              </div>
            </main>
          </div>
        )
    }
  }

  return (
    <div className="app app-with-nav">
      <Navigation
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        onSettings={() => setShowSettings(true)}
        onLogout={handleSignOut}
      />

      <div className="app-content">
        {renderCurrentPage()}
      </div>

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        babyName={babyName}
        babyGender={activeBaby?.gender || 'boy'}
        onBabyNameChange={(name) => handleUpdateBabyProfile(name, babyBirthDate, activeBaby?.gender)}
        theme={theme}
        onThemeChange={setTheme}
        volumeUnit={volumeUnit}
        onVolumeUnitChange={setVolumeUnit}
        babyBirthDate={babyBirthDate}
        onBabyBirthDateChange={(birthDate) => handleUpdateBabyProfile(babyName, birthDate, activeBaby?.gender)}
        onBabyGenderChange={(gender) => handleUpdateBabyProfile(babyName, babyBirthDate, gender)}
        temperatureUnit={temperatureUnit}
        onTemperatureUnitChange={setTemperatureUnit}
        weightUnit={weightUnit}
        onWeightUnitChange={setWeightUnit}
        enableNotifications={enableNotifications}
        onNotificationsChange={setEnableNotifications}
        notificationSettings={notificationSettings}
        onNotificationSettingsChange={setNotificationSettings}
      />

      <AddBabyModal
        isOpen={showAddBabyModal}
        onClose={() => setShowAddBabyModal(false)}
        onAddBaby={handleAddBaby}
      />

      {showDashboardCustomizer && (
        <DashboardCustomizer
          pinnedActivities={activeBaby?.pinnedActivities || ['feeding', 'diaper', 'pumping', 'sleep']}
          onSave={handleUpdatePinnedActivities}
          onClose={() => setShowDashboardCustomizer(false)}
        />
      )}

      {showReport && (
        <ReportModal
          activities={activities}
          babyName={babyName}
          onClose={() => setShowReport(false)}
          volumeUnit={volumeUnit}
          weightUnit={weightUnit}
        />
      )}

      {showPhotoGallery && selectedPhoto && (
        <PhotoGallery
          photo={selectedPhoto}
          allPhotos={selectedPhoto.allPhotos || []}
          onClose={() => setShowPhotoGallery(false)}
          onDelete={(photo) => {
            // Handle photo deletion
            const updatedActivities = activities.map(activity => {
              if (activity.photos && activity.photos.length > 0) {
                return {
                  ...activity,
                  photos: activity.photos.filter(p => p.id !== photo.id)
                }
              }
              return activity
            })
            handleUpdateActivities(updatedActivities)
            setShowPhotoGallery(false)
          }}
        />
      )}

      {showCollageGenerator && (
        <CollageGenerator
          photos={collagePhotos}
          selectedMonth={collageMonth}
          onClose={() => setShowCollageGenerator(false)}
          babyName={babyName}
        />
      )}

      {/* Floating Voice Command Button */}
      <FloatingVoiceButton onVoiceCommand={handleVoiceCommand} />

      <VercelAnalytics />
    </div>
  )
}

function SetupForm({ onComplete }) {
  const [name, setName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [gender, setGender] = useState('boy')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (name.trim()) {
      onComplete(name.trim(), birthDate, gender)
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
      <div className="input-group">
        <label>Sex</label>
        <div className="gender-options">
          <label className={`gender-option ${gender === 'boy' ? 'selected' : ''}`}>
            <input
              type="radio"
              name="gender"
              value="boy"
              checked={gender === 'boy'}
              onChange={(e) => setGender(e.target.value)}
            />
            <span className="gender-icon">👦</span>
            <span>Boy</span>
          </label>
          <label className={`gender-option ${gender === 'girl' ? 'selected' : ''}`}>
            <input
              type="radio"
              name="gender"
              value="girl"
              checked={gender === 'girl'}
              onChange={(e) => setGender(e.target.value)}
            />
            <span className="gender-icon">👧</span>
            <span>Girl</span>
          </label>
        </div>
      </div>
      <button type="submit" className="btn btn-primary">Get Started</button>
    </form>
  )
}

export default App
