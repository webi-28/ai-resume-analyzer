// ---------------------------------------------------------------------------
// Shared TypeScript types that mirror the backend Pydantic schemas
// ---------------------------------------------------------------------------

export interface UploadResponse {
  document_id: number
  filename: string
  raw_text: string
  char_count: number
  extractable: boolean
  message: string
}

export interface AnalysisResult {
  id: number
  resume_id: number
  filename: string
  ats_score: number
  ats_rationale: string | null
  strengths: string[]
  weaknesses: string[]
  extracted_skills: string[]
  missing_skills: string[]
  formatting_issues: string[]
  job_description: string | null
  keyword_match_pct: number | null
  created_at: string
}

export interface HistoryItem {
  id: number
  resume_id: number
  filename: string
  ats_score: number
  keyword_match_pct: number | null
  has_job_description: boolean
  created_at: string
}

export interface HistoryResponse {
  items: HistoryItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface ApiError {
  error: string
  detail?: string
}

// UI states
export type UploadStep = 'idle' | 'uploading' | 'uploaded' | 'analyzing' | 'done' | 'error'
