import { useEffect, useRef, useState } from 'react'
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
  const [bootstrapping, setBootstrapping] = useState(false)
  const [bootstrapError, setBootstrapError] = useState<string | null>(null)
  const [bootstrapNotice, setBootstrapNotice] = useState<string | null>(null)
  const [bootstrapNonce, setBootstrapNonce] = useState(0)
  const [dataReady, setDataReady] = useState(false)
  const forceRefresh = useRef(false)

  useEffect(() => {
    window.api
      ?.getVersion()
      .then(setVersion)
      .catch(() => undefined)
    const bootstrap = async (): Promise<void> => {
      try {
        if (await window.api?.restoreSession()) {
          forceRefresh.current = false
          setLoggedIn(true)
          return
        }
        if ((await window.api?.autoLogin())?.ok) {
          forceRefresh.current = true
          setLoggedIn(true)
        }
      } catch {
        // Giữ màn hình đăng nhập.
      }
    }
    void bootstrap()
  }, [])

  useEffect(() => {
    if (!loggedIn) {
      setDataReady(false)
      setBootstrapError(null)
      setBootstrapNotice(null)
      return
    }
    let alive = true
    setBootstrapping(true)
    setBootstrapError(null)
    setBootstrapNotice(null)
    window.api
      ?.bootstrapData({ refresh: forceRefresh.current })
      .then((result) => {
        if (!alive) return
        if (!result.ok) {
          setBootstrapError(result.message ?? 'Không tải được dữ liệu học kỳ.')
          setDataReady(false)
          return
        }
        setDataReady(true)
        if (result.warnings && result.warnings.length > 0) {
          setBootstrapNotice(
            `Đã tải ${result.loaded ?? 0}/${result.total ?? 0} lớp của ${
              result.semester ?? 'học kỳ'
            }. ${result.warnings.length} mục chưa tải được, sẽ thử lại khi cần.`
          )
        }
      })
      .catch(() => {
        if (alive) {
          setBootstrapError('Không gọi được tiến trình chính để tải dữ liệu.')
          setDataReady(false)
        }
      })
      .finally(() => {
        if (alive) {
          setBootstrapping(false)
          forceRefresh.current = false
        }
      })
    return () => {
      alive = false
    }
  }, [loggedIn, bootstrapNonce])

  useEffect(() => {
    if (!loggedIn || !dataReady) return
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
  }, [loggedIn, tab, dataReady])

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
        {!loggedIn ? (
          <Login
            onSuccess={() => {
              forceRefresh.current = true
              setLoggedIn(true)
            }}
          />
        ) : bootstrapping ? (
          <section className="card" aria-live="polite">
            <h2>Đang tải dữ liệu…</h2>
            <p className="muted">
              Đang tải chương trình, toàn bộ lớp học phần, lịch học và giảng viên của học kỳ. Bạn
              không cần bấm tải; quá trình có thể mất 20–60 giây.
            </p>
          </section>
        ) : bootstrapError && !dataReady ? (
          <section className="card">
            <h2>Không tải được dữ liệu học kỳ</h2>
            <p className="notice error" role="alert">
              {bootstrapError}
            </p>
            <div className="toolbar">
              <button
                type="button"
                onClick={() => {
                  forceRefresh.current = true
                  setBootstrapNonce((value) => value + 1)
                }}
              >
                Thử lại
              </button>
              <button type="button" onClick={() => setLoggedIn(false)}>
                Đăng nhập lại
              </button>
            </div>
          </section>
        ) : (
          <>
            {bootstrapNotice && <p className="notice warn">{bootstrapNotice}</p>}
            {tab === 'semester' ? (
              <Semester onReauth={() => setLoggedIn(false)} />
            ) : tab === 'select' ? (
              <SelectCourses selected={selectedCourses} onChange={setSelectedCourses} />
            ) : tab === 'planner' ? (
              <Planner selectedCourses={selectedCourses} />
            ) : tab === 'group' ? (
              <GroupPlanner />
            ) : (
              <Settings />
            )}
          </>
        )}
      </main>
    </div>
  )
}
