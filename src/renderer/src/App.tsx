import { useEffect, useRef, useState } from 'react'
import Login from './screens/Login'
import Semester from './screens/Semester'
import SelectCourses from './screens/SelectCourses'
import Planner from './screens/Planner'
import Settings from './screens/Settings'
import GroupPlanner from './screens/GroupPlanner'
import { DonateButton, DonateDialog, DonateToast } from './components/Donate'
import UpdateBanner from './components/UpdateBanner'
import type { UpdateStatus } from '@shared/ipc'
import { defaultSelectedCodes } from './selection'

type Tab = 'semester' | 'select' | 'planner' | 'group' | 'settings'

export default function App(): React.JSX.Element {
  const [version, setVersion] = useState('0.1.0')
  const [loggedIn, setLoggedIn] = useState(false)
  const [tab, setTab] = useState<Tab>('semester')
  const [selectedCourses, setSelectedCourses] = useState<string[]>([])
  const [bootstrapError, setBootstrapError] = useState<string | null>(null)
  const [bootstrapNotice, setBootstrapNotice] = useState<string | null>(null)
  const [bootstrapNonce, setBootstrapNonce] = useState(0)
  const [dataReady, setDataReady] = useState(false)
  const [authNotice, setAuthNotice] = useState<string | null>(null)
  const [donateOpen, setDonateOpen] = useState(false)
  const [donateToast, setDonateToast] = useState(false)
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({ state: 'idle' })
  const [dismissedUpdateVersion, setDismissedUpdateVersion] = useState<string | null>(null)
  const forceRefresh = useRef(false)

  useEffect(() => {
    let alive = true
    const unsubscribe = window.api?.onUpdateStatus?.((status) => {
      if (alive) setUpdateStatus(status)
    })
    window.api
      ?.getUpdateStatus?.()
      .then((status) => {
        if (alive) setUpdateStatus(status)
      })
      .catch(() => undefined)
    return () => {
      alive = false
      unsubscribe?.()
    }
  }, [])

  async function switchAccount(): Promise<{ ok: boolean; message?: string }> {
    try {
      const result = (await window.api?.switchAccount()) ?? { ok: false }
      if (result.ok) {
        setAuthNotice('Đã đăng xuất. Vui lòng đăng nhập bằng tài khoản khác.')
        setLoggedIn(false)
        setDataReady(false)
        setSelectedCourses([])
        setBootstrapError(null)
        setBootstrapNotice(null)
      }
      return result
    } catch {
      return { ok: false, message: 'Không kết nối được với ứng dụng để đổi tài khoản.' }
    }
  }

  useEffect(() => {
    const unsubscribe = window.api?.onAuthExpired?.(() => {
      setAuthNotice('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
      setLoggedIn(false)
      setDataReady(false)
      setBootstrapError(null)
      setBootstrapNotice(null)
      setSelectedCourses([])
    })
    return () => {
      unsubscribe?.()
    }
  }, [])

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
    setBootstrapError(null)
    setBootstrapNotice(null)
    window.api
      ?.bootstrapData({ refresh: forceRefresh.current })
      .then((result) => {
        if (!alive) return
        if (!result.ok) {
          if (result.sessionExpired) {
            setAuthNotice(result.message ?? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
            setLoggedIn(false)
            setDataReady(false)
            return
          }
          setBootstrapError(result.message ?? 'Không tải được dữ liệu học kỳ.')
          setDataReady(false)
          return
        }
        setDataReady(true)
        const parts: string[] = []
        if (result.noClasses && result.noClasses.length > 0) {
          parts.push(
            `Theo dữ liệu từ Vimaru, ${result.noClasses.length} môn chưa mở lớp trong đợt này: ${result.noClasses.join(', ')}.`
          )
        }
        if (result.failed && result.failed.length > 0) {
          parts.push(`Chưa tải được lớp của: ${result.failed.join(', ')}.`)
        }
        if (parts.length > 0) {
          setBootstrapNotice(
            `Đã tải ${result.loaded ?? 0}/${result.total ?? 0} môn có lớp của ${
              result.semester ?? 'học kỳ'
            }. ${parts.join(' ')}`
          )
        }
      })
      .catch(() => {
        if (alive) {
          setBootstrapError('Không kết nối được với ứng dụng để tải dữ liệu.')
          setDataReady(false)
        }
      })
      .finally(() => {
        if (alive) {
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
        <div className="app-header-main">
          <h1>VIMARU TKB</h1>
          <span className="app-version">v{version}</span>
        </div>
        <div className="app-header-right">
          <DonateButton onOpen={() => setDonateOpen(true)} />
        </div>
      </header>
      {updateStatus.state === 'downloaded' && updateStatus.version !== dismissedUpdateVersion && (
        <UpdateBanner
          status={updateStatus}
          onInstall={() => {
            void window.api.installUpdate()
          }}
          onDismiss={() => setDismissedUpdateVersion(updateStatus.version ?? '')}
        />
      )}
      {loggedIn && dataReady && (
        <nav className="app-tabs">
          <button
            type="button"
            className={tab === 'semester' ? 'active' : ''}
            onClick={() => setTab('semester')}
          >
            Môn học của tôi
          </button>
          <button
            type="button"
            className={tab === 'select' ? 'active' : ''}
            onClick={() => setTab('select')}
          >
            Chọn môn đăng ký
          </button>
          <button
            type="button"
            className={tab === 'planner' ? 'active' : ''}
            onClick={() => setTab('planner')}
          >
            Xếp thời khóa biểu
          </button>
          <button
            type="button"
            className={tab === 'group' ? 'active' : ''}
            onClick={() => setTab('group')}
          >
            Xếp lịch nhóm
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
          <>
            {authNotice && (
              <p className="notice warn" role="status">
                {authNotice}
              </p>
            )}
            <Login
              onSuccess={() => {
                setAuthNotice(null)
                forceRefresh.current = true
                setLoggedIn(true)
              }}
            />
          </>
        ) : !dataReady ? (
          bootstrapError ? (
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
                <button
                  type="button"
                  onClick={() => {
                    setAuthNotice('Vui lòng đăng nhập lại.')
                    setLoggedIn(false)
                  }}
                >
                  Đăng nhập lại
                </button>
              </div>
            </section>
          ) : (
            <section className="card" aria-live="polite">
              <h2>Đang tải dữ liệu…</h2>
              <p className="muted">
                Đang tải chương trình và toàn bộ lớp của các môn trong học kỳ hiện tại, bao gồm lịch
                học và giảng viên. Các học kỳ khác sẽ tự tải khi bạn chọn môn. Bạn không cần thao
                tác tải.
              </p>
            </section>
          )
        ) : (
          <>
            {bootstrapNotice && <p className="notice warn">{bootstrapNotice}</p>}
            {tab === 'semester' ? (
              <Semester onReauth={() => setLoggedIn(false)} />
            ) : tab === 'select' ? (
              <SelectCourses selected={selectedCourses} onChange={setSelectedCourses} />
            ) : tab === 'planner' ? (
              <Planner
                selectedCourses={selectedCourses}
                onDonationPrompt={() => setDonateToast(true)}
              />
            ) : tab === 'group' ? (
              <GroupPlanner />
            ) : (
              <Settings onSwitchAccount={switchAccount} />
            )}
          </>
        )}
      </main>

      <DonateDialog
        open={donateOpen}
        onClose={() => setDonateOpen(false)}
        onDismissForever={() => {
          void window.api.dismissDonationNotices()
          setDonateOpen(false)
          setDonateToast(false)
        }}
      />
      <DonateToast
        open={donateToast}
        onOpenDialog={() => {
          setDonateToast(false)
          setDonateOpen(true)
        }}
        onDismiss={() => setDonateToast(false)}
        onDismissForever={() => {
          void window.api.dismissDonationNotices()
          setDonateToast(false)
        }}
      />
    </div>
  )
}
