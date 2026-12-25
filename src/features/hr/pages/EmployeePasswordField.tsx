import { useEffect, useId, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function EmployeePasswordField({ initial = false, optional = false }: { initial?: boolean; optional?: boolean }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const form = input.current?.form
    const hidePassword = () => setVisible(false)
    form?.addEventListener('reset', hidePassword)
    return () => form?.removeEventListener('reset', hidePassword)
  }, [])
  return (
    <div className="hr-password-control">
      <label htmlFor={id}>{initial ? 'Initial password' : 'Reset password'}</label>
      <span className="hr-password-field">
        <input
          ref={input}
          id={id}
          type={visible ? 'text' : 'password'}
          name="password"
          required={!optional}
          minLength={4}
          maxLength={6}
          pattern=".*\S.*"
          placeholder="4–6 characters"
          title="Use 4 to 6 characters, including at least one non-space character."
          autoComplete="new-password"
          aria-describedby={`${id}-hint`}
        />
        <button
          type="button"
          className="hr-password-visibility"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-controls={id}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
      <small id={`${id}-hint`}>Use 4–6 characters. {optional ? 'Leave blank to keep the current password.' : 'Share it privately with the employee.'}</small>
    </div>
  )
}
