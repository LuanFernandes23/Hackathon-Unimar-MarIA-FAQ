import { useEffect, useRef, useState } from 'react'
import { documentsApi } from '../api/client'

function FileItem({ doc, onDelete }) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    try { await onDelete(doc.id) } finally { setDeleting(false) }
  }

  const kb = (doc.file_size_bytes / 1024).toFixed(0)

  return (
    <li className="group flex items-center justify-between bg-white rounded-xl border border-slate-100 p-4 hover:border-slate-200 hover:shadow-card transition-all duration-200">
      <div className="flex items-center gap-3 overflow-hidden">
        <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-red-500 text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            picture_as_pdf
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-700 truncate">{doc.filename}</p>
          <p className="text-xs text-slate-400 mt-0.5">
            {doc.total_chunks} chunks &middot; {kb} KB
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0 ml-3">
        <span className="hidden group-hover:inline-flex items-center gap-1 bg-pedbot-green/10 text-pedbot-navy text-[10px] font-semibold px-2 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-pedbot-green" />
          indexado
        </span>
        <button
          onClick={handleDelete}
          disabled={deleting}
          title="Remover documento"
          className="w-8 h-8 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"
        >
          <span className="material-symbols-outlined text-[18px]">
            {deleting ? 'hourglass_empty' : 'delete'}
          </span>
        </button>
      </div>
    </li>
  )
}

export default function KnowledgeBase({ showToast }) {
  const [docs, setDocs] = useState([])
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef()

  const loadDocs = () =>
    documentsApi.list().then(r => setDocs(r.data)).catch(() => {})

  useEffect(() => { loadDocs() }, [])

  const handleFiles = async (files) => {
    const pdfs = Array.from(files).filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'))
    if (!pdfs.length) { showToast('Apenas arquivos PDF são aceitos.', 'error'); return }
    setUploading(true)
    for (const file of pdfs) {
      try {
        await documentsApi.upload(file)
        showToast(`"${file.name}" indexado com sucesso!`, 'success')
      } catch (e) {
        const msg = e.response?.data?.detail || 'Erro ao processar documento.'
        showToast(`"${file.name}" — ${msg}`, 'error')
      }
    }
    setUploading(false)
    loadDocs()
  }

  const handleDelete = async (id) => {
    await documentsApi.remove(id)
    showToast('Arquivo removido.', 'success')
    loadDocs()
  }

  return (
    <div className="space-y-6 fade-in">

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Base de Conhecimento</h1>
        <p className="text-sm text-slate-500 mt-1">
          Faça upload dos PDFs com as regras e FAQ da sua farmácia.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Upload zone — col span 2 */}
        <div className="lg:col-span-2 space-y-4">
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files) }}
            onClick={() => !uploading && inputRef.current?.click()}
            className={`relative rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-300 min-h-[220px] flex flex-col items-center justify-center gap-4 p-8 text-center
              ${dragOver
                ? 'border-pedbot-teal bg-pedbot-teal/5 scale-[1.01]'
                : uploading
                  ? 'border-pedbot-blue/50 bg-pedbot-blue/5 cursor-wait'
                  : 'border-slate-200 bg-white hover:border-pedbot-teal/50 hover:bg-pedbot-teal/5'
              }`}
          >
            {uploading ? (
              <>
                <div className="w-14 h-14 rounded-2xl bg-pedbot-blue/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-pedbot-blue text-[28px] animate-spin">sync</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">Analisando documento...</p>
                  <p className="text-xs text-slate-400 mt-1">Guardrail de segurança em execução</p>
                </div>
                {/* Progress bar */}
                <div className="w-full h-1 bg-pedbot-blue/20 rounded-full overflow-hidden">
                  <div className="h-full bg-pedbot-blue rounded-full animate-progress" />
                </div>
              </>
            ) : (
              <>
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${dragOver ? 'bg-pedbot-teal/20' : 'bg-slate-100'}`}>
                  <span className={`material-symbols-outlined text-[28px] transition-colors ${dragOver ? 'text-pedbot-teal' : 'text-slate-400'}`}>
                    cloud_upload
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    {dragOver ? 'Solte para fazer upload' : 'Arraste seus PDFs aqui'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">ou clique para selecionar</p>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); inputRef.current?.click() }}
                  className="bg-pedbot-teal hover:bg-[#00b5b8] text-white text-sm font-medium px-5 py-2 rounded-xl transition-colors shadow-sm"
                >
                  Selecionar PDFs
                </button>
              </>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".pdf"
            multiple
            className="hidden"
            onChange={e => handleFiles(e.target.files)}
          />

          {/* Security badge */}
          <div className="flex items-start gap-3 p-4 bg-pedbot-navy rounded-xl text-white">
            <div className="w-8 h-8 rounded-lg bg-pedbot-green/20 flex items-center justify-center shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-pedbot-green text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                shield
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-pedbot-green mb-0.5">Guardrail de Segurança</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Cada chunk é analisado por IA para detectar <strong className="text-slate-300">prompt injection</strong> e jailbreak antes de ser indexado.
              </p>
            </div>
          </div>
        </div>

        {/* File list — col span 3 */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <span className="material-symbols-outlined text-pedbot-teal text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                folder_open
              </span>
              Arquivos Indexados
            </h3>
            <span className="bg-pedbot-teal/10 text-pedbot-teal text-xs font-bold px-2.5 py-1 rounded-full">
              {docs.length}
            </span>
          </div>

          <div className="p-4">
            {docs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center mb-4">
                  <span className="material-symbols-outlined text-slate-300 text-[36px]">inbox</span>
                </div>
                <p className="text-sm font-medium text-slate-500">Nenhum arquivo indexado</p>
                <p className="text-xs text-slate-400 mt-1">Faça upload de um PDF para começar</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {docs.map(doc => (
                  <FileItem key={doc.id} doc={doc} onDelete={handleDelete} />
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
