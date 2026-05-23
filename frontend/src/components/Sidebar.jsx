const NAV_TABS = [
  {
    id: 'dashboard',
    icon: 'space_dashboard',
    label: 'Dashboard',
    color: 'text-pedbot-blue',
    activeBg: 'bg-pedbot-blue/10',
    activeBorder: 'border-pedbot-blue',
    dotColor: 'bg-pedbot-blue',
  },
  {
    id: 'knowledge',
    icon: 'auto_stories',
    label: 'Base de Conhecimento',
    color: 'text-pedbot-teal',
    activeBg: 'bg-pedbot-teal/10',
    activeBorder: 'border-pedbot-teal',
    dotColor: 'bg-pedbot-teal',
  },
  {
    id: 'personality',
    icon: 'psychology',
    label: 'Tom de Voz',
    color: 'text-pedbot-green',
    activeBg: 'bg-pedbot-green/10',
    activeBorder: 'border-pedbot-green',
    dotColor: 'bg-pedbot-green',
  },
  {
    id: 'analytics',
    icon: 'bar_chart',
    label: 'Análises',
    color: 'text-white/70',
    activeBg: 'bg-white/10',
    activeBorder: 'border-white/40',
    dotColor: 'bg-white/60',
  },
]

export default function Sidebar({ activeTab, onTabChange }) {
  return (
    <nav className="hidden md:flex fixed left-0 top-0 h-full flex-col z-40 bg-pedbot-navy shadow-sidebar w-64">

      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <img
            src="/pedbot-logo.png"
            alt="Pedbot"
            className="h-11 w-auto shrink-0 drop-shadow-sm"
          />
          <div>
            <div className="text-white font-bold text-lg leading-none">MarIA</div>
            <div className="text-pedbot-gray text-[11px] font-medium mt-0.5">Painel do Gestor</div>
          </div>
        </div>
      </div>

      {/* Nav items */}
      <div className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
        <p className="text-white/30 text-[10px] font-semibold uppercase tracking-widest px-3 mb-2">Menu</p>
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 group
                border-l-2 ${isActive
                  ? `${tab.activeBg} ${tab.activeBorder} ${tab.color}`
                  : 'border-transparent text-white/40 hover:bg-white/5 hover:text-white'
                }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] transition-colors ${isActive ? tab.color : 'text-white/30 group-hover:text-white/70'}`}
                style={isActive ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {tab.icon}
              </span>
              <span className={`text-sm font-medium ${isActive ? 'font-semibold' : ''}`}>
                {tab.label}
              </span>
              {isActive && (
                <span className={`ml-auto w-1.5 h-1.5 rounded-full ${tab.dotColor}`} />
              )}
            </button>
          )
        })}
      </div>

      {/* Bottom */}
      <div className="px-3 py-4 border-t border-white/10">
        <a
          href="#"
          className="flex items-center gap-3 text-white/40 hover:text-white hover:bg-white/5 px-3 py-2.5 rounded-xl transition-all duration-200 group"
        >
          <span className="material-symbols-outlined text-[20px] text-white/30 group-hover:text-white/70">support_agent</span>
          <span className="text-sm">Suporte</span>
        </a>
        <a
          href="#"
          className="flex items-center gap-3 text-white/40 hover:text-red-400 hover:bg-red-500/10 px-3 py-2.5 rounded-xl transition-all duration-200 group"
        >
          <span className="material-symbols-outlined text-[20px] text-white/30 group-hover:text-red-400">logout</span>
          <span className="text-sm">Sair</span>
        </a>

        {/* Version badge */}
        <div className="mt-3 px-3">
          <span className="inline-flex items-center gap-1.5 bg-white/5 text-pedbot-gray text-[10px] font-mono px-2 py-1 rounded-md">
            <span className="w-1.5 h-1.5 rounded-full bg-pedbot-green animate-pulse" />
            v1.0.0 — MarIA FAQ
          </span>
        </div>
      </div>
    </nav>
  )
}
