import type { ReactNode } from 'react'
import { CheckCircle2, AlertTriangle, Lightbulb, AlertCircle } from 'lucide-react'

type Variant = 'success' | 'warning' | 'info' | 'danger'

interface Props {
  title: string
  items: string[]
  variant: Variant
  emptyMessage?: string
  icon?: ReactNode
}

const VARIANT_STYLES: Record<Variant, { iconBg: string; dot: string; border: string; icon: ReactNode }> = {
  success: {
    iconBg: 'bg-emerald-500/15',
    dot: 'bg-emerald-500',
    border: 'border-emerald-500/20',
    icon: <CheckCircle2 size={18} className="text-emerald-400" aria-hidden="true" />,
  },
  warning: {
    iconBg: 'bg-amber-500/15',
    dot: 'bg-amber-500',
    border: 'border-amber-500/20',
    icon: <AlertTriangle size={18} className="text-amber-400" aria-hidden="true" />,
  },
  info: {
    iconBg: 'bg-blue-500/15',
    dot: 'bg-blue-500',
    border: 'border-blue-500/20',
    icon: <Lightbulb size={18} className="text-blue-400" aria-hidden="true" />,
  },
  danger: {
    iconBg: 'bg-red-500/15',
    dot: 'bg-red-500',
    border: 'border-red-500/20',
    icon: <AlertCircle size={18} className="text-red-400" aria-hidden="true" />,
  },
}

export default function FeedbackCard({
  title,
  items,
  variant,
  emptyMessage = 'None detected.',
  icon,
}: Props) {
  const styles = VARIANT_STYLES[variant]

  return (
    <div className={`card p-5 border ${styles.border} flex flex-col gap-4`}>
      <div className="flex items-center gap-3">
        <span className={`flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-lg ${styles.iconBg}`}>
          {icon ?? styles.icon}
        </span>
        <h3 className="text-sm font-semibold text-white">
          {title}
          <span className="ml-2 text-xs font-normal text-slate-500">
            ({items.length})
          </span>
        </h3>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500 pl-11">{emptyMessage}</p>
      ) : (
        <ul className="space-y-2.5" aria-label={title}>
          {items.map((item, i) => (
            <li key={i} className="flex gap-3 text-sm text-slate-300 leading-relaxed">
              <span
                className={`flex-shrink-0 w-1.5 h-1.5 rounded-full mt-2 ${styles.dot}`}
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
