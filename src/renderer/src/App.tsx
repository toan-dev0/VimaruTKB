import { useEffect, useRef, useState } from 'react'
import Login from './screens/Login'
import Semester from './screens/Semester'
import SelectCourses from './screens/SelectCourses'
import Planner from './screens/Planner'
import Settings from './screens/Settings'
import GroupPlanner from './screens/GroupPlanner'
import { DonateButton, DonateDialog, DonateToast } from './components/Donate'
import UpdateBanner from './components/UpdateBanner'
import type { LoginProgress, SemesterView, UpdateStatus } from '@shared/ipc'
import { defaultSelectedCodes, isLegacyDefaultSelection } from './selection'
import { loadSelectedCourses, saveSelectedCourses } from './uiState'

type Tab = 'semester' | 'select' | 'planner' | 'group' | 'settings'

export default function App(): React.JSX.Element {
  const [version, setVersion] = useState('0.1.0')
  const [loggedIn, setLoggedIn] = useState(false)
  const [tab, setTab] = useState<Tab>('semester')
  const [visitedTabs, setVisitedTabs] = useState<Set<Tab>>(() => new Set(['semester']))
  const [regId, setRegId] = useState<string | null>(null)
  const [selectedCourses, setSelectedCourses] = useState<string[]>([])
  const [bootstrapError, setBootstrapError] = useState<string | null>(null)
  const [bootstrapNotice, setBootstrapNotice] = useState<string | null>(null)
  const [bootstrapInfo, setBootstrapInfo] = useState<string | null>(null)
  const [loginProgress, setLoginProgress] = useState<LoginProgress | null>(null)
  const [remainingStatus, setRemainingStatus] = useState<'idle' | 'loading' | 'done' | 'failed'>(
    'idle'
  )
  const [remainingMessage, setRemainingMessage] = useState<string | null>(null)
  const [bootstrapNonce, setBootstrapNonce] = useState(0)
  const [dataReady, setDataReady] = useState(false)
  const [notOpen, setNotOpen] = useState(false)
  const [notOpenMessage, setNotOpenMessage] = useState<string | null>(null)
  const [scheduleBusy, setScheduleBusy] = useState(false)
  const [dataVersion, setDataVersion] = useState(0)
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

  function openTab(next: Tab): void {
    setTab(next)
    setVisitedTabs((previous) => (previous.has(next) ? previous : new Set(previous).add(next)))
  }

  async function switchAccount(): Promise<{ ok: boolean; message?: string }> {
    try {
      const result = (await window.api?.switchAccount()) ?? { ok: false }
      if (result.ok) {
        setAuthNotice('Đã đăng xuất. Vui lòng đăng nhập để tiếp tục.')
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
    const unsubscribe = window.api?.onLoginProgress?.((progress) => setLoginProgress(progress))
    return () => {
      unsubscribe?.()
    }
  }, [])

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
    if (loggedIn) return
    setTab('semester')
    setVisitedTabs(new Set(['semester']))
    setRegId(null)
  }, [loggedIn])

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
      setBootstrapInfo(null)
      setRemainingStatus('idle')
      setRemainingMessage(null)
      setNotOpen(false)
      setNotOpenMessage(null)
      return
    }
    let alive = true
    setBootstrapError(null)
    setBootstrapNotice(null)
    setBootstrapInfo(null)
    setRemainingStatus('idle')
    setRemainingMessage(null)
    setNotOpen(false)
    setNotOpenMessage(null)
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
          if (result.notOpen) {
            setNotOpen(true)
            setNotOpenMessage(
              result.message ??
                'Chưa tới đợt đăng ký. Bạn vẫn có thể vào app; khi đến đợt bấm Cập nhật lịch.'
            )
            setDataReady(true)
            setRegId(null)
            return
          }
          setBootstrapError(result.message ?? 'Không tải được dữ liệu học kỳ.')
          setDataReady(false)
          return
        }
        setNotOpen(false)
        setNotOpenMessage(null)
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
        setRemainingStatus('loading')
        void window.api
          ?.bootstrapData({ remaining: true })
          .then((rest) => {
            if (!alive || !rest) return
            if (!rest.ok) {
              setRemainingStatus('failed')
              setRemainingMessage(
                rest.sessionExpired
                  ? 'Phiên đăng nhập đã hết hạn khi tải các học kỳ còn lại. Dữ liệu kỳ hiện tại vẫn dùng được; đăng nhập lại để tải nốt.'
                  : (rest.message ?? 'Không tải được dữ liệu các học kỳ còn lại.')
              )
              return
            }
            if (rest.failed && rest.failed.length > 0) {
              setRemainingStatus('failed')
              setRemainingMessage(
                `Chưa tải được lớp của: ${rest.failed.join(', ')}. Phiên đăng nhập vẫn được giữ để thử lại.`
              )
              return
            }
            setRemainingStatus('done')
            setRemainingMessage(null)
            setBootstrapInfo(
              rest.stopped
                ? 'Đã tạm dừng tải nền để ưu tiên đăng ký. Phiên đăng nhập vẫn được giữ.'
                : 'Đã tải xong dữ liệu các học kỳ còn lại. Phiên đăng nhập được giữ để bạn xếp lịch và đăng ký.'
            )
          })
          .catch(() => {
            if (!alive) return
            setRemainingStatus('failed')
            setRemainingMessage('Không kết nối được với ứng dụng để tải các học kỳ còn lại.')
          })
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
        const cacheRegId = view.cache.regId || null
        setRegId(cacheRegId)
        const available = new Set(
          view.cache.semesters.flatMap((semester) => semester.courses.map((course) => course.code))
        )
        const stored = cacheRegId ? loadSelectedCourses(cacheRegId) : null
        const firstSemester = view.cache.semesters[0]
        const legacyDefault =
          stored && firstSemester ? isLegacyDefaultSelection(firstSemester, stored) : false
        const restored =
          stored && !legacyDefault ? stored.filter((code) => available.has(code)) : null
        setSelectedCourses((prev) =>
          prev.length > 0 ? prev : (restored ?? defaultSelectedCodes(view.cache?.semesters ?? []))
        )
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [loggedIn, dataReady])

  useEffect(() => {
    if (!dataReady || !regId) return
    saveSelectedCourses(regId, selectedCourses)
  }, [dataReady, regId, selectedCourses])

  function applySemesterView(view: SemesterView): void {
    if (!view.cache) return
    const cache = view.cache
    const cacheRegId = cache.regId || null
    setRegId(cacheRegId)
    setNotOpen(false)
    setNotOpenMessage(null)
    setBootstrapNotice(null)
    setDataVersion((value) => value + 1)
    const available = new Set(
      cache.semesters.flatMap((semester) => semester.courses.map((course) => course.code))
    )
    const stored = cacheRegId ? loadSelectedCourses(cacheRegId) : null
    const firstSemester = cache.semesters[0]
    const legacyDefault =
      stored && firstSemester ? isLegacyDefaultSelection(firstSemester, stored) : false
    const restored = stored && !legacyDefault ? stored.filter((code) => available.has(code)) : null
    setSelectedCourses((prev) =>
      prev.length > 0 ? prev : (restored ?? defaultSelectedCodes(cache.semesters))
    )
  }

  async function refreshSchedule(): Promise<void> {
    setScheduleBusy(true)
    setBootstrapError(null)
    try {
      const result = await window.api.bootstrapData({ refresh: true })
      if (!result.ok) {
        if (result.sessionExpired) {
          setAuthNotice(result.message ?? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
          setLoggedIn(false)
          setDataReady(false)
          return
        }
        if (result.notOpen) {
          setNotOpen(true)
          setNotOpenMessage(
            result.message ??
              'Chưa tới đợt đăng ký. Bạn vẫn có thể vào app; khi đến đợt bấm Cập nhật lịch.'
          )
          setDataReady(true)
          return
        }
        setBootstrapError(result.message ?? 'Không tải được lịch học phần.')
        return
      }
      setDataReady(true)
      applySemesterView(await window.api.getSemester())
      setBootstrapInfo('Đã cập nhật lịch. Phiên đăng nhập được giữ để xếp lịch và đăng ký.')
      setRemainingStatus('loading')
      void window.api
        .bootstrapData({ remaining: true })
        .then((rest) => {
          if (!rest) return
          if (!rest.ok) {
            setRemainingStatus('failed')
            setRemainingMessage(rest.message ?? 'Không tải được các học kỳ còn lại.')
            return
          }
          if (rest.failed && rest.failed.length > 0) {
            setRemainingStatus('failed')
            setRemainingMessage(`Chưa tải được lớp của: ${rest.failed.join(', ')}.`)
            return
          }
          setRemainingStatus('done')
          setRemainingMessage(null)
          setBootstrapInfo(
            rest.stopped
              ? 'Đã tạm dừng tải nền để ưu tiên đăng ký. Phiên đăng nhập vẫn được giữ.'
              : 'Đã tải xong dữ liệu các học kỳ còn lại. Phiên đăng nhập được giữ để bạn xếp lịch và đăng ký.'
          )
        })
        .catch(() => {
          setRemainingStatus('failed')
          setRemainingMessage('Không kết nối được với ứng dụng để tải các học kỳ còn lại.')
        })
    } catch {
      setBootstrapError('Không kết nối được với ứng dụng để tải lịch học phần.')
    } finally {
      setScheduleBusy(false)
    }
  }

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
      {loggedIn && dataReady && notOpen && (
        <div className="notice warn" role="status">
          <p>
            {notOpenMessage ??
              'Chưa tới đợt đăng ký. Bạn vẫn có thể vào app; khi đến đợt bấm Cập nhật lịch.'}
          </p>
          <button type="button" onClick={() => void refreshSchedule()} disabled={scheduleBusy}>
            {scheduleBusy ? 'Đang cập nhật…' : 'Cập nhật lịch'}
          </button>
        </div>
      )}
      {loggedIn && dataReady && (
        <nav className="app-tabs">
          <button
            type="button"
            className={tab === 'semester' ? 'active' : ''}
            onClick={() => openTab('semester')}
          >
            Môn học của tôi
          </button>
          <button
            type="button"
            className={tab === 'select' ? 'active' : ''}
            onClick={() => openTab('select')}
          >
            Chọn môn đăng ký
          </button>
          <button
            type="button"
            className={tab === 'planner' ? 'active' : ''}
            onClick={() => openTab('planner')}
          >
            Xếp thời khóa biểu
          </button>
          <button
            type="button"
            className={tab === 'group' ? 'active' : ''}
            onClick={() => openTab('group')}
          >
            Xếp lịch nhóm
          </button>
          <button
            type="button"
            className={tab === 'settings' ? 'active' : ''}
            onClick={() => openTab('settings')}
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
            <section className="card loading-card" aria-live="polite" aria-busy="true">
              <span className="spinner" aria-hidden="true" />
              <h2>Đang tải dữ liệu…</h2>
              <p className="muted">
                Đang tải chương trình và lớp của học kỳ hiện tại, bao gồm lịch học và giảng viên.
                Các học kỳ còn lại sẽ tự tải tiếp sau khi bạn vào app. Bạn không cần thao tác tải.
              </p>
              <div className="loading-bar" aria-hidden="true" />
              {loginProgress && loginProgress.phase !== 'done' && (
                <p className="notice info" role="status">
                  {loginProgress.phase === 'queue'
                    ? `Bạn đang trong hàng đợi${
                        loginProgress.position ? ` – vị trí ${loginProgress.position}` : ''
                      }.`
                    : loginProgress.message}
                  {loginProgress.detail && <span className="muted"> {loginProgress.detail}</span>}
                </p>
              )}
            </section>
          )
        ) : (
          <>
            {bootstrapNotice && <p className="notice warn">{bootstrapNotice}</p>}
            {bootstrapInfo && <p className="notice success">{bootstrapInfo}</p>}
            {remainingStatus === 'loading' && (
              <p className="notice info" role="status">
                <span className="spinner small" aria-hidden="true" /> Đang tải dữ liệu các học kỳ
                còn lại…
              </p>
            )}
            {remainingStatus === 'failed' && remainingMessage && (
              <p className="notice warn" role="status">
                {remainingMessage}
              </p>
            )}
            {visitedTabs.has('semester') && (
              <div className="tab-panel" hidden={tab !== 'semester'}>
                <Semester
                  onReauth={() => setLoggedIn(false)}
                  onRefreshed={applySemesterView}
                  onRefreshRequest={refreshSchedule}
                  reloadKey={dataVersion}
                />
              </div>
            )}
            {visitedTabs.has('select') && (
              <div className="tab-panel" hidden={tab !== 'select'}>
                <SelectCourses selected={selectedCourses} onChange={setSelectedCourses} />
              </div>
            )}
            {visitedTabs.has('planner') && (
              <div className="tab-panel" hidden={tab !== 'planner'}>
                <Planner
                  selectedCourses={selectedCourses}
                  onDonationPrompt={() => setDonateToast(true)}
                />
              </div>
            )}
            {visitedTabs.has('group') && (
              <div className="tab-panel" hidden={tab !== 'group'}>
                <GroupPlanner reloadKey={dataVersion} />
              </div>
            )}
            {visitedTabs.has('settings') && (
              <div className="tab-panel" hidden={tab !== 'settings'}>
                <Settings onSwitchAccount={switchAccount} />
              </div>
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
