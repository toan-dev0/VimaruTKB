import { useEffect, useState } from 'react'
import Login from './screens/Login'

export default function App(): React.JSX.Element {
  const [version, setVersion] = useState('0.1.0')
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    window.api
      ?.getVersion()
      .then(setVersion)
      .catch(() => undefined)
  }, [])

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>VIMARU TKB</h1>
        <span className="app-version">v{version}</span>
      </header>
      <main className="app-main">
        {loggedIn ? (
          <section className="card">
            <h2>Đã đăng nhập</h2>
            <p className="muted">
              Phiên đã được lưu. Màn hình dữ liệu kỳ học sẽ xuất hiện ở bước tiếp theo.
            </p>
          </section>
        ) : (
          <Login onSuccess={() => setLoggedIn(true)} />
        )}
      </main>
    </div>
  )
}
