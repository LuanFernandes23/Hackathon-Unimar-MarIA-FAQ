import { useCallback, useRef, useState } from 'react'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import KnowledgeBase from './components/KnowledgeBase'
import Personality from './components/Personality'

// ── Toast ─────────────────────────────────────────────────────────────────────

function Toast({ id, message, type, onRemove }) {
  const isSuccess = type === 'success'
  return (
    <div
      className={`flex items-center gap-3 px-4 py-3.5 rounded-xl shadow-lg border w-80 pointer-events-auto toast-enter
        ${isSuccess
          ? 'bg-white border-pedbot-green/40 text-slate-700'
          : 'bg-white border-red-200 text-slate-700'
        }`}
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isSuccess ? 'bg-pedbot-green/15' : 'bg-red-100'}`}>
        <span
          className={`material-symbols-outlined text-[18px] ${isSuccess ? 'text-pedbot-navy' : 'text-red-600'}`}
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          {isSuccess ? 'check_circle' : 'error'}
        </span>
      </div>
      <span className="text-sm font-medium flex-1 leading-snug">{message}</span>
      <button
        onClick={() => onRemove(id)}
        className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors ml-1 shrink-0"
      >
        <span className="material-symbols-outlined text-[16px]">close</span>
      </button>
    </div>
  )
}

// ── Analytics placeholder ────────────────────────────────────────────────────

function Analytics() {
  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Análises</h1>
        <p className="text-sm text-slate-500 mt-1">Métricas detalhadas de atendimento.</p>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-16 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-3xl bg-amber-50 flex items-center justify-center mb-6">
          <span className="material-symbols-outlined text-amber-400 text-[40px]">bar_chart</span>
        </div>
        <h2 className="text-lg font-bold text-slate-700 mb-2">Análises em breve</h2>
        <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
          Métricas detalhadas de atendimento, tópicos mais perguntados e performance da IA estarão disponíveis aqui em breve.
        </p>
        <div className="mt-6 flex gap-2 flex-wrap justify-center">
          {['Intenções', 'Horários de pico', 'Satisfação', 'Guardrails disparados'].map(label => (
            <span key={label} className="bg-slate-100 text-slate-500 text-xs px-3 py-1.5 rounded-full font-medium">
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── App ───────────────────────────────────────────────────────────────────────

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  knowledge: 'Base de Conhecimento',
  personality: 'Tom de Voz',
  analytics: 'Análises',
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [toasts, setToasts] = useState([])
  const toastIdRef = useRef(0)

  const showToast = useCallback((message, type = 'success') => {
    const id = ++toastIdRef.current
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000)
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':   return <Dashboard />
      case 'knowledge':   return <KnowledgeBase showToast={showToast} />
      case 'personality': return <Personality showToast={showToast} />
      case 'analytics':   return <Analytics />
      default:            return <Dashboard />
    }
  }

  return (
    <div className="bg-slate-50 min-h-screen flex">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Mobile top bar */}
      <header className="md:hidden fixed top-0 left-0 right-0 flex items-center justify-between px-4 py-3 bg-pedbot-navy z-50 shadow-lg">
        <div className="flex items-center gap-2">
          <img src="/pedbot-logo.png" alt="Pedbot" className="h-7 w-auto" />
          <span className="text-white font-bold text-base">MarIA</span>
        </div>
        <span className="text-slate-400 text-sm">{PAGE_TITLES[activeTab]}</span>
      </header>

      <main className="flex-1 md:ml-64 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-6 md:p-10 pt-20 md:pt-10">
          {renderContent()}
        </div>
      </main>

      {/* Toast container */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <Toast key={t.id} {...t} onRemove={removeToast} />
        ))}
      </div>
    </div>
  )
}
