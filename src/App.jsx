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
import { getTodayString } from './utils/dateTime'
import { supabase } from './lib/supabaseClient'
import { Analytics as VercelAnalytics } from '@vercel/analytics/react'
import PremiumModal from './components/PremiumModal'
import HealthInsights from './components/HealthInsights'
import SleepPredictor from './components/SleepPredictor'
import { getSubscriptionTier, isPremium, canAddBaby, canAddPhoto, getFeatureLimit } from './utils/subscriptionUtils'
import SyncStatus from './components/SyncStatus'
import CaregiverManagement from './components/CaregiverManagement'
import { getCurrentCaregiver } from './utils/caregiverUtils'
import { initializeStorageBucket } from './utils/storageService'
import {
  SYNC_STATUS,
  initializeSync,
  subscribeToActivities,
  subscribeToBabies,
  fullSync,
  unsubscribe,
  startAutoSync,
  fetchActivitiesFromCloud,
  fetchBabiesFromCloud,
  syncActivitiesToCloud,
  syncBabiesToCloud,
  deleteActivityFromCloud,
  deleteAllActivitiesForBaby
} from './utils/cloudSync'
import {
  fetchBabiesWithCaregiverAccess,
  fetchActivitiesWithCaregiverAccess
} from './utils/caregiverAccess'

