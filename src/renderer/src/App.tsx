import { useEffect, useState } from 'react'
import Login from './screens/Login'
import Semester from './screens/Semester'
import SelectCourses from './screens/SelectCourses'
import Planner from './screens/Planner'
import { defaultSelectedCodes } from './selection'

type Tab = 'semester' | 'select' | 'planner'

export default function App(): React.JSX.Element {
  const [version, setVersion] = useState('0.1.0')
  const [loggedIn, setLoggedIn] = useState(false)
  const [tab, setTab] = useState<Tab>('semester')
  const [selectedCourses, setSelectedCourses] = useState<string[]>([])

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

  useEffect(() => {
    if (!loggedIn) return
    let alive = true
    window.api
      ?.getSemester()
      .then((view) => {
        if (!alive || !view.cache) return
        setSelectedCourses((prev) =>
          prev.length > 0 ? prev : defaultSelectedCodes(view.cache?.semesters ?? [])
        )
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [loggedIn])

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
            className={tab === 'select' ? 'active' : ''}
            onClick={() => setTab('select')}
          >
            Chọn môn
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
        {loggedIn ? (
          tab === 'semester' ? (
            <Semester />
          ) : tab === 'select' ? (
            <SelectCourses selected={selectedCourses} onChange={setSelectedCourses} />
          ) : (
            <Planner selectedCourses={selectedCourses} />
          )
        ) : (
          <Login onSuccess={() => setLoggedIn(true)} />
        )}
      </main>
    </div>
  )
}
