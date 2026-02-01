# Multi-Baby Support Guide

## Overview

BabyLog now supports tracking multiple babies with ease! Switch between babies seamlessly, with each baby maintaining their own separate activity history, health records, and profile information.

## Features

### 🔄 **Easy Switching**
- Beautiful dropdown selector in the header
- Shows baby name and age at a glance
- Visual indicators for active baby
- Smooth transitions between babies

### ➕ **Quick Add Baby**
- Add new babies directly from the selector
- Simple name and birth date entry
- Instantly switch to the new baby profile

### 📊 **Separate Data**
Each baby maintains their own:
- Activity history (feeding, sleep, diaper changes, etc.)
- Health data (medications, allergies, vaccines, etc.)
- Profile information (name, birth date)

### 💾 **Smart Migration**
- Existing single-baby data is automatically migrated
- No data loss when upgrading
- Works seamlessly with Supabase cloud sync

## How to Use

### Adding Your First Baby
When you first set up BabyLog, you'll create your initial baby profile with:
- Baby's name
- Birth date (optional)

### Adding Additional Babies
1. Click on the **baby selector** in the header (next to "BabyLog" title)
2. Click **"+ Add Another Baby"** at the bottom of the dropdown
3. Enter the baby's name
4. Optionally enter the birth date (YYYY-MM-DD format)
5. The new baby is now active and ready for tracking!

### Switching Between Babies
1. Click the **baby selector** in the header
2. Click on any baby in the dropdown list
3. The app instantly switches to that baby's data
4. A checkmark (✓) shows which baby is currently active

### Updating Baby Information
1. Click the **⚙️ Settings** button in the header
2. Update the baby's name or birth date
3. Changes only affect the currently active baby

## Data Structure

### Multi-Baby Format
```javascript
{
  babies: [
    {
      id: "baby_1234567890_abc123",
      name: "Emma",
      birthDate: "2024-01-15",
      activities: [...],
      healthData: {
        medications: [...],
        allergies: [...],
        conditions: [...],
        symptoms: [...],
        vaccines: [...]
      }
    },
    {
      id: "baby_1234567891_def456",
      name: "Oliver",
      birthDate: "2024-06-20",
      activities: [...],
      healthData: {...}
    }
  ],
  activeBabyId: "baby_1234567890_abc123",
  theme: "light",
  volumeUnit: "oz",
  temperatureUnit: "F",
  weightUnit: "lbs",
  enableNotifications: false
}
```

### Legacy Single-Baby Format (Auto-Migrated)
```javascript
{
  babyName: "Emma",
  babyBirthDate: "2024-01-15",
  activities: [...],
  healthData: {...},
  theme: "light",
  // ... other settings
}
```

When the app detects the legacy format, it automatically converts it to the multi-baby format without any user intervention.

## Technical Details

### Components

#### **BabySelector** (`/src/components/BabySelector.jsx`)
- Dropdown component for baby selection
- Displays baby avatar (first letter of name)
- Shows calculated age from birth date
- "Add Another Baby" functionality
- Overlay click-to-close behavior

#### **Updated App Component** (`/src/App.jsx`)
- Multi-baby state management
- Automatic data migration
- Active baby tracking
- Separate data persistence for each baby

### Key Functions

- `generateId()` - Creates unique baby IDs
- `handleAddBaby()` - Adds new baby profile
- `handleSelectBaby(babyId)` - Switches active baby
- `handleUpdateBabyProfile(name, birthDate)` - Updates current baby's profile
- `handleUpdateHealthData(newHealthData)` - Updates current baby's health data
- `handleAddActivity(activity)` - Adds activity to current baby
- `handleDeleteActivity(id)` - Removes activity from current baby

### State Management

All baby-specific data is stored within each baby object:
- Activities are scoped to the active baby
- Health data is independent per baby
- Profile information is per baby

Global settings (theme, units, notifications) apply across all babies.

### Storage

#### **LocalStorage**
- `babies` - Array of all baby objects
- `activeBabyId` - Currently selected baby ID
- Global settings (theme, units, etc.)

#### **Supabase**
- Same structure as localStorage
- Automatic sync with 600ms debounce
- Handles migration on cloud sync

## Best Practices

### For Parents of Twins/Multiples
1. Set up both babies with distinct names
2. Use the baby selector frequently to ensure you're logging to the correct baby
3. Check the active baby indicator (✓) before adding activities

### For Shared Caregiving
- Each user's account tracks their own babies
- Consider sharing your Supabase credentials with your partner for unified tracking
- Future updates may include built-in caregiver sharing

### Data Organization
- Use clear, distinguishable names for each baby
- Add birth dates for accurate age calculations
- Switch babies immediately after logging an activity to prevent mix-ups

## Limitations & Future Enhancements

### Current Limitations
- No baby deletion feature (contact support if needed)
- No baby photo uploads yet
- Baby order is based on creation time

### Planned Features
- [ ] Drag-to-reorder babies in selector
- [ ] Baby profile photos
- [ ] Delete/archive baby profiles
- [ ] Twins mode (log same activity to multiple babies at once)
- [ ] Color coding for each baby
- [ ] Comparison charts between babies

## Troubleshooting

### "Baby selector not showing"
- Ensure you've completed initial setup
- Check that at least one baby exists in your account

### "Data missing after adding second baby"
- Each baby has separate data
- Switch back to the first baby using the selector
- Data is never deleted, just scoped to each baby

### "Migration didn't work"
- Check browser console for errors
- Clear cache and reload
- Contact support with error details

## Migration Safety

Your data is safe! The migration:
- ✅ Preserves all existing activities
- ✅ Keeps health data intact
- ✅ Maintains profile information
- ✅ Works with Supabase sync
- ✅ Doesn't require any user action

Legacy localStorage keys are maintained for backward compatibility during the transition period.

---

**Need Help?** Open an issue on GitHub or contact support.
