import { useRef, useState, useCallback, type DragEvent, type ChangeEvent } from 'react'
import { Upload, FileText, X, CheckCircle2, AlertCircle } from 'lucide-react'

interface Props {
  onFileSelected: (file: File) => void
  disabled?: boolean
  uploadedFilename?: string
  onClear?: () => void
}

const MAX_MB = 10
const MAX_BYTES = MAX_MB * 1024 * 1024

export default function FileUpload({ onFileSelected, disabled, uploadedFilename, onClear }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)

  const validate = (file: File): string | null => {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      return 'Only PDF files are accepted.'
    }
    if (file.size > MAX_BYTES) {
      return `File is too large (max ${MAX_MB} MB).`
    }
    return null
  }

  const handleFile = useCallback(
    (file: File) => {
      setFileError(null)
      const err = validate(file)
      if (err) {
        setFileError(err)
        return
      }
      onFileSelected(file)
    },
    [onFileSelected],
  )

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    // Reset so same file can be re-selected
    e.target.value = ''
  }

  const handleClear = () => {
    setFileError(null)
    onClear?.()
  }

  // If a file has been successfully uploaded, show confirmation
  if (uploadedFilename) {
    return (
      <div className="card p-5 flex items-center gap-4 animate-fade-in">
        <span className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-xl bg-emerald-600/20">
          <CheckCircle2 size={22} className="text-emerald-400" aria-hidden="true" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{uploadedFilename}</p>
          <p className="text-xs text-slate-400">PDF uploaded successfully</p>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="flex-shrink-0 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-navy-700 transition-colors"
            aria-label="Remove file and upload a different one"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    )
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Upload resume PDF — drag and drop or click to browse"
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) inputRef.current?.click()
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={[
          'relative flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed',
          'p-10 sm:p-16 text-center cursor-pointer select-none transition-all duration-200',
          disabled
            ? 'border-navy-700 opacity-60 cursor-not-allowed'
            : isDragging
              ? 'border-emerald-400 bg-emerald-500/5 scale-[1.01]'
              : 'border-navy-600 hover:border-emerald-500/60 hover:bg-navy-800/50',
        ].join(' ')}
      >
        <span
          className={[
            'flex items-center justify-center w-16 h-16 rounded-2xl transition-colors',
            isDragging ? 'bg-emerald-600/20' : 'bg-navy-700',
          ].join(' ')}
        >
          {isDragging ? (
            <FileText size={32} className="text-emerald-400" aria-hidden="true" />
          ) : (
            <Upload size={32} className="text-slate-400" aria-hidden="true" />
          )}
        </span>

        <div>
          <p className="text-base font-semibold text-white mb-1">
            {isDragging ? 'Drop your PDF here' : 'Drop your resume here'}
          </p>
          <p className="text-sm text-slate-400">
            or{' '}
            <span className="text-emerald-400 font-medium underline underline-offset-2">
              browse files
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-600">PDF only · max {MAX_MB} MB</p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="sr-only"
          onChange={onInputChange}
          disabled={disabled}
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>

      {fileError && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 text-sm text-red-400 px-1"
        >
          <AlertCircle size={15} aria-hidden="true" />
          {fileError}
        </div>
      )}
    </div>
  )
}
