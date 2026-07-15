import { useEffect, useState } from 'react'

interface Props {
  score: number
  rationale?: string | null
  keywordMatch?: number | null
}

function scoreColor(score: number): { stroke: string; text: string; label: string; bg: string } {
  if (score >= 90) return { stroke: '#10b981', text: 'text-emerald-400', label: 'Excellent', bg: 'bg-emerald-500/10' }
  if (score >= 70) return { stroke: '#3b82f6', text: 'text-blue-400', label: 'Good', bg: 'bg-blue-500/10' }
  if (score >= 50) return { stroke: '#f59e0b', text: 'text-amber-400', label: 'Average', bg: 'bg-amber-500/10' }
  if (score >= 30) return { stroke: '#f97316', text: 'text-orange-400', label: 'Poor', bg: 'bg-orange-500/10' }
  return { stroke: '#ef4444', text: 'text-red-400', label: 'Very Poor', bg: 'bg-red-500/10' }
}

export default function ScoreGauge({ score, rationale, keywordMatch }: Props) {
  const [animated, setAnimated] = useState(false)

  // Trigger animation on mount
  useEffect(() => {
    const t = requestAnimationFrame(() => setAnimated(true))
    return () => cancelAnimationFrame(t)
  }, [])

  const size = 200
  const strokeWidth = 14
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  // Gauge is a 75% arc (270 degrees). Offset for remaining portion.
  const arcFraction = 0.75
  const arcLength = circumference * arcFraction
  const gap = circumference * (1 - arcFraction)
  const fillLength = animated ? (score / 100) * arcLength : 0
  const dashOffset = arcLength - fillLength

  const colors = scoreColor(score)

  return (
    <div className="card p-6 flex flex-col items-center gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-500">
        ATS Score
      </h2>

      {/* SVG Gauge */}
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          aria-hidden="true"
          style={{ transform: 'rotate(135deg)' }}
        >
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#1e1b4b"
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${gap}`}
            strokeLinecap="round"
          />
          {/* Fill */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={colors.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${gap}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="gauge-circle"
          />
        </svg>

        {/* Center content */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center"
          aria-label={`ATS score: ${score} out of 100`}
        >
          <span className={`text-5xl font-extrabold leading-none ${colors.text}`}>
            {score}
          </span>
          <span className="text-xs text-slate-500 mt-1">/ 100</span>
          <span className={`mt-2 text-xs font-semibold px-2 py-0.5 rounded-full ${colors.bg} ${colors.text}`}>
            {colors.label}
          </span>
        </div>
      </div>

      {/* Rationale */}
      {rationale && (
        <p className="text-sm text-slate-400 text-center leading-relaxed max-w-xs">
          {rationale}
        </p>
      )}

      {/* Keyword match */}
      {keywordMatch != null && (
        <div className="w-full border-t border-navy-700 pt-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400 font-medium">Keyword Match</span>
            <span className="font-bold text-white">{Math.round(keywordMatch)}%</span>
          </div>
          <div className="w-full h-2 bg-navy-700 rounded-full overflow-hidden" role="progressbar" aria-valuenow={Math.round(keywordMatch)} aria-valuemin={0} aria-valuemax={100} aria-label="Keyword match percentage">
            <div
              className="h-full rounded-full transition-all duration-1000 ease-out"
              style={{
                width: `${animated ? keywordMatch : 0}%`,
                backgroundColor: colors.stroke,
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
