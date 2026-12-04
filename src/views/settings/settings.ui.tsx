import { NotificationSettings } from '@/features/notification-settings'

export const Settings = () => (
  <div className="px-4 md:px-0" style={{ paddingTop: 8, paddingBottom: 80 }}>
    <div style={{ marginBottom: 20 }}>
      <h1
        className="text-white font-semibold tracking-tight"
        style={{ fontSize: 24, letterSpacing: -0.6 }}
      >
        Einstellungen
      </h1>
    </div>

    <NotificationSettings />
  </div>
)
