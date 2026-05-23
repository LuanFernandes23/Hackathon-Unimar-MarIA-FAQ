import { useEffect, useState } from 'react'
import { statsApi } from '../api/client'

const STAT_CARDS = [
  {
    key: 'atendimentos_hoje',
    label: 'Atendimentos Hoje',
    icon: 'forum',
    iconFill: true,
    trend: 'up',
    trendLabel: 'sessões únicas no Telegram',
    iconBg: 'bg-pedbot-blue/10',
    iconColor: 'text-pedbot-blue',
    borderTop: 'border-t-pedbot-blue',
    trendColor: 'text-pedbot-blue',
  },
  {
    key: 'pedidos_consultados_hoje',
    label: 'Pedidos Consultados',
    icon: 'receipt_long',
    iconFill: true,
    trend: 'neutral',
    trendLabel: 'hoje',
    iconBg: 'bg-pedbot-teal/10',
    iconColor: 'text-pedbot-teal',
    borderTop: 'border-t-pedbot-teal',
    trendColor: 'text-slate-400',
  },
  {
    key: 'arquivos_indexados',
    label: 'Arquivos Indexados',
    icon: 'description',
    iconFill: true,
    trend: 'neutral',
    trendLabel: 'na base vetorial',
    iconBg: 'bg-pedbot-navy/10',
    iconColor: 'text-pedbot-navy',
    borderTop: 'border-t-pedbot-navy',
    trendColor: 'text-slate-400',
  },
  {
    key: 'usuarios_unicos',
    label: 'Clientes Atendidos',
    icon: 'group',
    iconFill: true,
    trend: 'up',
    trendLabel: 'clientes únicos histórico',
    iconBg: 'bg-pedbot-green/10',
    iconColor: 'text-pedbot-green',
    borderTop: 'border-t-pedbot-green',
    trendColor: 'text-pedbot-green',
  },
]

function StatCard({ card, value, loading }) {
  return (
    <div className={`bg-white rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 border border-slate-100 border-t-4 ${card.borderTop} p-6 flex flex-col gap-4 fade-in`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{card.label}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl ${card.iconBg} flex items-center justify-center shrink-0`}>
          <span
            className={`material-symbols-outlined text-[22px] ${card.iconColor}`}
            style={card.iconFill ? { fontVariationSettings: "'FILL' 1" } : {}}
          >
            {card.icon}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="h-10 bg-slate-100 rounded-lg animate-pulse w-20" />
      ) : (
        <div className="text-4xl font-extrabold text-slate-800 tabular-nums">{value ?? 0}</div>
      )}

      <div className={`flex items-center gap-1.5 text-xs font-medium ${card.trendColor}`}>
        <span className="material-symbols-outlined text-[14px]">
          {card.trend === 'up' ? 'trending_up' : 'remove'}
        </span>
        {card.trendLabel}
      </div>
    </div>
  )
}

function QuickTip({ icon, title, description, color }) {
  return (
    <div className="flex items-start gap-3 p-4 bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-card transition-shadow">
      <div className={`w-8 h-8 rounded-lg ${color} flex items-center justify-center shrink-0`}>
        <span className="material-symbols-outlined text-white text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
          {icon}
        </span>
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-700">{title}</p>
        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{description}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

  useEffect(() => {
    statsApi.get()
      .then(r => setStats(r.data))
      .catch(() => setStats({ atendimentos_hoje: 0, pedidos_consultados_hoje: 0, arquivos_indexados: 0, usuarios_unicos: 0 }))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-8">

      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Visão Geral</h1>
          <p className="text-sm text-slate-500 mt-1 capitalize">{today}</p>
        </div>
        <div className="hidden md:flex items-center gap-2 bg-pedbot-green/10 text-pedbot-navy border border-pedbot-green/30 px-3 py-1.5 rounded-full text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-pedbot-green animate-pulse" />
          Sistema ativo
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {STAT_CARDS.map(card => (
          <StatCard key={card.key} card={card} value={stats?.[card.key]} loading={loading} />
        ))}
      </div>

      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-pedbot-navy via-[#1d2d4f] to-[#0f1d3a] p-8 text-white shadow-lg">
        {/* Decorative circles */}
        <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-pedbot-blue/10" />
        <div className="absolute -bottom-8 -right-4 w-32 h-32 rounded-full bg-pedbot-teal/10" />
        <div className="absolute top-0 right-0 bottom-0 flex items-center justify-end pr-8 opacity-10 pointer-events-none">
          <span className="material-symbols-outlined text-[120px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            local_pharmacy
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-pedbot-blue/30 flex items-center justify-center">
              <span className="material-symbols-outlined text-pedbot-green text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                smart_toy
              </span>
            </div>
            <span className="text-pedbot-green text-sm font-semibold">MarIA FAQ</span>
          </div>
          <h2 className="text-xl font-bold mb-2">Sua IA de farmácia está pronta 🟢</h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Configure a base de conhecimento com seus PDFs de FAQ e defina o tom de voz no menu lateral
            para personalizar o atendimento. O bot do Telegram responde automaticamente.
          </p>
        </div>
      </div>

      {/* Quick tips */}
      <div>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Próximos passos</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <QuickTip
            icon="upload_file"
            title="Adicionar FAQs"
            description="Faça upload dos PDFs com perguntas e respostas da sua farmácia."
            color="bg-pedbot-teal"
          />
          <QuickTip
            icon="psychology"
            title="Definir Tom de Voz"
            description="Personalize como a MarIA se comunica com seus clientes."
            color="bg-pedbot-green"
          />
          <QuickTip
            icon="autorenew"
            title="Mantenha os FAQs Atualizados"
            description="Adicione novas perguntas com frequência — a MarIA responde melhor com informações recentes."
            color="bg-pedbot-navy"
          />
        </div>
      </div>
    </div>
  )
}
