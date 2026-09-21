import { useState } from 'react'

export default function PasswordInput({ id, visibilityLabel = 'password', ...props }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="password-control">
      <input {...props} id={id} type={visible ? 'text' : 'password'} />
      <button type="button" className="password-toggle" aria-label={`${visible ? 'Hide' : 'Show'} ${visibilityLabel}`} aria-controls={id} aria-pressed={visible} disabled={props.disabled} onClick={() => setVisible((value) => !value)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{visible && <path d="m3 3 18 18" />}</svg>
      </button>
    </div>
  )
}
