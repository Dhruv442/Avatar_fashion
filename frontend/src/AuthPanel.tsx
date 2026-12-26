import { useEffect, useState, type FormEvent } from 'react'
import { LogIn, LogOut, ShieldCheck, UserRound } from 'lucide-react'
import { getSession, register, signIn, signOut, type Customer } from './auth'

type Props = { user: Customer | null; onUser: (user: Customer | null) => void }

export default function AuthPanel({ user, onUser }: Props) {
  const [mode, setMode] = useState<'login'|'register'>('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    getSession(controller.signal).then(session=>onUser(session.user)).catch(e=>{if(e.name!=='AbortError') setError(e.message)})
    return ()=>controller.abort()
  }, [onUser])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (mode==='register' && password!==passwordConfirm) { setError('Passwords do not match.'); return }
    setBusy(true); setError(''); setNotice('')
    try {
      const result = mode==='register' ? await register({username,email,password,passwordConfirm}) : await signIn({username,password})
      onUser(result.user); setNotice(mode==='register'?'Account created.':'Signed in successfully.')
      setPassword('');setPasswordConfirm('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Account request failed.') }
    finally { setBusy(false) }
  }
  async function logout() {
    setBusy(true);setError('');setNotice('')
    try { const result=await signOut();onUser(result.user);setNotice('You have signed out.');setPassword('');setPasswordConfirm('') }
    catch(e){setError(e instanceof Error?e.message:'Sign-out failed.')}
    finally {setBusy(false)}
  }
  function changeMode(next: 'login'|'register') {setMode(next);setError('');setNotice('');setPassword('');setPasswordConfirm('')}

  return <section className="auth-panel">
    <p className="eyebrow">AVATAR / YOUR ACCOUNT</p>
    <span className="account-emblem"><UserRound size={25}/></span>
    {user ? <>
      <h2>Hey, {user.username}.</h2>
      <p className="auth-description">You're signed in to your AVATAR learning account.</p>
      <div className="account-details"><span>USERNAME</span><strong>{user.username}</strong><span>EMAIL</span><strong>{user.email || 'Not set'}</strong></div>
      <button className="outline-button auth-submit" disabled={busy} onClick={logout}><LogOut size={17}/> {busy?'Signing out…':'Sign out'}</button>
    </> : <>
      <h2>{mode==='login'?'Welcome back.':'Join the edit.'}</h2>
      <p className="auth-description">{mode==='login'?'Sign in with your AVATAR username.':'Create a demo customer account. Use a unique test password.'}</p>
      <div className="auth-tabs" aria-label="Account mode">
        <button type="button" aria-pressed={mode==='login'} onClick={()=>changeMode('login')}>Sign in</button>
        <button type="button" aria-pressed={mode==='register'} onClick={()=>changeMode('register')}>Create account</button>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <label>Username<input autoComplete="username" placeholder="Choose your username" required maxLength={150} value={username} onChange={e=>setUsername(e.target.value)}/></label>
        {mode==='register' && <label>Email<input type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></label>}
        <label>Password<input type="password" autoComplete={mode==='register'?'new-password':'current-password'} required maxLength={1024} value={password} onChange={e=>setPassword(e.target.value)}/></label>
        {mode==='register' && <label>Confirm password<input type="password" autoComplete="new-password" required maxLength={1024} value={passwordConfirm} onChange={e=>setPasswordConfirm(e.target.value)}/></label>}
        <button className="dark-button auth-submit" disabled={busy} type="submit"><LogIn size={17}/>{busy?'Please wait…':mode==='login'?'Sign in':'Create account'}</button>
      </form>
    </>}
    {notice && <p className="auth-notice" role="status">{notice}</p>}
    {error && <p className="auth-error" role="alert">{error}</p>}
    <p className="auth-security"><ShieldCheck size={17}/> Django session authentication. No real payments.</p>
  </section>
}
