import { useState } from 'react'
import { Briefcase, ChevronDown, ChevronUp } from 'lucide-react'

interface Props {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
}

const MAX_CHARS = 8000

export default function JobDescriptionInput({ value, onChange, disabled }: Props) {
  const [expanded, setExpanded] = useState(false)
  const remaining = MAX_CHARS - value.length
  const isOver = remaining < 0

  return (
    <div className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="w-full flex items-center justify-between gap-3 p-5 text-left hover:bg-navy-700/50 transition-colors"
        aria-expanded={expanded}
        aria-controls="jd-panel"
      >
        <div className="flex items-center gap-3">
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500/20">
            <Briefcase size={16} className="text-amber-400" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-white">Job Description</p>
            <p className="text-xs text-slate-400">
              {value.trim()
                ? 'Added — analysis will include keyword matching'
                : 'Optional — paste to get targeted skill gap analysis'}
            </p>
          </div>
        </div>
        <span className="text-slate-500" aria-hidden="true">
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </span>
      </button>

      {expanded && (
        <div id="jd-panel" className="px-5 pb-5 border-t border-navy-700">
          <label htmlFor="job-description" className="sr-only">
            Paste job description here
          </label>
          <textarea
            id="job-description"
            rows={8}
            value={value}
            onChange={(e) => onChange(e.target.value.slice(0, MAX_CHARS + 100))}
            disabled={disabled}
            placeholder="Paste the job description here…&#10;&#10;The AI will compare your resume against these requirements and highlight skill gaps and keyword matches."
            className={[
              'w-full mt-4 px-4 py-3 rounded-xl bg-navy-900 border text-sm text-slate-200',
              'placeholder:text-slate-600 resize-none transition-colors',
              'disabled:opacity-60 disabled:cursor-not-allowed',
              isOver
                ? 'border-red-500 focus:border-red-400'
                : 'border-navy-600 focus:border-emerald-500',
              'outline-none',
            ].join(' ')}
            aria-describedby="jd-char-count"
          />
          <p
            id="jd-char-count"
            className={`mt-1.5 text-xs text-right ${isOver ? 'text-red-400' : 'text-slate-600'}`}
          >
            {isOver ? `${Math.abs(remaining)} characters over limit` : `${remaining.toLocaleString()} characters remaining`}
          </p>
        </div>
      )}
    </div>
  )
}
