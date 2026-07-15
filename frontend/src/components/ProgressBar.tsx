interface Props {
  percent: number
  label?: string
  className?: string
}

export default function ProgressBar({ percent, label, className = '' }: Props) {
  const clamped = Math.max(0, Math.min(100, percent))

  return (
    <div className={`w-full ${className}`} role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Upload progress'}>
      {label && (
        <div className="flex justify-between mb-1.5">
          <span className="text-xs text-slate-400">{label}</span>
          <span className="text-xs font-medium text-slate-300">{clamped}%</span>
        </div>
      )}
      <div className="w-full h-1.5 bg-navy-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-emerald-500 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