// Utility function to generate unique IDs
const generateId = () => `baby_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

// Helper function to ensure babies are always sorted by creation date
const sortBabiesByCreation = (babiesArray) => {
  return [...babiesArray].sort((a, b) => {
    const dateA = new Date(a.created_at || 0)
    const dateB = new Date(b.created_at || 0)
    return dateA - dateB
  })
}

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
      const migratedBabies = parsedBabies.map(baby => {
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
      return sortBabiesByCreation(migratedBabies)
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

  const [selectedDate, setSelectedDate] = useState(getTodayString())  // Currently selected date for viewing/adding activities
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
  const [showPremiumModal, setShowPremiumModal] = useState(false)  // Premium upgrade modal visibility
  const [showCaregiverManagement, setShowCaregiverManagement] = useState(false)  // Caregiver management modal
  const [theme, setTheme] = useState('light')  // Theme preference: 'light', 'dark', 'pastel', 'ocean'
  const [editingActivity, setEditingActivity] = useState(null)  // Activity being edited

  // Caregiver state
  const [currentCaregiver, setCurrentCaregiver] = useState(null)  // Current caregiver info

  // Subscription state
  const [subscriptionTier, setSubscriptionTierState] = useState(() => getSubscriptionTier())
  const isUserPremium = isPremium()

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

  // Cloud sync state
  const [syncStatus, setSyncStatus] = useState(SYNC_STATUS.SYNCED)
  const [activitiesSubscription, setActivitiesSubscription] = useState(null)
  const [babiesSubscription, setBabiesSubscription] = useState(null)
  const lastLocalChangeRef = useRef(Date.now())
  const isSyncingRef = useRef(false)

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

    // Initialize storage bucket on mount
    initializeStorageBucket().then((result) => {
      if (!result.success) {
        console.warn('Failed to initialize storage bucket:', result.error)
      }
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
      setSyncStatus(SYNC_STATUS.SYNCING)

      try {
        // Try loading from new tables with caregiver access
        const babiesResult = await fetchBabiesWithCaregiverAccess(session.user.id)

        if (babiesResult.success && babiesResult.data?.length > 0) {
          // Load from new tables
          const cloudBabies = babiesResult.data
          const babyIds = cloudBabies.map(b => b.id)

          // Fetch activities for all accessible babies
          const activitiesResult = await fetchActivitiesWithCaregiverAccess(session.user.id, babyIds)
          const cloudActivities = activitiesResult.data || []

          // Group activities by baby_id
          const activitiesByBaby = cloudActivities.reduce((acc, activity) => {
            if (!acc[activity.baby_id]) acc[activity.baby_id] = []
            acc[activity.baby_id].push(activity)
            return acc
          }, {})

          // Merge activities into babies
          const babiesWithActivities = cloudBabies.map(baby => ({
            id: baby.id,
            name: baby.name,
            birthDate: baby.birth_date || '',
            gender: baby.gender || '',
            photoUrl: baby.photo_url || '',
            pinnedActivities: baby.pinned_activities || ['feeding', 'diaper', 'pumping', 'sleep'],
            healthData: baby.health_data || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
            milestoneData: baby.milestone_data || { completed: {}, notes: {}, customMilestones: [] },
            activities: activitiesByBaby[baby.id] || []
          }))

          setBabies(sortBabiesByCreation(babiesWithActivities))
          setActiveBabyId(babiesWithActivities[0]?.id || null)
          setSyncStatus(SYNC_STATUS.SYNCED)
        } else {
          // Fallback: Try migrating from old user_data table
          const { data, error } = await supabase
            .from('user_data')
            .select('data')
            .eq('user_id', session.user.id)
            .maybeSingle()

          if (!error && data?.data) {
            const saved = data.data
            let migratedBabies = []

            // Migrate from old structure
            if (saved.babies && Array.isArray(saved.babies)) {
              migratedBabies = saved.babies
            } else if (saved.babyName) {
              // Legacy single-baby data
              const babyId = generateId()
              migratedBabies = [{
                id: babyId,
                name: saved.babyName,
                birthDate: saved.babyBirthDate || '',
                photoUrl: saved.babyImage || '',
                activities: saved.activities || [],
                healthData: saved.healthData || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
                milestoneData: { completed: {}, notes: {}, customMilestones: [] },
                pinnedActivities: ['feeding', 'diaper', 'pumping', 'sleep']
              }]
            }

            if (migratedBabies.length > 0) {
              setBabies(sortBabiesByCreation(migratedBabies))
              setActiveBabyId(saved.activeBabyId || migratedBabies[0]?.id || null)

              // Migrate data to new tables
              console.log('Migrating data to new table structure...')
              await syncBabiesToCloud(session.user.id, migratedBabies)
              const allActivities = migratedBabies.flatMap(baby =>
                (baby.activities || []).map(activity => ({
                  ...activity,
                  baby_id: baby.id
                }))
              )
              if (allActivities.length > 0) {
                await syncActivitiesToCloud(session.user.id, allActivities)
              }
              console.log('Migration complete!')
            }

            setTheme(saved.theme || 'light')
            setVolumeUnit(saved.volumeUnit || 'oz')
            setTemperatureUnit(saved.temperatureUnit || 'F')
            setWeightUnit(saved.weightUnit || 'lbs')
            setEnableNotifications(Boolean(saved.enableNotifications))
            setIsSetupMode(migratedBabies.length === 0)
            setSyncStatus(SYNC_STATUS.SYNCED)
          } else {
            // No data found anywhere - new user
            setSyncStatus(SYNC_STATUS.SYNCED)
          }
        }
      } catch (error) {
        console.error('Failed to load user data:', error)
        setSyncStatus(SYNC_STATUS.ERROR)
      }

      setDataLoaded(true)
    }

    loadUserData()
  }, [session?.user?.id])

  // ============================================
  // SAVE USER DATA TO SUPABASE (NEW TABLES)
  // ============================================

  useEffect(() => {
    if (!supabase || !session?.user?.id || !dataLoaded) return

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        isSyncingRef.current = true
        lastLocalChangeRef.current = Date.now() // Update timestamp at start of sync
        setSyncStatus(SYNC_STATUS.SYNCING)

        // Sync babies to cloud
        await syncBabiesToCloud(session.user.id, babies)

        // Sync all activities to cloud
        const allActivities = babies.flatMap(baby =>
          (baby.activities || []).map(activity => ({
            ...activity,
            baby_id: baby.id
          }))
        )

        console.log('Syncing activities to cloud:', allActivities.length, 'activities')
        const syncResult = await syncActivitiesToCloud(session.user.id, allActivities)

        if (!syncResult.success) {
          console.error('Sync failed:', syncResult.error)
          throw new Error(syncResult.error || 'Sync failed')
        }

        setSyncStatus(SYNC_STATUS.SYNCED)

        // Keep the sync flag and timestamp protection for a bit longer
        // to prevent refetching our own changes
        setTimeout(() => {
          isSyncingRef.current = false
        }, 5000) // 5 second cooldown after sync

        lastLocalChangeRef.current = Date.now() // Update timestamp at end of sync
      } catch (error) {
        console.error('Failed to sync data:', error)
        setSyncStatus(SYNC_STATUS.ERROR)
        isSyncingRef.current = false
      }
    }, 1000) // 1 second debounce

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [
    babies,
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

  // ============================================
  // CLOUD SYNC - Initialize sync on first load
  // ============================================

  useEffect(() => {
    if (!session?.user?.id || !dataLoaded) return

    // Cloud sync already happens in loadUserData and real-time subscriptions
    // This effect is kept for future manual sync features
  }, [session?.user?.id, dataLoaded])

  // ============================================
  // CLOUD SYNC - Real-time subscriptions (only for external changes from caregivers)
  // Optimized: Reduced data transfer by only fetching IDs, then querying for specific records
  // ============================================

  useEffect(() => {
    if (!session?.user?.id || !dataLoaded) return

    // Subscribe to activities changes
    const activitySub = subscribeToActivities((notification) => {
      // Ignore if we're currently syncing our own changes
      if (isSyncingRef.current) {
        console.log('Skipping refetch - currently syncing')
        return
      }

      // Ignore events that happen within 6 seconds of our own local changes
      const timeSinceLastChange = Date.now() - lastLocalChangeRef.current
      if (timeSinceLastChange < 6000) {
        console.log('Skipping refetch - recent local change', timeSinceLastChange, 'ms ago')
        return // Skip refetch - this is likely our own change
      }

      // This is likely a change from another user (caregiver)
      // Only refetch if it's a change we care about
      console.log('External activity change detected:', notification.eventType, notification.id)

      // Debounced refetch - only fetch data we don't already have
      setTimeout(() => {
        fetchBabiesWithCaregiverAccess(session.user.id).then(babiesResult => {
          if (babiesResult.success) {
            const babyIds = babiesResult.data.map(b => b.id)
            fetchActivitiesWithCaregiverAccess(session.user.id, babyIds).then(result => {
              if (result.success && result.data) {
                const activitiesByBaby = result.data.reduce((acc, activity) => {
                  if (!acc[activity.baby_id]) acc[activity.baby_id] = []
                  acc[activity.baby_id].push(activity)
                  return acc
                }, {})

                setBabies(prevBabies =>
                  prevBabies.map(baby => ({
                    ...baby,
                    activities: activitiesByBaby[baby.id] || []
                  }))
                )
              }
            })
          }
        })
      }, 1000) // 1 second delay to batch multiple changes
    })

    setActivitiesSubscription(activitySub)

    // Subscribe to babies changes
    const babiesSub = subscribeToBabies((notification) => {
      // Ignore if we're currently syncing our own changes
      if (isSyncingRef.current) {
        console.log('Skipping babies refetch - currently syncing')
        return
      }

      // Ignore events that happen within 6 seconds of our own local changes
      const timeSinceLastChange = Date.now() - lastLocalChangeRef.current
      if (timeSinceLastChange < 6000) {
        console.log('Skipping babies refetch - recent local change')
        return // Skip refetch - this is likely our own change
      }

      // This is likely a change from another user (caregiver)
      console.log('External baby change detected:', notification.eventType, notification.id)

      setTimeout(() => {
        fetchBabiesWithCaregiverAccess(session.user.id).then(result => {
          if (result.success && result.data) {
            const babyIds = result.data.map(b => b.id)
            fetchActivitiesWithCaregiverAccess(session.user.id, babyIds).then(actResult => {
              const cloudActivities = actResult.data || []
              const activitiesByBaby = cloudActivities.reduce((acc, activity) => {
                if (!acc[activity.baby_id]) acc[activity.baby_id] = []
                acc[activity.baby_id].push(activity)
                return acc
              }, {})

              const babiesWithActivities = result.data.map(baby => ({
                id: baby.id,
                name: baby.name,
                birthDate: baby.birth_date || '',
                gender: baby.gender || '',
                photoUrl: baby.photo_url || '',
                pinnedActivities: baby.pinned_activities || ['feeding', 'diaper', 'pumping', 'sleep'],
                healthData: baby.health_data || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
                milestoneData: baby.milestone_data || { completed: {}, notes: {}, customMilestones: [] },
                activities: activitiesByBaby[baby.id] || [],
                created_at: baby.created_at,
                updated_at: baby.updated_at
              }))

              setBabies(sortBabiesByCreation(babiesWithActivities))
            })
          }
        })
      }, 1000) // 1 second delay to batch multiple changes
    })

    setBabiesSubscription(babiesSub)

    return () => {
      if (activitySub) unsubscribe(activitySub)
      if (babiesSub) unsubscribe(babiesSub)
    }
  }, [session?.user?.id, dataLoaded])

  // Track local changes to ignore our own real-time events
  useEffect(() => {
    // Update timestamp whenever babies state changes (indicates local change)
    lastLocalChangeRef.current = Date.now()
  }, [babies])
  // ============================================
  // LOAD CURRENT CAREGIVER INFO
  // ============================================

  useEffect(() => {
    const loadCaregiver = async () => {
      if (!session?.user?.id || !activeBabyId) {
        setCurrentCaregiver(null)
        return
      }

      try {
        const caregiver = await getCurrentCaregiver(session.user.id, activeBabyId)
        setCurrentCaregiver(caregiver)
      } catch (error) {
        console.error('Error loading caregiver info:', error)
        setCurrentCaregiver(null)
      }
    }

    loadCaregiver()
  }, [session?.user?.id, activeBabyId])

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
   * Manual cloud sync trigger
   */
  const handleManualSync = async () => {
    if (!session?.user?.id) return

    try {
      setSyncStatus(SYNC_STATUS.SYNCING)

      // Sync babies
      await syncBabiesToCloud(session.user.id, babies)

      // Sync all activities
      const allActivities = babies.flatMap(baby =>
        (baby.activities || []).map(activity => ({
          ...activity,
          baby_id: baby.id
        }))
      )
      await syncActivitiesToCloud(session.user.id, allActivities)

      // Reload from cloud to get latest
      const babiesResult = await fetchBabiesWithCaregiverAccess(session.user.id)

      if (babiesResult.success) {
        const babyIds = babiesResult.data.map(b => b.id)
        const activitiesResult = await fetchActivitiesWithCaregiverAccess(session.user.id, babyIds)
        const cloudActivities = activitiesResult.data || []
        const activitiesByBaby = cloudActivities.reduce((acc, activity) => {
          if (!acc[activity.baby_id]) acc[activity.baby_id] = []
          acc[activity.baby_id].push(activity)
          return acc
        }, {})

        const babiesWithActivities = babiesResult.data.map(baby => ({
          id: baby.id,
          name: baby.name,
          birthDate: baby.birth_date || '',
          gender: baby.gender || '',
          photoUrl: baby.photo_url || '',
          pinnedActivities: baby.pinned_activities || ['feeding', 'diaper', 'pumping', 'sleep'],
          healthData: baby.health_data || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
          milestoneData: baby.milestone_data || { completed: {}, notes: {}, customMilestones: [] },
          activities: activitiesByBaby[baby.id] || []
        }))

        setBabies(babiesWithActivities)
      }

      setSyncStatus(SYNC_STATUS.SYNCED)
    } catch (error) {
      console.error('Manual sync failed:', error)
      setSyncStatus(SYNC_STATUS.ERROR)
    }
  }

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
  const handleDeleteActivity = async (id) => {
    if (!activeBaby) return

    // Delete from cloud first
    if (session?.user?.id) {
      await deleteActivityFromCloud(id)
    }

    // Update local state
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
   * @param {string} gender - Baby's gender (optional)
   * @param {string} photoUrl - Baby's profile photo (optional)
   */
  const handleAddBaby = (name, birthDate = '', gender = 'boy', photoUrl = '') => {
    const babyId = generateId()
    const now = new Date().toISOString()
    const newBaby = {
      id: babyId,
      name: name,
      birthDate: birthDate,
      gender: gender,
      photoUrl: photoUrl || '',
      activities: [],
      healthData: { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
      milestoneData: { completed: {}, notes: {}, customMilestones: [] },
      pinnedActivities: ['feeding', 'diaper', 'pumping', 'sleep'],
      created_at: now,
      updated_at: now
    }

    setBabies(sortBabiesByCreation([...babies, newBaby]))
    setActiveBabyId(babyId)
  }

  /**
   * Open add baby modal
   */
  const handleOpenAddBaby = () => {
    // Check if user can add more babies
    if (!canAddBaby(babies.length)) {
      setShowPremiumModal(true)
      return
    }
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
   * Delete a baby and all associated data
   * @param {string} babyId - ID of baby to delete
   */
  const handleDeleteBaby = async (babyId) => {
    if (!babyId) return

    const babyToDelete = babies.find(b => b.id === babyId)
    if (!babyToDelete) return

    const confirmMessage = `Are you sure you want to delete ${babyToDelete.name}? This will permanently delete all activities, health data, and milestones for this baby. This action cannot be undone.`

    if (!confirm(confirmMessage)) return

    // Delete from cloud if user is logged in
    if (session?.user?.id) {
      try {
        // Delete all caregiver relationships for this baby
        const { error: caregiversError } = await supabase
          .from('caregivers')
          .delete()
          .eq('baby_id', babyId)

        if (caregiversError) {
          console.error('Error deleting caregiver relationships:', caregiversError)
        }

        // Delete all activities for this baby
        const { error: activitiesError } = await supabase
          .from('activities')
          .delete()
          .eq('baby_id', babyId)

        if (activitiesError) {
          console.error('Error deleting activities:', activitiesError)
        }

        // Delete the baby
        const { error: babyError } = await supabase
          .from('babies')
          .delete()
          .eq('id', babyId)

        if (babyError) {
          console.error('Error deleting baby:', babyError)
          alert('Failed to delete baby from cloud. Please try again.')
          return
        }
      } catch (error) {
        console.error('Error during deletion:', error)
        alert('Failed to delete baby. Please try again.')
        return
      }
    }

    // Remove from local state
    const updatedBabies = babies.filter(b => b.id !== babyId)
    setBabies(sortBabiesByCreation(updatedBabies))

    // If deleted baby was active, switch to another baby
    if (activeBabyId === babyId) {
      if (updatedBabies.length > 0) {
        setActiveBabyId(updatedBabies[0].id)
      } else {
        // No babies left - enter setup mode
        setActiveBabyId(null)
        setIsSetupMode(true)
      }
    }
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
        isPremium={isPremium}
        onUpgrade={() => setShowPremiumModal(true)}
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
        onUpgrade={() => setShowPremiumModal(true)}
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
          isPremium={isUserPremium}
          onUpgrade={() => setShowPremiumModal(true)}
        />
      </div>
    </div>
  )

  // Render photos page with new navigation
  const renderPhotosPage = () => (
    <div className="page-content">
      <PageHeader
        title="Photo Timeline"
        subtitle="View all photos from your baby's activities"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
      />
      <div className="page-body">
        <PhotoTimeline
          activities={activities}
          onPhotoClick={(photo, allPhotos) => {
            // Handle photo click - could open PhotoGallery modal
            console.log('Photo clicked:', photo)
          }}
          onGenerateCollage={(photos) => {
            // Handle collage generation
            console.log('Generate collage with photos:', photos)
          }}
        />
      </div>
    </div>
  )

  // Render AI Health Insights page (Premium only)
  const renderAIInsightsPage = () => {
    const isUserPremium = isPremium()

    if (!isUserPremium) {
      return (
        <div className="page-content">
          <div className="premium-gate">
            <div className="premium-gate-content">
              <div className="gate-icon">🧠✨</div>
              <h2>AI Health Predictions</h2>
              <p className="gate-description">
                Unlock powerful AI-driven insights and predictions for your baby's health patterns
              </p>
              <div className="gate-features">
                <div className="gate-feature">
                  <span className="feature-icon">🔮</span>
                  <div>
                    <strong>Predictive Analytics</strong>
                    <p>Know when your baby will need feeding, diaper changes, and more</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">📊</span>
                  <div>
                    <strong>Pattern Recognition</strong>
                    <p>Identify trends in sleep, feeding, and growth patterns</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">⚠️</span>
                  <div>
                    <strong>Health Anomaly Detection</strong>
                    <p>Early alerts for potential health concerns</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">💯</span>
                  <div>
                    <strong>Overall Health Score</strong>
                    <p>Comprehensive assessment based on all activities</p>
                  </div>
                </div>
              </div>
              <button
                className="btn-premium-upgrade"
                onClick={() => setShowPremiumModal(true)}
              >
                <span className="upgrade-icon">✨</span>
                Upgrade to Premium
              </button>
              <p className="gate-note">Join thousands of parents using AI to better care for their babies</p>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="page-content">
        <HealthInsights
          selectedBaby={activeBaby}
          activities={activities}
        />
      </div>
    )
  }

  // Render Sleep Predictor page (Premium only)
  const renderSleepPredictorPage = () => {
    const isUserPremium = isPremium()

    if (!isUserPremium) {
      return (
        <div className="page-content">
          <div className="premium-gate">
            <div className="premium-gate-content">
              <div className="gate-icon">😴🧠</div>
              <h2>Smart Sleep Predictions</h2>
              <p className="gate-description">
                AI-powered sleep schedule optimization with predictive notifications and wake window tracking
              </p>
              <div className="gate-features">
                <div className="gate-feature">
                  <span className="feature-icon">⏰</span>
                  <div>
                    <strong>Predictive Sleep Schedule</strong>
                    <p>Predict next nap and bedtime based on patterns and wake windows</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">🔔</span>
                  <div>
                    <strong>Smart Notifications</strong>
                    <p>Get alerts 15-30 minutes before predicted sleep time</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">😴</span>
                  <div>
                    <strong>Drowsy Window Alerts</strong>
                    <p>Optimize sleep success with perfect timing notifications</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">📊</span>
                  <div>
                    <strong>Age-Appropriate Wake Windows</strong>
                    <p>Smart tracking based on baby's age and recent sleep patterns</p>
                  </div>
                </div>
              </div>
              <button
                className="btn-premium-upgrade"
                onClick={() => setShowPremiumModal(true)}
              >
                <span className="upgrade-icon">✨</span>
                Upgrade to Premium
              </button>
              <p className="gate-note">Get better sleep for both you and your baby with AI predictions</p>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="page-content">
        <SleepPredictor
          selectedBaby={activeBaby}
          activities={activities}
          notificationSettings={notificationSettings}
          onUpdateNotifications={(settings) => {
            setNotificationSettings(settings)
            saveNotificationSettings(settings)
          }}
        />
      </div>
    )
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
      case 'ai-insights':
        return renderAIInsightsPage()
      case 'sleep-predictor':
        return renderSleepPredictorPage()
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
              onUpgrade={() => setShowPremiumModal(true)}
            />
            <main className="app-main">
              <div className="container">
                <div className="header-section">
                  <BabyProfile
                    babyName={babyName}
                    babyBirthDate={babyBirthDate}
                    babyPhotoUrl={activeBaby?.photoUrl || ''}
                    onImageUpdate={handleUpdateBabyPhoto}
                    babyId={activeBabyId}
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
                    onPinnedActivitiesChange={(newOrder) => {
                      const updatedBabies = babies.map(baby =>
                        baby.id === activeBabyId
                          ? { ...baby, pinnedActivities: newOrder }
                          : baby
                      )
                      setBabies(updatedBabies)
                      localStorage.setItem('babies', JSON.stringify(updatedBabies))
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
                  activities={activities}
                  onUpgrade={() => setShowPremiumModal(true)}
                  currentCaregiverName={currentCaregiver?.name || null}
                  activeBabyId={activeBabyId}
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
        onUpgrade={() => setShowPremiumModal(true)}
      />

      {isUserPremium && session?.user?.id && (
        <SyncStatus
          status={syncStatus}
          onManualSync={handleManualSync}
        />
      )}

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
        onUpgrade={() => {
          setShowSettings(false)
          setShowPremiumModal(true)
        }}
        onManageCaregivers={() => {
          setShowSettings(false)
          setShowCaregiverManagement(true)
        }}
        onDeleteBaby={() => {
          handleDeleteBaby(activeBabyId)
          setShowSettings(false)
        }}
        canDeleteBaby={babies.length > 1}
        onLoadTestData={(testActivities) => {
          setBabies(babies.map(baby =>
            baby.id === activeBabyId
              ? {
                ...baby,
                activities: [...testActivities, ...(baby.activities || [])].sort((a, b) =>
                  new Date(b.timestamp) - new Date(a.timestamp)
                )
              }
              : baby
          ))
        }}
        onClearAllActivities={() => {
          // Delete from database first
          if (session?.user?.id) {
            deleteAllActivitiesForBaby(activeBabyId)
          }
          // Then clear from local state
          setBabies(babies.map(baby =>
            baby.id === activeBabyId
              ? { ...baby, activities: [] }
              : baby
          ))
        }}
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
          isPremium={isUserPremium}
          onUpgrade={() => setShowPremiumModal(true)}
        />
      )}

      {showPremiumModal && (
        <PremiumModal
          onClose={() => setShowPremiumModal(false)}
          onUpgrade={(plan) => {
            setSubscriptionTierState(getSubscriptionTier())
            // Refresh the page to apply premium features
            window.location.reload()
          }}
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
            setBabies(babies.map(baby =>
              baby.id === activeBabyId ? { ...baby, activities: updatedActivities } : baby
            ))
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

      {showCaregiverManagement && (
        <CaregiverManagement
          babyId={activeBabyId}
          babyName={babyName}
          currentUserPermission={currentCaregiver?.permission || 'admin'}
          onClose={() => setShowCaregiverManagement(false)}
          isPremium={isUserPremium}
          onUpgrade={() => {
            setShowCaregiverManagement(false)
            setShowPremiumModal(true)
          }}
        />
      )}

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
