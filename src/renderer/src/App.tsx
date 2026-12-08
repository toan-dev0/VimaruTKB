import { useEffect, useState } from 'react'
import Login from './screens/Login'
import Semester from './screens/Semester'
import SelectCourses from './screens/SelectCourses'
import Planner from './screens/Planner'
import Settings from './screens/Settings'
import GroupPlanner from './screens/GroupPlanner'
import { defaultSelectedCodes } from './selection'

type Tab = 'semester' | 'select' | 'planner' | 'group' | 'settings'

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
    const bootstrap = async (): Promise<void> => {
      try {
        if (await window.api?.restoreSession()) {
          setLoggedIn(true)
          return
        }
        if ((await window.api?.autoLogin())?.ok) setLoggedIn(true)
      } catch {
        // Giữ màn hình đăng nhập.
      }
    }
    void bootstrap()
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
  }, [loggedIn, tab])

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
          <button
            type="button"
            className={tab === 'group' ? 'active' : ''}
            onClick={() => setTab('group')}
          >
            Học chung
          </button>
          <button
            type="button"
            className={tab === 'settings' ? 'active' : ''}
            onClick={() => setTab('settings')}
          >
            Cài đặt
          </button>
        </nav>
      )}
      <main className="app-main">
        {loggedIn ? (
          tab === 'semester' ? (
            <Semester onReauth={() => setLoggedIn(false)} />
          ) : tab === 'select' ? (
            <SelectCourses selected={selectedCourses} onChange={setSelectedCourses} />
          ) : tab === 'planner' ? (
            <Planner selectedCourses={selectedCourses} />
          ) : tab === 'group' ? (
            <GroupPlanner />
          ) : (
            <Settings />
          )
        ) : (
          <Login onSuccess={() => setLoggedIn(true)} />
        )}
      </main>
    </div>
  )
}
