import { useEffect, useState } from 'react'

export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
}: {
  label: string
  confirmLabel: string
  onConfirm: () => void
}) {
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    if (!confirming) return
    const timeout = setTimeout(() => setConfirming(false), 3000)
    return () => clearTimeout(timeout)
  }, [confirming])

  return (
    <button
      type="button"
      onClick={() => {
        if (confirming) {
          setConfirming(false)
          onConfirm()
        } else {
          setConfirming(true)
        }
      }}
      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
        confirming
          ? 'bg-red-600 text-white hover:bg-red-700'
          : 'border border-red-300 text-red-700 hover:bg-red-50'
      }`}
    >
      {confirming ? confirmLabel : label}
    </button>
  )
}
