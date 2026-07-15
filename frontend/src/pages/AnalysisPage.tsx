import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, AlertCircle, Loader2 } from 'lucide-react'
import { getAnalysis } from '../api'
import type { AnalysisResult } from '../types'
import ResultsDashboard from '../components/ResultsDashboard'
import ErrorBoundary from '../components/ErrorBoundary'

export default function AnalysisPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const analysisId = Number(id)
    if (!id || isNaN(analysisId)) {
      setError('Invalid analysis ID.')
      setLoading(false)
      return
    }

    getAnalysis(analysisId)
      .then(setResult)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load analysis.'))
      .finally(() => setLoading(false))
  }, [id])

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="btn-ghost -ml-2"
        aria-label="Go back"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back
      </button>

      {loading && (
        <div
          role="status"
          aria-label="Loading analysis"
          className="flex items-center justify-center gap-3 py-16 text-slate-500"
        >
          <Loader2 size={20} className="animate-spin" aria-hidden="true" />
          Loading analysis…
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="card border border-red-500/20 bg-red-500/5 p-5 flex items-start gap-3">
          <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-red-300 mb-1">Could not load analysis</p>
            <p className="text-sm text-slate-400">{error}</p>
          </div>
        </div>
      )}

      {!loading && result && (
        <ErrorBoundary>
          <ResultsDashboard result={result} />
        </ErrorBoundary>
      )}
    </div>
  )
}
