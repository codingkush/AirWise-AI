import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export default function CustomSelect({ value, onChange, options, ariaLabel, disabled = false }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const listId = useId()

  const normalized = options.map((opt) => (
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  ))
  const selected = normalized.find((opt) => opt.value === value) || normalized[0]

  useEffect(() => {
    if (!open) return
    function handleOutside(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  function handleKeyDown(event) {
    if (disabled) return
    const currentIndex = normalized.findIndex((opt) => opt.value === value)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
      } else {
        const next = normalized[(currentIndex + 1) % normalized.length]
        if (next) onChange(next.value)
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
      } else {
        const prev = normalized[(currentIndex - 1 + normalized.length) % normalized.length]
        if (prev) onChange(prev.value)
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setOpen((curr) => !curr)
    }
  }

  return (
    <div className={`custom-select ${open ? 'open' : ''}`} ref={wrapRef}>
      <button
        type="button"
        className="custom-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => !disabled && setOpen((curr) => !curr)}
        onKeyDown={handleKeyDown}
      >
        <span>{selected?.label || ''}</span>
        <ChevronDown size={15} className={open ? 'rotated' : ''} />
      </button>
      {open && (
        <ul id={listId} role="listbox" className="custom-select-menu">
          {normalized.map((opt) => {
            const isSelected = opt.value === value
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                className={isSelected ? 'selected' : ''}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  onChange(opt.value)
                  setOpen(false)
                }}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={13} />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
