import './Navigation.css'

/**
 * Navigation Component - Modern navigation system for the app
 * Features both sidebar (desktop) and bottom nav (mobile)
 */
function Navigation({ currentPage, onNavigate, onSettings, onLogout }) {
  const navItems = [
    { id: 'home', icon: '🏠', label: 'Home', title: 'Dashboard' },
    { id: 'analytics', icon: '📊', label: 'Analytics', title: 'Analytics & Charts' },
    { id: 'photos', icon: '📸', label: 'Photos', title: 'Photo Timeline' },
    { id: 'milestones', icon: '🎯', label: 'Milestones', title: 'Milestone Tracker' },
    { id: 'growth', icon: '📏', label: 'Growth', title: 'Growth Charts' },
    { id: 'health', icon: '💊', label: 'Health', title: 'Health Tracker' },
  ]

  return (
    <>
      {/* Desktop Sidebar Navigation */}
      <aside className="sidebar-nav">
        <div className="sidebar-content">
          <div className="sidebar-header">
            <div className="logo">
              <span className="logo-icon">👶</span>
              <span className="logo-text">BabyLog</span>
            </div>
          </div>

          <nav className="sidebar-menu">
            {navItems.map(item => (
              <button
                key={item.id}
                className={`nav-item ${currentPage === item.id ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
                title={item.title}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            <button
              className="nav-item settings"
              onClick={onSettings}
              title="Settings"
              aria-label="Open settings"
            >
              <span className="nav-icon">⚙️</span>
              <span className="nav-label">Settings</span>
            </button>
            <button
              className="nav-item logout"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign out of your account"
            >
              <span className="nav-icon">🚪</span>
              <span className="nav-label">Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Primary navigation">
        {navItems.map(item => (
          <button
            key={item.id}
            className={`bottom-nav-item ${currentPage === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
            title={item.title}
            aria-label={item.title}
            aria-current={currentPage === item.id ? 'page' : undefined}
          >
            <span className="bottom-nav-icon">{item.icon}</span>
            <span className="bottom-nav-label">{item.label}</span>
          </button>
        ))}
        <button
          className="bottom-nav-item"
          onClick={onSettings}
          title="Settings"
          aria-label="Open settings"
        >
          <span className="bottom-nav-icon">⚙️</span>
          <span className="bottom-nav-label">Settings</span>
        </button>
      </nav>
    </>
  )
}

export default Navigation
