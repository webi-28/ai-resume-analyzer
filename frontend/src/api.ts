/**
 * Typed API client — all backend calls go through here.
 * Uses the Vite proxy (/api → http://localhost:8000) in dev,
 * or VITE_API_BASE_URL in production.
 */
import axios, { AxiosError } from 'axios'
import type { UploadResponse, AnalysisResult, HistoryResponse } from './types'

const BASE = import.meta.env.VITE_API_BASE_URL ?? ''

const http = axios.create({
  baseURL: BASE,
  timeout: 120_000, // AI analysis can take up to ~60 s
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function extractErrorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { detail?: string; error?: string } | undefined
    return data?.detail ?? data?.error ?? err.message ?? 'Unknown error'
  }
  if (err instanceof Error) return err.message
  return String(err)
}

// ---------------------------------------------------------------------------
// Upload
// ---------------------------------------------------------------------------
export async function uploadResume(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<UploadResponse> {
  const form = new FormData()
  form.append('file', file)

  try {
    const { data } = await http.post<UploadResponse>('/api/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (e.total) onProgress?.(Math.round((e.loaded / e.total) * 100))
      },
    })
    return data
  } catch (err) {
    throw new Error(extractErrorMessage(err))
  }
}

// ---------------------------------------------------------------------------
// Analyze
// ---------------------------------------------------------------------------
export async function analyzeResume(
  documentId: number,
  jobDescription?: string,
): Promise<AnalysisResult> {
  try {
    const { data } = await http.post<AnalysisResult>('/api/analyze', {
      document_id: documentId,
      job_description: jobDescription?.trim() || undefined,
    })
    return data
  } catch (err) {
    throw new Error(extractErrorMessage(err))
  }
}

// ---------------------------------------------------------------------------
// Analysis by ID
// ---------------------------------------------------------------------------
export async function getAnalysis(analysisId: number): Promise<AnalysisResult> {
  try {
    const { data } = await http.get<AnalysisResult>(`/api/analysis/${analysisId}`)
    return data
  } catch (err) {
    throw new Error(extractErrorMessage(err))
  }
}

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------
export async function getHistory(page = 1, pageSize = 10): Promise<HistoryResponse> {
  try {
    const { data } = await http.get<HistoryResponse>('/api/history', {
      params: { page, page_size: pageSize },
    })
    return data
  } catch (err) {
    throw new Error(extractErrorMessage(err))
  }
}
