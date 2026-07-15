import { Tag, PlusCircle } from 'lucide-react'

interface Props {
  extractedSkills: string[]
  missingSkills: string[]
}

export default function SkillsTags({ extractedSkills, missingSkills }: Props) {
  const hasAny = extractedSkills.length > 0 || missingSkills.length > 0

  return (
    <div className="card p-5 space-y-5">
      <div className="flex items-center gap-3">
        <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-violet-500/15">
          <Tag size={16} className="text-violet-400" aria-hidden="true" />
        </span>
        <h3 className="text-sm font-semibold text-white">Skills</h3>
      </div>

      {!hasAny && (
        <p className="text-sm text-slate-500">No skills extracted.</p>
      )}

      {extractedSkills.length > 0 && (
        <section aria-label="Skills found in your resume">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2.5">
            Found in resume ({extractedSkills.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {extractedSkills.map((skill) => (
              <span
                key={skill}
                className="badge bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}

      {missingSkills.length > 0 && (
        <section aria-label="Skills missing from your resume">
          <div className="flex items-center gap-2 mb-2.5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Missing / Recommended ({missingSkills.length})
            </p>
            <PlusCircle size={13} className="text-amber-500" aria-hidden="true" />
          </div>
          <div className="flex flex-wrap gap-2">
            {missingSkills.map((skill) => (
              <span
                key={skill}
                className="badge bg-amber-500/10 text-amber-300 border border-amber-500/20"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
