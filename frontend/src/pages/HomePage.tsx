import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Sparkles, AlertCircle, ArrowRight } from 'lucide-react'
import FileUpload from '../components/FileUpload'
import JobDescriptionInput from '../components/JobDescriptionInput'
import ProgressBar from '../components/ProgressBar'
import { SkeletonDashboard } from '../components/SkeletonLoader'
import ResultsDashboard from '../components/ResultsDashboard'
import ErrorBoundary from '../components/ErrorBoundary'
import { uploadResume, analyzeResume } from '../api'
import type { UploadResponse, AnalysisResult, UploadStep } from '../types'

const STEP_MESSAGES: Record<UploadStep, string> = {
  idle: '',
  uploading: 'Uploading your resume…',
  uploaded: 'Resume received. Ready to analyze.',
  analyzing: 'AI is analyzing your resume — this may take up to 30 seconds…',
  done: '',
  error: '',
}

export default function HomePage() {
  const navigate = useNavigate()

  const [step, setStep] = useState<UploadStep>('idle')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadData, setUploadData] = useState<UploadResponse | null>(null)
  const [jobDescription, setJobDescription] = useState('')
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleFileSelected = useCallback(async (file: File) => {
    setStep('uploading')
    setUploadProgress(0)
    setErrorMessage(null)
    setAnalysisResult(null)
    setUploadData(null)

    try {
      const result = await uploadResume(file, setUploadProgress)
      setUploadData(result)
      setStep('uploaded')
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Upload failed.')
      setStep('error')
    }
  }, [])

  const handleClearFile = useCallback(() => {
    setStep('idle')
    setUploadData(null)
    setAnalysisResult(null)
    setErrorMessage(null)
    setUploadProgress(0)
  }, [])

  const handleAnalyze = async () => {
    if (!uploadData) return
    setStep('analyzing')
    setErrorMessage(null)

    try {
      const result = await analyzeResume(uploadData.document_id, jobDescription || undefined)
      setAnalysisResult(result)
      setStep('done')
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Analysis failed.')
      setStep('error')
    }
  }

  const handleReset = () => {
    setStep('idle')
    setUploadData(null)
    setAnalysisResult(null)
    setErrorMessage(null)
    setUploadProgress(0)
    setJobDescription('')
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Hero */}
      {step === 'idle' && (
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center gap-2 badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-4">
            <Sparkles size={13} aria-hidden="true" />
            AI-Powered ATS Analysis
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-3">
            How strong is your resume?
          </h1>
          <p className="text-slate-400 text-base max-w-lg mx-auto">
            Upload your PDF and get an instant ATS compatibility score, skill gap
            analysis, and actionable improvements — powered by Claude AI.
          </p>
        </div>
      )}

      {/* Upload area — shown until analysis is done */}
      {step !== 'done' && step !== 'analyzing' && (
        <div className="space-y-4">
          <FileUpload
            onFileSelected={handleFileSelected}
            disabled={step === 'uploading'}
            uploadedFilename={uploadData?.filename}
            onClear={handleClearFile}
          />

          {/* Upload progress */}
          {step === 'uploading' && (
            <ProgressBar percent={uploadProgress} label="Uploading…" />
          )}
        </div>
      )}

      {/* Job description — shown once file is uploaded */}
      {(step === 'uploaded' || step === 'error') && uploadData && (
        <JobDescriptionInput
          value={jobDescription}
          onChange={setJobDescription}
          disabled={false}
        />
      )}

      {/* Analyze button */}
      {step === 'uploaded' && uploadData && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleAnalyze}
            className="btn-primary text-base px-8 py-3"
            aria-label="Start AI analysis of your resume"
          >
            Analyze My Resume
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Status message */}
      {STEP_MESSAGES[step] && step !== 'error' && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 text-sm text-slate-400 py-2"
        >
          {(step === 'uploading' || step === 'analyzing') && (
            <Loader2 size={16} className="animate-spin text-emerald-400" aria-hidden="true" />
          )}
          {STEP_MESSAGES[step]}
        </div>
      )}

      {/* Error state */}
      {step === 'error' && errorMessage && (
        <div
          role="alert"
          className="card border border-red-500/20 bg-red-500/5 p-5 flex items-start gap-3"
        >
          <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-red-300 mb-1">Analysis failed</p>
            <p className="text-sm text-slate-400">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs text-slate-500 hover:text-slate-300 underline shrink-0"
          >
            Start over
          </button>
        </div>
      )}

      {/* Skeleton while analyzing */}
      {step === 'analyzing' && <SkeletonDashboard />}

      {/* Results */}
      {step === 'done' && analysisResult && (
        <ErrorBoundary>
          <div className="space-y-4">
            <ResultsDashboard result={analysisResult} />
            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost text-slate-500"
              >
                Analyze another resume
              </button>
              <button
                type="button"
                onClick={() => navigate('/history')}
                className="btn-ghost"
              >
                View history
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </ErrorBoundary>
      )}
    </div>
  )
}
