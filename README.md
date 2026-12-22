# 👶 BabyLog

A comprehensive, professional baby tracking app for modern parents. Track feeding, sleep, diaper changes, health records, and more across multiple babies with cloud sync and offline support.

## ✨ Features

### 👶 **Multi-Baby Support**
- Track multiple babies simultaneously
- Easy switching between baby profiles
- Separate activity history for each baby
- Visual baby selector in header with age display

### 📋 **Activity Tracking**
- **🍼 Feeding (Bottle)** - Track bottle feedings with amount in ml/oz
- **🤱 Breastfeeding** - Log breastfeeding sessions with left/right duration
- **💩 Diaper Changes** - Record wet/dirty diapers
- **💪 Milk Pumping** - Track pumped milk amount
- **😴 Sleep** - Log sleep duration
- **🌡️ Temperature** - Record baby's temperature
- **⚖️ Weight** - Track weight measurements
- **😊 Mood** - Log baby's current mood
- **🛁 Bath Time** - Track bath activities

### 📊 **Analytics & Insights**
- Daily dashboard with at-a-glance statistics
- Visual charts and trends
- Weekly/monthly activity summaries
- Growth tracking over time
- AI-powered health insights (premium feature)

### 🏥 **Health Records**
- Medical appointments tracking
- Medication schedules and reminders
- Vaccine records
- Allergies and symptom tracking
- Doctor visit reports with PDF export

### ☁️ **Cloud Sync** (Premium)
- Real-time sync across devices
- Automatic conflict resolution
- Offline mode with auto-sync
- Supabase backend integration

### 👥 **Multi-Caregiver Support**
- Share access with partners/caregivers
- Real-time activity updates
- Collaborative tracking

### 🎨 **Modern UI/UX**
- Beautiful, intuitive design
- Mobile-responsive layout
- Dark/light mode support
- Accessibility features

## 🚀 Getting Started

### Development and verification

Use Node.js 24.22.1 LTS and npm 11.19.1. The repository pins Node in `.nvmrc` and both versions in `package.json`. From a fresh checkout with nvm installed, run

```bash
nvm install
nvm use
node --version
npm --version
# Only if npm differs, run npm install --global npm@11.19.1
npm ci
npm run lint
npm test -- --runInBand
npm run build
```

These checks require no Supabase credentials or account. Use a clean directory without environment files and unset VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Vite embeds client environment values in the bundle. Never put privileged keys in Vite variables.

ESLint checks JS, JSX and configuration files. Errors fail CI. The current 59-warning ceiling covers the remaining unused bindings. See the [dependency security review](docs/dependency-security.md) for audit results and the deferred test parser upgrade. Reduce the ceiling as warnings are fixed. See [the engineering audit](docs/portfolio-audit.md) for results and limitations.

### Run locally

Use `npm run dev` and open the URL printed by Vite. Use `npm run preview` after a build to serve the generated dist directory. Without configuration the app displays a Supabase setup message. Interactive use requires an isolated development Supabase instance with compatible schema and policies. Only for that instance, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in an ignored .env.local file and restart Vite. Use fictional records.

### First-Time Setup

1. **Sign in** with a development account.
2. **Add Your First Baby**: Enter baby's name and birth date
3. **Start Tracking**: Log your first activity!
4. **Add More Babies** (optional): Click the baby selector → "+ Add Another Baby"

## 📱 How to Use

### Managing Multiple Babies

**Add a Baby:**
1. Click baby selector in header (next to "BabyLog")
2. Click "+ Add Another Baby"
3. Enter name and birth date
4. Click "Add Baby"

**Switch Between Babies:**
1. Click baby selector
2. Choose baby from dropdown
3. Data updates instantly (✓ shows active baby)

### Tracking Activities

1. **Select correct baby** using the selector
2. **Choose date** (defaults to today)
3. **Click activity type** (feeding, sleep, diaper, etc.)
4. **Enter details** (time, amount, notes)
5. **Save** - Activity appears in history

### Viewing Analytics

- Navigate to **Analytics** tab
- Select time range (day/week/month)
- View charts for feedings, sleep, diapers
- Track growth trends

### Health Records

- Go to **Health** tab
- Track medications, vaccines, appointments
- Add allergies and symptoms
- Generate doctor reports

## 🧪 Testing

Run the comprehensive test suite:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

The optional coverage command enforces a 70% threshold for branches, functions, lines and statements. CI runs the full suite without coverage.

**What's Tested:**
- ✅ Utility functions (date/time, analytics, conversions)
- ✅ React components (StatCard, BabyProfile)
- ✅ Test data generation
- Component interactions in jsdom. The suite does not verify live Supabase policies.

## 🏗️ Building for Production

```bash
# Build optimized bundle
npm run build

# Preview production build
npm run preview
```

Build output will be in the `dist/` directory.

