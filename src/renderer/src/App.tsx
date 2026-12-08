import { useEffect, useState } from 'react'

export default function App(): React.JSX.Element {
  const [version, setVersion] = useState('0.1.0')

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
        <p>App desktop lập thời khóa biểu đăng ký học phần (chỉ đọc dữ liệu Vimaru).</p>
      </main>
    </div>
  )
}
