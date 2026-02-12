# 👶 BabyLog

A simple, intuitive app for tracking your baby's daily activities including feeding, diaper changes, milk pumping, sleep, and more.

## Features

✨ **Easy Activity Logging**
- Track bottle feeding with amount
- Log breastfeeding sessions
- Record diaper changes
- Monitor milk pumping
- Track sleep duration
- Record temperature and weight
- Log baby's mood

🎤 **Voice Input Mode** ⭐ NEW!
- Hands-free logging while holding baby
- Natural language voice commands
- "Hey, log a bottle feeding 4oz at 2pm"
- Voice notes instead of typing
- Quick voice commands for common activities
- [Full Voice Input Guide](VOICE_INPUT_GUIDE.md)

📸 **Photo Timeline & Memory Book**
- Attach photos to any activity (up to 5)
- Daily/weekly/monthly photo timeline view
- Auto-generate monthly photo collages
- Tag photos with milestones
- Exportable baby book for printing

📊 **Daily Dashboard**
- At-a-glance summary of all activities
- Quick stats for the selected date
- Visual indicators with emojis

📈 **Analytics & Insights**
- Track trends over time
- Weekly and monthly views
- Visual charts and graphs
- Growth tracking

📱 **User-Friendly Interface**
- Beautiful, modern design
- Mobile-responsive layout
- Quick date selection
- Simple one-click activity recording

💾 **Data Persistence**
- All data saved locally in your browser
- No internet required after first load
- Automatic saving as you track activities

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Navigate to the project directory:
```bash
cd baby-tracker
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to the URL shown in the terminal (typically `http://localhost:5173`)

### Building for Production

```bash
npm run build
```

The build output will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## How to Use

1. **First Time Setup**: Enter your baby's name when you first open the app
2. **Select Date**: Choose the date you want to log activities for
3. **Add Activity**: Click "+ Add Activity" and select the type of activity
4. **Record Details**: Enter time, amount/duration, and any notes
5. **View Summary**: See your daily stats on the dashboard
6. **Manage Activities**: View and delete activities in the activity log

## Activity Types

- **🍼 Feeding (Bottle)** - Track bottle feedings with amount in ml
- **🤱 Breastfeeding** - Log breastfeeding sessions
- **💩 Diaper Change** - Record each diaper change
- **💪 Milk Pumping** - Track pumped milk amount
- **😴 Sleep** - Log sleep duration in minutes
- **🌡️ Temperature** - Record baby's temperature
- **⚖️ Weight** - Track weight measurements
- **😊 Mood** - Log baby's current mood

## Technology Stack

- **React** 18 - UI library
- **Vite** - Build tool and dev server
- **CSS3** - Styling with CSS variables for theming
- **LocalStorage API** - Data persistence

## Browser Support

Works on all modern browsers that support:
- LocalStorage API
- ES6 JavaScript
- CSS Grid & Flexbox

## Tips for Best Experience

- Add notes to remember details about activities
- Check the temperature reading if your baby seems unwell
- The time automatically defaults to the current time
- You can log activities for past dates
- All data is stored locally - never uploaded anywhere
- Change your baby's name anytime in the header settings

## Data Privacy

All your baby tracking data is stored locally on your device using the browser's LocalStorage. Nothing is sent to any server or shared with third parties.

## License

This project is open source and available for personal use.

## Support

For issues or feature requests, feel free to reach out!

---

Made with 💙 for busy parents everywhere.
