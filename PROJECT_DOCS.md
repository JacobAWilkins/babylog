/**
 * BABY TRACKER - PROJECT DOCUMENTATION
 * =====================================
 * 
 * A professional React.js application for tracking baby activities,
 * including feeding, diaper changes, sleep, and more.
 * 
 * -------------------------------------------
 * PROJECT STRUCTURE
 * -------------------------------------------
 * 
 * src/
 * ├── App.jsx                 # Root component with state management
 * ├── App.css                 # Global styles with CSS variables for theming
 * ├── main.jsx                # React entry point
 * ├── index.css               # Base styles
 * │
 * ├── components/
 * │   ├── ActivityForm.jsx    # Form for logging new activities
 * │   ├── ActivityForm.css    # Activity form styles
 * │   ├── ActivityHistory.jsx # List of logged activities for selected date
 * │   ├── ActivityHistory.css # Activity history styles
 * │   ├── Dashboard.jsx       # Daily summary statistics
 * │   ├── Dashboard.css       # Dashboard card styles
 * │   ├── BabyProfile.jsx     # Baby info, photo, age, birth date
 * │   ├── BabyProfile.css     # Profile card styles
 * │   ├── Analytics.jsx       # Charts and data visualization
 * │   ├── Analytics.css       # Analytics page styles
 * │   ├── SettingsModal.jsx   # Settings UI with all preferences
 * │   └── SettingsModal.css   # Settings modal styles
 * │
 * └── utils/
 *     └── analytics.js        # Utility functions for data processing
 * 
 * -------------------------------------------
 * KEY FEATURES
 * -------------------------------------------
 * 
 * 1. ACTIVITY TRACKING
 *    - Feeding (bottle): Track amount in ml or oz
 *    - Breastfeeding: Track duration
 *    - Pumping: Track amount in ml or oz
 *    - Diaper changes: Timestamp only
 *    - Sleep: Track duration in minutes
 *    - Temperature: Track baby's temperature
 *    - Weight: Track baby's weight
 *    - Mood: Track baby's mood
 * 
 * 2. DATA VISUALIZATION
 *    - Daily dashboard with key statistics
 *    - Activity history with timestamps
 *    - Analytics page with professional charts
 *    - Weekly and monthly views
 *    - Multiple chart types (bar, line, composed)
 * 
 * 3. CUSTOMIZATION
 *    - Baby name and photo
 *    - Birth date with automatic age calculation
 *    - Volume units: ml or oz (converts internally)
 *    - Temperature units: Fahrenheit or Celsius
 *    - Weight units: Pounds or kilograms
 *    - 4 color themes: Light, Dark, Pastel, Ocean
 * 
 * 4. DATA PERSISTENCE
 *    - All data stored in browser localStorage
 *    - Export data as JSON backup
 *    - Import data from backup
 *    - No server required
 * 
 * -------------------------------------------
 * STATE MANAGEMENT (App.jsx)
 * -------------------------------------------
 * 
 * Global state variables:
 * 
 * ACTIVITIES:
 *   - activities: Array of activity objects
 *   - selectedDate: Currently viewed date (YYYY-MM-DD)
 *   - showForm: Toggle activity form visibility
 * 
 * BABY INFO:
 *   - babyName: Baby's name
 *   - babyBirthDate: Birth date (YYYY-MM-DD)
 *   - isSetupMode: First-time setup screen
 * 
 * UI STATE:
 *   - currentPage: 'home' or 'analytics'
 *   - showSettings: Settings modal visibility
 *   - theme: Color theme selection
 * 
 * PREFERENCES:
 *   - volumeUnit: 'ml' or 'oz'
 *   - temperatureUnit: 'F' or 'C'
 *   - weightUnit: 'lbs' or 'kg'
 *   - enableNotifications: Feature flag
 * 
 * All state is automatically saved to localStorage on change.
 * 
 * -------------------------------------------
 * DATA STORAGE (localStorage)
 * -------------------------------------------
 * 
 * Key-value pairs stored:
 * 
 * 'babyActivities'        - JSON array of all activities
 * 'babyName'              - String
 * 'babyBirthDate'         - Date string (YYYY-MM-DD)
 * 'babyImage'             - Base64 encoded image
 * 'theme'                 - Theme name ('light', 'dark', 'pastel', 'ocean')
 * 'volumeUnit'            - 'ml' or 'oz'
 * 'temperatureUnit'       - 'F' or 'C'
 * 'weightUnit'            - 'lbs' or 'kg'
 * 'enableNotifications'   - JSON boolean
 * 
 * -------------------------------------------
 * ACTIVITY DATA STRUCTURE
 * -------------------------------------------
 * 
 * Each activity object contains:
 * {
 *   id: number,              // Unique timestamp-based ID
 *   type: string,            // Activity type (see list above)
 *   date: string,            // YYYY-MM-DD format
 *   time: string,            // HH:MM format
 *   timestamp: string,       // ISO 8601 timestamp
 *   notes: string,           // Optional notes
 *   
 *   // Type-specific fields (only present if relevant):
 *   amount: number,          // For feeding/pumping (always stored in ml)
 *   duration: number,        // For sleep (minutes)
 *   temperature: number,     // For temperature readings
 *   weight: number,          // For weight readings
 *   mood: string,            // For mood ('happy', 'calm', 'fussy', 'sleeping')
 * }
 * 
 * -------------------------------------------
 * THEMING SYSTEM
 * -------------------------------------------
 * 
 * CSS Variables (defined in App.jsx):
 * 
 * Colors:
 *   --primary-color          # Main brand color
 *   --primary-color-light    # Light variant for backgrounds
 *   --text-primary           # Main text color
 *   --text-secondary         # Muted text color
 *   --border-color           # Border and divider color
 * 
 * Backgrounds:
 *   --bg-primary             # Main background
 *   --bg-secondary           # Card/section background
 *   --bg-tertiary            # Hover/active background
 * 
 * Effects:
 *   --shadow                 # Box shadow for depth
 * 
 * Themes:
 *   - light:   Pink accent, white backgrounds, dark text
 *   - dark:    Pink accent, dark backgrounds, light text
 *   - pastel:  Soft pink, pink-tinted backgrounds
 *   - ocean:   Blue accent, blue-tinted backgrounds
 * 
 * CSS variables are applied dynamically via JavaScript:
 * document.documentElement.style.setProperty('--variable-name', value)
 * 
 * -------------------------------------------
 * UNIT CONVERSION
 * -------------------------------------------
 * 
 * Internal Storage: Always in metric (ml, celsius, kg)
 * Display: Converted to user's preferred units
 * 
 * Conversion Factors:
 *   1 fl oz = 29.5735 ml
 *   Temperature: Fahrenheit = (Celsius × 9/5) + 32
 *   Weight: 1 kg = 2.20462 lbs
 * 
 * Functions in utils/analytics.js:
 *   - mlToOz(ml): Convert milliliters to ounces
 *   - ozToMl(oz): Convert ounces to milliliters
 *   - formatAmount(ml, unit): Format with unit suffix
 * 
 * -------------------------------------------
 * COMPONENT HIERARCHY
 * -------------------------------------------
 * 
 * App (root)
 * ├── Header
 * │   ├── Title "Baby Tracker"
 * │   ├── Analytics Button
 * │   └── Settings Button
 * ├── SettingsModal (conditional)
 * │   ├── Baby Information
 * │   ├── Appearance Settings
 * │   ├── Unit Preferences
 * │   ├── Notifications
 * │   └── Data Management
 * ├── Main Content
 * │   ├── BabyProfile
 * │   │   ├── Photo
 * │   │   ├── Name
 * │   │   ├── Age
 * │   │   └── Birth Date
 * │   ├── Dashboard
 * │   │   ├── Feeding Stats
 * │   │   ├── Diaper Stats
 * │   │   ├── Sleep Stats
 * │   │   └── Temperature Stats
 * │   ├── Controls
 * │   │   ├── Date Selector
 * │   │   └── Add Activity Button
 * │   ├── ActivityForm (conditional)
 * │   │   ├── Activity Type Buttons
 * │   │   ├── Type-Specific Fields
 * │   │   ├── Time Input
 * │   │   ├── Notes Field
 * │   │   └── Submit Button
 * │   └── ActivityHistory
 * │       └── Activity List (sorted by time)
 * └── Analytics Page (conditional)
 *     ├── Week/Month Toggle
 *     ├── Activity Selector
 *     ├── Chart (type varies by activity)
 *     ├── Statistics Cards
 *     └── Data Table
 * 
 * -------------------------------------------
 * COMMON WORKFLOWS
 * -------------------------------------------
 * 
 * 1. LOG AN ACTIVITY:
 *    User clicks "+ Add Activity" → ActivityForm shows
 *    → Select activity type → Fill type-specific fields
 *    → Set time and notes → Click "Save Activity"
 *    → Form resets, activity appears in history
 * 
 * 2. VIEW STATISTICS:
 *    User clicks "📊 Analytics" → Analytics page loads
 *    → Select activity type → Toggle Week/Month view
 *    → Chart updates with data, stats calculated
 * 
 * 3. CHANGE SETTINGS:
 *    User clicks "⚙️ Settings" → SettingsModal opens
 *    → Modify any setting → Click "Save Settings"
 *    → Settings persisted, theme/units apply immediately
 * 
 * 4. EXPORT DATA:
 *    User goes to Settings → "Export Data" button
 *    → JSON file downloads (baby-tracker-backup-YYYY-MM-DD.json)
 * 
 * 5. IMPORT DATA:
 *    User goes to Settings → "Import Data" button
 *    → Select JSON file → Confirms import → Data loads
 * 
 * -------------------------------------------
 * TROUBLESHOOTING
 * -------------------------------------------
 * 
 * Issue: Birth date shows as previous day
 * Solution: Fixed in BabyProfile.jsx with parseDateString() function
 * to avoid timezone offset issues
 * 
 * Issue: Volume amounts not converting correctly
 * Solution: Check that amounts are stored internally in ml.
 * Conversion happens only on display time.
 * 
 * Issue: Data not persisting
 * Solution: Check browser localStorage is enabled and not full.
 * Each browser/incognito window has separate storage.
 * 
 * -------------------------------------------
 * FUTURE ENHANCEMENT IDEAS
 * -------------------------------------------
 * 
 * - Push notifications for activity reminders
 * - Growth charts and percentile tracking
 * - Feeding patterns analysis
 * - Diaper color and consistency notes
 * - Photo timeline gallery
 * - Milestone tracking
 * - Shareable reports for doctor visits
 * - Cloud sync across devices
 * - Multiple children support
 * - Caregiver collaboration mode
 * 
 * -------------------------------------------
 * DEPENDENCIES
 * -------------------------------------------
 * 
 * react: ^18.2.0
 *   Core UI library
 * 
 * react-dom: ^18.2.0
 *   React rendering to DOM
 * 
 * recharts: ^2.10.3
 *   Professional charting library for analytics
 * 
 * vite: ^5.0.0
 *   Build tool and development server
 * 
 * -------------------------------------------
 * DEVELOPMENT NOTES
 * -------------------------------------------
 * 
 * Style Philosophy:
 * - CSS Variables for themability
 * - Consistent spacing (multiples of 4px)
 * - Mobile-first responsive design
 * - Smooth transitions (0.2-0.3s)
 * - Accessible color contrasts
 * 
 * Code Style:
 * - Clear variable/function names
 * - JSDoc comments for functions
 * - Section comments (====) to organize code
 * - Consistent indentation (2 spaces)
 * 
 * Browser Support:
 * - Modern browsers with ES6+ support
 * - localStorage support required
 * - FileReader API for image upload
 * 
 * -------------------------------------------
 */
