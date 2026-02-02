# Code Organization Reference Guide

This guide explains where to find code and how to add new features following best practices.

## Project Structure

```
baby-tracker/
├── src/
│   ├── constants/
│   │   ├── activity.js     # Activity types, configs, diaper types, moods
│   │   ├── health.js       # Health tracker tabs, medication frequencies, symptoms
│   │   └── ui.js           # Page routes, units, thresholds
│   ├── utils/
│   │   ├── analytics.js    # Chart data processing, unit conversions
│   │   ├── activityUtils.js # Activity filtering, grouping, formatting
│   │   ├── babyUtils.js    # Baby data operations, validation
│   │   ├── dateTime.js     # Date/time formatting and calculations
│   │   └── storageUtils.js # localStorage wrappers, data validation
│   ├── components/
│   │   ├── Dashboard.jsx   # Daily summary statistics
│   │   ├── Analytics.jsx   # Charts and trends
│   │   ├── ActivityForm.jsx # Log new activities
│   │   ├── ActivityHistory.jsx # Activity log display
│   │   ├── HealthTracker.jsx # Medical information
│   │   ├── Header.jsx      # Navigation header
│   │   └── [other components]
│   ├── App.jsx             # Main app component, routing
│   └── main.jsx            # React entry point
└── [config files]
```

## When Adding a New Activity Type

1. **Add to constants/activity.js:**
   ```javascript
   export const ACTIVITY_TYPES = {
     // ... existing types
     NEW_TYPE: 'newType',
   }

   export const ACTIVITY_CONFIG = {
     // ... existing configs
     [ACTIVITY_TYPES.NEW_TYPE]: {
       label: 'New Activity Type',
       icon: '🔆',
       metricType: 'amount' | 'duration' | 'count' | 'value',
       defaultColor: 'primary',
     },
   }
   ```

2. **Update ActivityForm.jsx:**
   - New activity type will automatically appear in form buttons (derived from ACTIVITY_CONFIG)

3. **Update Analytics.jsx:**
   - Add to TRACKABLE_ACTIVITIES if applicable:
     ```javascript
     { id: 'newType', label: ACTIVITY_CONFIG.newType.label, icon: ACTIVITY_CONFIG.newType.icon, metricType: 'amount' }
     ```

4. **Update getActivityDetails() in ActivityHistory.jsx:**
   - Add case statement for formatting the activity display

5. **No changes needed for Dashboard.jsx** - it handles any activity through defaults

## When Adding Health Tracking Features

1. **Add constants to constants/health.js:**
   - Add to relevant enum or array
   - Update color mappings if needed

2. **Update HealthTracker.jsx:**
   - Import new constants
   - Use in component logic
   - Reference in HEALTH_TABS for new tab types

3. **Update HealthTracker.css:**
   - Add styling if needed

## Using Utilities

### Date/Time Operations
```javascript
import { formatDate, getTimeSinceActivity, getTodayString } from '../utils/dateTime'

const displayDate = formatDate('2024-01-15')  // "Monday, January 15, 2024"
const timeSince = getTimeSinceActivity('2024-01-15', '14:30')  // "3h ago"
const today = getTodayString()  // "2024-01-15"
```

### Activity Operations
```javascript
import { getDiaperEmojiString, getActivityColor, calculateBabyAge } from '../utils/activityUtils'

const diaperDisplay = getDiaperEmojiString({wet: 3, dirty: 2})  // "💧💧💧💩💩"
const color = getActivityColor('feeding')  // "#6366f1"
const age = calculateBabyAge('2023-06-15')  // {days: 214, weeks: 30, months: 7, years: 0}
```

### Storage Operations
```javascript
import { getStorageItem, setStorageItem, STORAGE_KEYS } from '../utils/storageUtils'

const babies = getStorageItem(STORAGE_KEYS.BABIES, [])
setStorageItem(STORAGE_KEYS.BABIES, updatedBabies)
```

## Constants to Use Instead of Magic Strings

### Activity Types
```javascript
import { ACTIVITY_TYPES } from '../constants/activity'

// ✅ GOOD
if (activity.type === ACTIVITY_TYPES.FEEDING) { ... }

// ❌ AVOID
if (activity.type === 'feeding') { ... }
```

### Page Routes
```javascript
import { PAGE_ROUTES } from '../constants/ui'

// ✅ GOOD
setCurrentPage(PAGE_ROUTES.ANALYTICS)

// ❌ AVOID
setCurrentPage('analytics')
```

### Diaper Types
```javascript
import { DIAPER_TYPES } from '../constants/activity'

// ✅ GOOD
Object.values(DIAPER_TYPES).map(type => ...)

// ❌ AVOID
['wet', 'dirty', 'mixed', 'dry'].map(type => ...)
```

### Health Tabs
```javascript
import { HEALTH_TABS } from '../constants/health'

// ✅ GOOD
activeTab === HEALTH_TABS.MEDICATIONS

// ❌ AVOID
activeTab === 'medications'
```

## Validation Patterns

```javascript
import { isValidActivity, isValidDateString, isValidEmail } from '../utils/storageUtils'

// Activity validation
if (isValidActivity(activityData)) {
  saveActivity(activityData)
}

// Date validation
if (isValidDateString(userInput)) {
  filterByDate(userInput)
}

// Email validation
if (isValidEmail(email)) {
  sendNotification(email)
}
```

## Best Practices

### ✅ DO:
- Use constants from `/constants` instead of magic strings
- Use utility functions from `/utils` instead of duplicating logic
- Import only what you need: `import { ACTIVITY_CONFIG } from '../constants/activity'`
- Add new constants to centralized files
- Use validation utilities before processing user input

### ❌ DON'T:
- Hardcode strings like `'feeding'`, `'medications'`, `'home'`
- Duplicate color mappings or icon definitions
- Scatter validation logic throughout components
- Create local constants that belong in centralized files
- Ignore error handling for storage operations

## File Organization Rules

1. **Constants** → `/src/constants/` (configuration data)
2. **Utilities** → `/src/utils/` (pure functions, no React)
3. **Components** → `/src/components/` (React components)
4. **Styles** → Component `.css` file (colocated with component)

## Testing Checklist for New Features

- [ ] Feature uses constants instead of magic strings
- [ ] No duplicate code (reuse utilities)
- [ ] All CRUD operations use storage utilities
- [ ] Date operations use dateTime utilities
- [ ] Input validation is used
- [ ] Component imports correct constants
- [ ] Build passes: `npm run build`
- [ ] No console errors
- [ ] Feature tested in multiple activity types
- [ ] Feature tested with multi-baby support

## Common Tasks

### Add a new mood option
1. Edit `MOOD_LABELS` in constants/activity.js
2. Update mood emoji logic in ActivityForm.jsx and ActivityHistory.jsx
3. Build and test

### Add a new medication frequency
1. Add to `MEDICATION_FREQUENCIES` in constants/health.js
2. Update HealthTracker.jsx medication frequency selector
3. Build and test

### Change a color scheme
1. Update `ACTIVITY_CONFIG` colors in constants/activity.js
2. Update `SYMPTOM_SEVERITY_COLORS` in constants/health.js
3. Update CSS if needed
4. Build and test

### Add validation for user input
1. Create validator in utils/storageUtils.js
2. Import and use in component
3. Test edge cases

---

**Last Updated:** December 2024
**Code Quality Status:** ✅ Refactored to Best Practices
