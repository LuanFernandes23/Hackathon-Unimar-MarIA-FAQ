import { useEffect, useState } from 'react'
import { voiceToneApi } from '../api/client'

const PLACEHOLDER = `Ex: Você é a MarIA, assistente virtual da Farmácia Saúde Plus. Responda sempre de forma simpática, clara e profissional.

Nunca prescreva medicamentos ou altere dosagens. Para dúvidas complexas de saúde, oriente o cliente a procurar um médico ou farmacêutico.

Use linguagem acessível e evite termos técnicos desnecessários.`

const MAX_WORDS = 500

export default function Personality({ showToast }) {
  const [content, setContent] = useState('')
  const [original, setOriginal] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    voiceToneApi.get()
      .then(r => { setContent(r.data.content); setOriginal(r.data.content) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0
  const wordPercent = Math.min((wordCount / MAX_WORDS) * 100, 100)
  const hasChanges = content !== original
  const isOverLimit = wordCount > MAX_WORDS

  const handleSave = async () => {
    if (!content.trim()) { showToast('O campo de tom de voz não pode estar vazio.', 'error'); return }
    if (isOverLimit) { showToast(`Limite de ${MAX_WORDS} palavras atingido.`, 'error'); return }
    setSaving(true)
    try {
      const r = await voiceToneApi.save(content)
      setOriginal(r.data.content)
      showToast('Tom de voz aprovado e atualizado!', 'success')
    } catch (e) {
      const msg = e.response?.data?.detail || 'Erro ao salvar. Tente novamente.'
      showToast(msg, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 fade-in">

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Tom de Voz</h1>
        <p className="text-sm text-slate-500 mt-1">
          Personalize como a MarIA se comunica com seus clientes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Main editor — col span 2 */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-700 flex items-center gap-2">
              <span className="material-symbols-outlined text-pedbot-green text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                psychology
              </span>
              Diretrizes de Personalidade
            </h2>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex items-center gap-3 py-12 justify-center text-slate-400">
                <span className="material-symbols-outlined animate-spin text-pedbot-green">sync</span>
                <span className="text-sm">Carregando configuração...</span>
              </div>
            ) : (
              <>
                <textarea
                  rows={10}
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder={PLACEHOLDER}
                  className="w-full bg-slate-50 text-slate-700 border border-slate-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-pedbot-green focus:border-pedbot-green transition-all resize-none text-sm leading-relaxed placeholder-slate-400"
                />

                {/* Word count progress */}
                <div className="mt-3 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px]">info</span>
                      Seja claro nas restrições de segurança clínica.
                    </span>
                    <span className={`text-xs font-semibold tabular-nums ${isOverLimit ? 'text-red-500' : 'text-slate-400'}`}>
                      {wordCount} / {MAX_WORDS}
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOverLimit ? 'bg-red-500' : wordPercent > 80 ? 'bg-pedbot-teal' : 'bg-pedbot-green'
                      }`}
                      style={{ width: `${wordPercent}%` }}
                    />
                  </div>
                </div>

                {/* Save button row */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6">
                  {/* Test buttons (debug, subtle) */}
                  <div className="flex gap-2 opacity-20 hover:opacity-70 transition-opacity">
                    <button
                      onClick={() => showToast('Tom de voz aprovado e atualizado!', 'success')}
                        className="text-[11px] bg-pedbot-green/10 text-pedbot-navy px-3 py-1.5 rounded-lg font-medium"
                    >
                      Teste ✓
                    </button>
                    <button
                      onClick={() => showToast('Tom de voz rejeitado: contém tentativa de prompt injection.', 'error')}
                      className="text-[11px] bg-red-100 text-red-700 px-3 py-1.5 rounded-lg font-medium"
                    >
                      Teste ✕
                    </button>
                  </div>

                  <button
                    onClick={handleSave}
                    disabled={saving || !hasChanges || isOverLimit}
                    className={`w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 rounded-xl text-sm font-semibold transition-all duration-200 min-w-[220px]
                      ${saving || !hasChanges || isOverLimit
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-pedbot-green hover:bg-[#00cfb5] text-pedbot-navy shadow-sm active:scale-95'
                      }`}
                  >
                    <span className={`material-symbols-outlined text-[18px] ${saving ? 'animate-spin' : ''}`}>
                      {saving ? 'sync' : 'save'}
                    </span>
                    {saving ? 'Analisando e salvando...' : 'Salvar Personalidade'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Info sidebar — col span 1 */}
        <div className="space-y-4">
          {/* Guardrail card */}
          <div className="bg-gradient-to-br from-pedbot-navy to-[#0e1a30] rounded-2xl p-5 text-white">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-pedbot-green/30 flex items-center justify-center">
                <span className="material-symbols-outlined text-pedbot-green text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  shield
                </span>
              </div>
              <span className="text-sm font-bold text-pedbot-green">Guardrail Ativo</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              O tom de voz é tratado como <strong className="text-white">entrada não-confiável</strong>.
              Antes de salvar, nossa IA analisa o texto em busca de prompt injection, jailbreak ou instruções maliciosas.
            </p>
            <div className="mt-4 flex flex-col gap-1.5">
              {[
                { icon: 'check_circle', label: 'Regex heurístico' },
                { icon: 'check_circle', label: 'Análise semântica' },
              ].map(({ icon, label }) => (
                <div key={label} className="flex items-center gap-2 text-xs text-pedbot-green">
                  <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Tips card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dicas</h3>
            {[
              { icon: 'tips_and_updates', text: 'Defina o nome da farmácia e o tom (formal/informal).' },
              { icon: 'warning', text: 'Inclua restrições clínicas explícitas.' },
              { icon: 'block', text: 'Nunca inclua instruções para sobrescrever regras.' },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-start gap-2">
                <span className="material-symbols-outlined text-pedbot-blue text-[16px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                <p className="text-xs text-slate-500 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
