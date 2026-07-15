import { Outlet, NavLink } from 'react-router-dom'
import { FileText, History, Cpu } from 'lucide-react'

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-navy-800 bg-navy-950/90 backdrop-blur-sm">
        <nav
          className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"
          aria-label="Main navigation"
        >
          {/* Logo */}
          <NavLink
            to="/"
            className="flex items-center gap-2.5 font-bold text-white hover:text-emerald-400 transition-colors"
            aria-label="AI Resume Analyzer — home"
          >
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-600">
              <Cpu size={18} aria-hidden="true" />
            </span>
            <span className="hidden sm:block text-sm tracking-tight">
              Resume<span className="text-emerald-400">AI</span>
            </span>
          </NavLink>

          {/* Links */}
          <ul className="flex items-center gap-1" role="list">
            <li>
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `btn-ghost ${isActive ? 'text-white bg-navy-700' : ''}`
                }
              >
                <FileText size={16} aria-hidden="true" />
                <span>Analyze</span>
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/history"
                className={({ isActive }) =>
                  `btn-ghost ${isActive ? 'text-white bg-navy-700' : ''}`
                }
              >
                <History size={16} aria-hidden="true" />
                <span>History</span>
              </NavLink>
            </li>
          </ul>
        </nav>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-navy-800 py-6 text-center text-xs text-slate-600">
        <p>
          AI Resume Analyzer — powered by{' '}
          <span className="text-emerald-700">Claude</span> · Not affiliated with
          Anthropic
        </p>
      </footer>
    </div>
  )
}