## 🛠️ Technology Stack

- **React** 18 - UI library
- **Vite** - Build tool and dev server
- **Supabase** - Backend and authentication (optional)
- **Jest** - Testing framework
- **React Testing Library** - Component testing
- **CSS3** - Styling with CSS variables
- **LocalStorage** - Offline data persistence

## 📂 Project Structure

```
baby-tracker/
├── src/
│   ├── components/          # React components
│   │   ├── Dashboard.jsx    # Daily summary
│   │   ├── Analytics.jsx    # Charts and trends
│   │   ├── ActivityForm.jsx # Log activities
│   │   ├── HealthTracker.jsx # Medical records
│   │   ├── Header.jsx       # Navigation
│   │   └── ...
│   ├── constants/           # App constants
│   │   ├── activity.js      # Activity types and configs
│   │   ├── health.js        # Health tracker constants
│   │   └── ui.js            # UI constants
│   ├── utils/               # Utility functions
│   │   ├── analytics.js     # Data processing
│   │   ├── dateTime.js      # Date/time helpers
│   │   ├── cloudSync.js     # Cloud synchronization
│   │   └── ...
│   ├── lib/
│   │   └── supabaseClient.js # Supabase config
│   ├── App.jsx              # Main app component
│   └── main.jsx             # React entry point
├── database_schema.sql      # Supabase database schema
├── jest.config.js           # Jest configuration
└── vite.config.js           # Vite configuration
```

## 🔧 Developer Guide

### Adding a New Activity Type

1. **Add to** `src/constants/activity.js`:
```javascript
export const ACTIVITY_TYPES = {
  NEW_TYPE: 'newType',
}

export const ACTIVITY_CONFIG = {
  [ACTIVITY_TYPES.NEW_TYPE]: {
    label: 'New Activity',
    icon: '🔆',
    metricType: 'amount', // or 'duration', 'count', 'value'
    defaultColor: 'primary',
  },
}
```

2. **Update** `ActivityHistory.jsx` - Add case in `getActivityDetails()`
3. **Update** `Analytics.jsx` - Add to `TRACKABLE_ACTIVITIES` if needed

### Using Utility Functions

```javascript
// Date/Time
import { formatDate, getTimeSinceActivity } from './utils/dateTime'
const displayDate = formatDate('2024-01-15')

// Analytics
import { mlToOz, ozToMl } from './utils/analytics'
const ounces = mlToOz(120) // "4.1"

// Baby Operations
import { calculateBabyAge } from './utils/activityUtils'
const age = calculateBabyAge('2023-06-15')
```

## 💡 Tips & Best Practices

### For Parents of Multiples
- ✅ Always verify which baby is active before logging
- ✅ Add both babies immediately during setup
- ✅ Use descriptive names to avoid mix-ups
- ✅ Check the checkmark (✓) indicator

### Data Management
- Activities are auto-saved as you type
- Cloud sync happens every 60 seconds (if enabled)
- Offline mode queues changes for later sync
- All data stored locally first, then synced

### Caregivers
- Share account credentials with partners
- Each device syncs in real-time
- Conflict resolution handles simultaneous edits

## 🔒 Privacy & Security

- **Local-First**: All data stored on your device via LocalStorage
- **Optional Cloud**: Cloud sync is opt-in (premium feature)
- **Supabase RLS**: Row-level security ensures data isolation
- **No Third-Party Sharing**: Your data is never sold or shared

## 🌐 Browser Support

Works on all modern browsers supporting:
- LocalStorage API
- ES6 JavaScript
- CSS Grid & Flexbox
- Fetch API

## 🌐 Browser Support

Works on all modern browsers supporting:
- LocalStorage API
- ES6 JavaScript
- CSS Grid & Flexbox
- Fetch API

## 🐛 Troubleshooting

### Cloud Sync Not Working
1. Check your `.env` file has correct Supabase credentials
2. Verify database schema is properly set up
3. Ensure RLS policies are enabled
4. Check browser console for errors

### Install, build or test failures

- Check `node -v` and `npm -v` against the pins. If nvm reports an incompatible npm prefix, unset npm_config_prefix in that shell before selecting Node.
- For a missing esbuild binary, run `npm ci --include=optional` in a clean checkout. npm ci replaces node_modules. Avoid copying native dependencies between machines or renaming binary copies.
- If Jest reports an import.meta error, verify the Supabase client mapping in jest.config.js and run `npx jest --clearCache`. Do not supply credentials to fix unit tests.

### Data Not Saving
1. Check LocalStorage is enabled in browser
2. Verify you're not in private/incognito mode
3. Check browser storage quota

## 📝 License

This project is open source and available for personal use.

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## 📧 Support

For issues or feature requests, please open an issue on the project repository.

---

Made with 💙 for busy parents everywhere.
