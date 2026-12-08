import { useEffect, useState } from 'react'
import Login from './screens/Login'
import Semester from './screens/Semester'

export default function App(): React.JSX.Element {
  const [version, setVersion] = useState('0.1.0')
  const [loggedIn, setLoggedIn] = useState(false)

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
      <main className="app-main">{loggedIn ? <Semester /> : <Login onSuccess={() => setLoggedIn(true)} />}</main>
    </div>
  )
}
