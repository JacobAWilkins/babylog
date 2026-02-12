import './PageHeader.css'
import BabySelector from './BabySelector'

/**
 * PageHeader Component - Simple header for page content area
 * Works in conjunction with the main Navigation component
 */
function PageHeader({
  title,
  subtitle,
  babies,
  activeBabyId,
  onSelectBaby,
  onAddBaby,
  showBabySelector = true,
  actions = []
}) {
  return (
    <div className="page-header">
      <div className="page-header-content">
        <div className="page-header-left">
          <div className="page-title-section">
            <h1 className="page-title">{title}</h1>
            {subtitle && <p className="page-subtitle">{subtitle}</p>}
          </div>

          {showBabySelector && babies && babies.length > 0 && (
            <BabySelector
              babies={babies}
              activeBabyId={activeBabyId}
              onSelectBaby={onSelectBaby}
              onAddBaby={onAddBaby}
            />
          )}
        </div>

        {actions.length > 0 && (
          <div className="page-header-actions">
            {actions.map((action) => (
              <button
                key={action.title}
                className={`page-action-btn ${action.className || ''}`}
                onClick={action.onClick}
                title={action.title}
                aria-label={action.title}
              >
                <span className="action-icon">{action.icon}</span>
                {action.label && <span className="action-label">{action.label}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default PageHeader
