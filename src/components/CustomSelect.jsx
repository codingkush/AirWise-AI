import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export default function CustomSelect({ value, onChange, options, ariaLabel, disabled = false }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const triggerRef = useRef(null)
  const listId = useId()
  const optionIdPrefix = useId()

  const normalized = options.map((opt) => (
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  ))
  const selected = normalized.find((opt) => opt.value === value) || normalized[0]
  const currentIndex = normalized.findIndex((opt) => opt.value === value)

  function optionId(idx) {
    return `${optionIdPrefix}-opt-${idx}`
  }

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
        triggerRef.current?.focus()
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
    } else if (event.key === 'Home' && open) {
      event.preventDefault()
      if (normalized[0]) onChange(normalized[0].value)
    } else if (event.key === 'End' && open) {
      event.preventDefault()
      const last = normalized[normalized.length - 1]
      if (last) onChange(last.value)
    }
  }

  const activeDescendant = open && currentIndex >= 0 ? optionId(currentIndex) : undefined

  return (
    <div className={`custom-select ${open ? 'open' : ''}`} ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className="custom-select-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-activedescendant={activeDescendant}
        disabled={disabled}
        onClick={() => !disabled && setOpen((curr) => !curr)}
        onKeyDown={handleKeyDown}
      >
        <span>{selected?.label || ''}</span>
        <ChevronDown size={15} className={open ? 'rotated' : ''} aria-hidden="true" />
      </button>
      {open && (
        <ul id={listId} role="listbox" className="custom-select-menu" aria-label={ariaLabel}>
          {normalized.map((opt, idx) => {
            const isSelected = opt.value === value
            return (
              <li
                key={opt.value}
                id={optionId(idx)}
                role="option"
                aria-selected={isSelected}
                className={isSelected ? 'selected' : ''}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  onChange(opt.value)
                  setOpen(false)
                  triggerRef.current?.focus()
                }}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={13} aria-hidden="true" />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
