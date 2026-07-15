import { useNavigate } from 'react-router-dom'
import { FileQuestion, Home } from 'lucide-react'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-6 text-center">
      <span className="flex items-center justify-center w-20 h-20 rounded-2xl bg-navy-800 border border-navy-700">
        <FileQuestion size={36} className="text-slate-500" aria-hidden="true" />
      </span>
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">404</h1>
        <p className="text-slate-400">This page doesn't exist.</p>
      </div>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="btn-primary"
      >
        <Home size={15} aria-hidden="true" />
        Go home
      </button>
    </div>
  )
}
