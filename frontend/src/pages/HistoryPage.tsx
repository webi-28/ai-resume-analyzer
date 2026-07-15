import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  History,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Briefcase,
  AlertCircle,
  Inbox,
  Loader2,
} from 'lucide-react'
import { getHistory } from '../api'
import type { HistoryItem, HistoryResponse } from '../types'

function ScoreBadge({ score }: { score: number }) {
  let cls = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  if (score < 70) cls = 'bg-amber-500/10 text-amber-400 border-amber-500/20'
  if (score < 50) cls = 'bg-red-500/10 text-red-400 border-red-500/20'

  return (
    <span className={`badge border ${cls} font-bold tabular-nums`} aria-label={`ATS score: ${score}`}>
      {score}
    </span>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

export default function HistoryPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<HistoryResponse | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadPage = useCallback(async (p: number) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getHistory(p, 10)
      setData(result)
      setPage(p)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPage(1)
  }, [loadPage])

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-navy-800 border border-navy-700">
          <History size={20} className="text-slate-400" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-white">Analysis History</h1>
          {data && (
            <p className="text-sm text-slate-500">
              {data.total} {data.total === 1 ? 'analysis' : 'analyses'} total
            </p>
          )}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div
          role="status"
          aria-label="Loading history"
          className="flex items-center justify-center gap-3 py-16 text-slate-500"
        >
          <Loader2 size={20} className="animate-spin" aria-hidden="true" />
          Loading history…
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div role="alert" className="card border border-red-500/20 bg-red-500/5 p-5 flex items-start gap-3">
          <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-red-300 mb-1">Failed to load history</p>
            <p className="text-sm text-slate-400">{error}</p>
            <button
              type="button"
              onClick={() => loadPage(page)}
              className="mt-3 text-xs text-emerald-400 underline"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && data?.items.length === 0 && (
        <div className="card p-12 flex flex-col items-center gap-4 text-center">
          <Inbox size={40} className="text-slate-600" aria-hidden="true" />
          <div>
            <p className="text-base font-semibold text-slate-400 mb-1">No analyses yet</p>
            <p className="text-sm text-slate-600">Upload a resume on the Analyze page to get started.</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn-primary mt-2"
          >
            Analyze a Resume
          </button>
        </div>
      )}

      {/* List */}
      {!loading && !error && data && data.items.length > 0 && (
        <>
          <ul className="space-y-3" aria-label="Past analyses">
            {data.items.map((item: HistoryItem) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/analysis/${item.id}`)}
                  className="w-full card p-4 flex items-center gap-4 hover:border-emerald-500/30 hover:bg-navy-700/50 transition-all text-left group"
                  aria-label={`View analysis for ${item.filename}, score ${item.ats_score}`}
                >
                  <ScoreBadge score={item.ats_score} />

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {item.filename}
                    </p>
                    <div className="flex flex-wrap gap-3 mt-0.5 text-xs text-slate-500">
                      <span>{formatDate(item.created_at)}</span>
                      {item.has_job_description && (
                        <span className="flex items-center gap-1 text-amber-600">
                          <Briefcase size={10} aria-hidden="true" />
                          With JD
                        </span>
                      )}
                      {item.keyword_match_pct != null && (
                        <span>{Math.round(item.keyword_match_pct)}% keyword match</span>
                      )}
                    </div>
                  </div>

                  <ExternalLink
                    size={15}
                    className="text-slate-600 group-hover:text-slate-400 transition-colors shrink-0"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>

          {/* Pagination */}
          {data.total_pages > 1 && (
            <nav
              className="flex items-center justify-between pt-2"
              aria-label="Pagination"
            >
              <button
                type="button"
                onClick={() => loadPage(page - 1)}
                disabled={page === 1}
                className="btn-ghost disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} aria-hidden="true" />
                Previous
              </button>
              <span className="text-sm text-slate-500">
                Page {page} of {data.total_pages}
              </span>
              <button
                type="button"
                onClick={() => loadPage(page + 1)}
                disabled={page === data.total_pages}
                className="btn-ghost disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label="Next page"
              >
                Next
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
