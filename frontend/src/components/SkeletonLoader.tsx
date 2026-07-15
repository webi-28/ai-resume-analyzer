/**
 * Skeleton loading placeholders shown while AI analysis runs.
 */
export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="card p-6 space-y-3" aria-hidden="true">
      <div className="skeleton h-4 w-1/3 rounded" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-3 rounded" style={{ width: `${70 + (i % 3) * 10}%` }} />
      ))}
    </div>
  )
}

export function SkeletonGauge() {
  return (
    <div className="card p-8 flex flex-col items-center gap-4" aria-hidden="true">
      <div className="skeleton w-48 h-48 rounded-full" />
      <div className="skeleton h-4 w-32 rounded" />
      <div className="skeleton h-3 w-48 rounded" />
      <div className="skeleton h-3 w-40 rounded" />
    </div>
  )
}

export function SkeletonDashboard() {
  return (
    <div className="space-y-6 animate-fade-in" aria-label="Loading analysis results…" aria-busy="true">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SkeletonGauge />
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SkeletonCard rows={4} />
          <SkeletonCard rows={4} />
          <SkeletonCard rows={3} />
          <SkeletonCard rows={3} />
        </div>
      </div>
      <SkeletonCard rows={5} />
      <SkeletonCard rows={4} />
    </div>
  )
}
