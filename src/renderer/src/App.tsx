import { useEffect, useState } from 'react'
import Login from './screens/Login'
import Semester from './screens/Semester'
import Planner from './screens/Planner'

type Tab = 'semester' | 'planner'

export default function App(): React.JSX.Element {
  const [version, setVersion] = useState('0.1.0')
  const [loggedIn, setLoggedIn] = useState(false)
  const [tab, setTab] = useState<Tab>('semester')

  useEffect(() => {
    window.api
      ?.getVersion()
      .then(setVersion)
      .catch(() => undefined)
    window.api
      ?.restoreSession()
      .then((restored) => {
        if (restored) setLoggedIn(true)
      })
      .catch(() => undefined)
  }, [])

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>VIMARU TKB</h1>
        <span className="app-version">v{version}</span>
      </header>
      {loggedIn && (
        <nav className="app-tabs">
          <button
            type="button"
            className={tab === 'semester' ? 'active' : ''}
            onClick={() => setTab('semester')}
          >
            Dữ liệu kỳ
          </button>
          <button
            type="button"
            className={tab === 'planner' ? 'active' : ''}
            onClick={() => setTab('planner')}
          >
            Lập thời khóa biểu
          </button>
        </nav>
      )}
      <main className="app-main">
        {loggedIn ? tab === 'semester' ? <Semester /> : <Planner /> : <Login onSuccess={() => setLoggedIn(true)} />}
      </main>
    </div>
  )
}
