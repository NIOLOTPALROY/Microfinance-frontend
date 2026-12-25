import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import useAuth from '../hooks/useAuth'

function SignInForm() {
  const [showPassword, setShowPassword] = useState(false)
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [mode, setMode] = useState<'login' | 'forgot-password'>('login')
  const [feedback, setFeedback] = useState('')
  const [validationError, setValidationError] = useState('')
  const {
    login,
    forgotPassword,
    isAuthenticating,
    isSendingPasswordReset,
    error,
    clearError,
  } = useAuth()

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    clearError()
    setValidationError('')
    setFeedback('')

    if (!email) {
      setValidationError('Enter your work email.')
      return
    }

    await login({ email, password })
  }

  function updateCapsLock(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLockOn(event.getModifierState('CapsLock'))
  }

  async function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    clearError()
    setValidationError('')
    setFeedback('')

    if (!email) {
      setValidationError('Enter your work email.')
      return
    }

    const sent = await forgotPassword({ email })
    if (sent) {
      setFeedback('If an account matches, recovery instructions will be sent using the contact details on file.')
    }
  }

  return (
    <div className="login-form-wrap">
      <div className="login-form-heading">
        <span className="login-form-heading__tag"><ShieldCheck size={16} aria-hidden="true" />{mode === 'login' ? 'Staff portal' : 'Account recovery'}</span>
        <h2>{mode === 'login' ? 'Welcome back' : 'Reset access'}</h2>
        <p>{mode === 'login' ? 'Sign in to your AM Door To Door workspace.' : 'Enter your work email to request recovery instructions.'}</p>
      </div>

      {mode === 'login' ? (
        <form className="login-form" onSubmit={handleLogin} aria-busy={isAuthenticating}>
          <label className="login-field-label" htmlFor="email">Work email</label>
          <div className="login-input-wrap">
            <Mail size={18} aria-hidden="true" />
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              required
              disabled={isAuthenticating}
            />
          </div>

          <div className="login-password-label">
            <label className="login-field-label" htmlFor="password">Password</label>
            <button
              className="login-text-button"
              type="button"
              onClick={() => {
                clearError()
                setValidationError('')
                setFeedback('')
                setMode('forgot-password')
              }}
            >
              Forgot password?
            </button>
          </div>
          <div className="login-input-wrap">
            <LockKeyhole size={18} aria-hidden="true" />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              disabled={isAuthenticating}
              onKeyDown={updateCapsLock}
              onKeyUp={updateCapsLock}
              onBlur={() => setCapsLockOn(false)}
            />
            <button
              className="login-visibility-button"
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              disabled={isAuthenticating}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {capsLockOn && <p className="login-caps-warning" role="status">Caps Lock is on</p>}

          <button className="login-submit-button" type="submit" disabled={isAuthenticating}>
            <span>{isAuthenticating ? 'Signing in…' : 'Sign in'}</span>
            {isAuthenticating ? <LoaderCircle className="login-spinner" size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
          </button>
          {(validationError || error) && <p className="login-form-message login-form-message--error" role="alert">{validationError || error}</p>}
          <div className="login-note">
            <ShieldCheck size={18} aria-hidden="true" />
            <span>Never share your password with anyone.</span>
          </div>
          {/* TODO: Replace the existing support email with the support route when one is available. */}
          <p className="login-help">Trouble signing in? <a href="mailto:support@doortodoor.com">Contact support</a></p>
        </form>
      ) : (
        <form className="login-form login-recovery-form" onSubmit={handleForgotPassword} aria-busy={isSendingPasswordReset}>
          <label className="login-field-label" htmlFor="recovery-email">Work email</label>
          <div className="login-input-wrap">
            <Mail size={18} aria-hidden="true" />
            <input
              id="recovery-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              required
              disabled={isSendingPasswordReset}
            />
          </div>
          <button className="login-submit-button" type="submit" disabled={isSendingPasswordReset}>
            <span>{isSendingPasswordReset ? 'Sending request…' : 'Request recovery instructions'}</span>
            {isSendingPasswordReset ? <LoaderCircle className="login-spinner" size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
          </button>
          {(validationError || error) && <p className="login-form-message login-form-message--error" role="alert">{validationError || error}</p>}
          {feedback && <p className="login-form-message login-form-message--success" role="status">{feedback}</p>}
          <button
            className="login-recovery-back"
            type="button"
            onClick={() => {
              clearError()
              setValidationError('')
              setFeedback('')
              setMode('login')
            }}
          >
            <ArrowLeft size={14} /> Back to sign in
          </button>
          <div className="login-note">
            <ShieldCheck size={18} aria-hidden="true" />
            <span>We show the same confirmation whether or not an account matches the details entered.</span>
          </div>
        </form>
      )}
    </div>
  )
}

export default SignInForm
