import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, LoaderCircle, Save, Trash2, X } from 'lucide-react'
import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentProxy,
  type RenderTask,
} from 'pdfjs-dist'
import type { HrTemplatePlacement, HrTemplateType } from '../services/hrTemplateService'

GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

const employeeFields = [
  ['employee_name', 'Employee name'],
  ['first_name', 'First name'],
  ['last_name', 'Last name'],
  ['employee_id', 'Employee number'],
  ['email', 'Email'],
  ['mobile_number', 'Mobile number'],
  ['joining_date', 'Joining date'],
  ['department', 'Department'],
  ['designation', 'Designation'],
  ['branch_name', 'Branch'],
  ['reporting_manager', 'Reporting manager'],
  ['employment_type', 'Employment type'],
  ['probation_period', 'Probation period'],
  ['basic_salary', 'Basic salary'],
  ['monthly_salary', 'Monthly salary'],
  ['bank_name', 'Bank name'],
  ['bank_branch_name', 'Bank branch'],
  ['bank_account_holder_name', 'Account holder'],
  ['bank_account_number', 'Bank account number'],
  ['bank_account_type', 'Account type'],
  ['bank_ifsc_code', 'IFSC code'],
  ['issue_date', 'Issue date'],
] as const

type FieldKind = HrTemplatePlacement['kind']

type Props = {
  type: HrTemplateType
  file: File
  saving: boolean
  onSave: (layout: HrTemplatePlacement[]) => Promise<void>
  onCancel: () => void
}

type DragState = {
  id: string
  startX: number
  startY: number
  originalX: number
  originalY: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export default function HrTemplateEditor({ type, file, saving, onSave, onCancel }: Props) {
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [pageCount, setPageCount] = useState(0)
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 })
  const [rendering, setRendering] = useState(true)
  const [error, setError] = useState('')
  const [kind, setKind] = useState<FieldKind>('employee_field')
  const [field, setField] = useState<string>(employeeFields[0][0])
  const [text, setText] = useState('')
  const [fontSize, setFontSize] = useState(12)
  const [color, setColor] = useState('#202a38')
  const [bold, setBold] = useState(false)
  const [placements, setPlacements] = useState<HrTemplatePlacement[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)

  useEffect(() => {
    let cancelled = false
    let loadingTask: ReturnType<typeof getDocument> | null = null

    void (async () => {
      try {
        const data = await file.arrayBuffer()
        if (cancelled) return
        loadingTask = getDocument({ data })
        const loadedDocument = await loadingTask.promise
        if (cancelled) return
        setDocument(loadedDocument)
        setPageCount(loadedDocument.numPages)
      } catch {
        if (!cancelled) setError('Could not read this PDF. Try exporting it again and re-uploading.')
      }
    })()

    return () => {
      cancelled = true
      void loadingTask?.destroy()
    }
  }, [file])

  useEffect(() => {
    if (!document) return
    let cancelled = false
    const canvas = pageRef.current?.querySelector('canvas')
    if (!canvas) return

    let renderTask: RenderTask | undefined
    void document.getPage(pageNumber).then(async page => {
      if (cancelled) return
      const baseViewport = page.getViewport({ scale: 1 })
      const scale = Math.min(1.25, 820 / baseViewport.width)
      const viewport = page.getViewport({ scale })
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      setPageSize({ width: viewport.width, height: viewport.height })
      renderTask = page.render({ canvas, viewport })
      await renderTask.promise
      if (!cancelled) setRendering(false)
    }).catch(() => {
      if (!cancelled) {
        setError('Could not render this PDF page.')
        setRendering(false)
      }
    })
    return () => {
      cancelled = true
      renderTask?.cancel()
    }
  }, [document, pageNumber])

  const selected = placements.find(item => item.id === selectedId)

  function addPlacement(event: MouseEvent<HTMLDivElement>) {
    if (!pageRef.current || !pageSize.width) return
    const rect = pageRef.current.getBoundingClientRect()
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 0.72)
    const y = clamp((event.clientY - rect.top) / rect.height, 0, 0.9)
    const base = {
      id: crypto.randomUUID(),
      page: pageNumber - 1,
      x,
      y,
      width: 0.28,
      height: 0.04,
      font_size: fontSize,
      color,
      bold,
    }
    const placement: HrTemplatePlacement = kind === 'employee_field'
      ? { ...base, kind, field }
      : kind === 'static_text'
        ? { ...base, kind, text: text.trim() || 'Text' }
        : { ...base, kind, height: 0.035 }
    setPlacements(current => [...current, placement])
    setSelectedId(placement.id)
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, placement: HrTemplatePlacement) {
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      id: placement.id,
      startX: event.clientX,
      startY: event.clientY,
      originalX: placement.x,
      originalY: placement.y,
    }
    setSelectedId(placement.id)
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag || !pageRef.current) return
    const rect = pageRef.current.getBoundingClientRect()
    setPlacements(current => current.map(placement => placement.id === drag.id
      ? {
          ...placement,
          x: clamp(drag.originalX + (event.clientX - drag.startX) / rect.width, 0, 1 - placement.width),
          y: clamp(drag.originalY + (event.clientY - drag.startY) / rect.height, 0, 1 - placement.height),
        }
      : placement))
  }

  function stopDrag() {
    dragRef.current = null
  }

  function updateSelected(changes: Partial<HrTemplatePlacement>) {
    if (!selectedId) return
    setPlacements(current => current.map(item => item.id === selectedId
      ? { ...item, ...changes }
      : item))
  }

  function removeSelected() {
    if (!selectedId) return
    setPlacements(current => current.filter(item => item.id !== selectedId))
    setSelectedId(null)
  }

  function placementPreview(placement: HrTemplatePlacement) {
    if (placement.kind === 'static_text') return placement.text
    if (placement.kind === 'blank') return 'Blank box'
    return `{{ ${placement.field} }}`
  }

  return (
    <section className="hr-card hr-template-editor" aria-label="PDF template field editor">
      <header className="hr-template-editor__header">
        <div>
          <h2>Customize {type === 'offer' ? 'offer' : 'joining'} letter</h2>
          <p>{file.name} · Click the PDF to add a field, then drag it into position.</p>
        </div>
        <button className="hr-template-editor__icon-button" type="button" onClick={onCancel} disabled={saving} aria-label="Close editor">
          <X size={18} />
        </button>
      </header>

      {error && <div className="hr-form-error" role="alert">{error}</div>}

      <div className="hr-template-editor__workspace">
        <aside className="hr-template-editor__tools">
          <label>
            Add to PDF
            <select value={kind} onChange={event => setKind(event.target.value as FieldKind)}>
              <option value="employee_field">Employee data field</option>
              <option value="static_text">Fixed text</option>
              <option value="blank">Blank box</option>
            </select>
          </label>

          {kind === 'employee_field' && (
            <label>
              Employee field
              <select value={field} onChange={event => setField(event.target.value)}>
                {employeeFields.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
            </label>
          )}

          {kind === 'static_text' && (
            <label>
              Fixed text
              <textarea value={text} onChange={event => setText(event.target.value)} maxLength={500} rows={3} placeholder="Enter text printed on every letter" />
            </label>
          )}

          <label>
            Font size · {fontSize} pt
            <input type="range" min="8" max="32" value={fontSize} onChange={event => setFontSize(Number(event.target.value))} />
          </label>
          <label>
            Text / border color
            <input type="color" value={color} onChange={event => setColor(event.target.value)} />
          </label>
          <label className="hr-template-editor__checkbox">
            <input type="checkbox" checked={bold} onChange={event => setBold(event.target.checked)} />
            Bold
          </label>

          <div className="hr-template-editor__selected">
            <h3>Selected field</h3>
            {selected ? (
              <>
                <p>{placementPreview(selected)}</p>
                <label>
                  Width · {Math.round(selected.width * 100)}%
                  <input type="range" min="0.08" max="0.8" step="0.01" value={selected.width} onChange={event => {
                    const width = Number(event.target.value)
                    updateSelected({ width, x: Math.min(selected.x, 1 - width) })
                  }} />
                </label>
                <label>
                  Height · {Math.round(selected.height * 100)}%
                  <input type="range" min="0.02" max="0.2" step="0.005" value={selected.height} onChange={event => {
                    const height = Number(event.target.value)
                    updateSelected({ height, y: Math.min(selected.y, 1 - height) })
                  }} />
                </label>
                <button className="hr-template-editor__remove" type="button" onClick={removeSelected}>
                  <Trash2 size={14} /> Remove field
                </button>
              </>
            ) : <p>Click a placed field to edit or remove it.</p>}
          </div>
        </aside>

        <div className="hr-template-editor__preview">
          <div className="hr-template-editor__page-nav">
            <button type="button" disabled={pageNumber <= 1 || rendering} onClick={() => {
              setError('')
              setRendering(true)
              setPageNumber(current => current - 1)
            }} aria-label="Previous page">
              <ChevronLeft size={17} />
            </button>
            <span>Page {pageNumber} of {pageCount || '…'}</span>
            <button type="button" disabled={pageNumber >= pageCount || rendering} onClick={() => {
              setError('')
              setRendering(true)
              setPageNumber(current => current + 1)
            }} aria-label="Next page">
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="hr-template-editor__canvas-scroll">
            <div
              className="hr-template-editor__page"
              ref={pageRef}
              onClick={addPlacement}
              style={{ width: pageSize.width || undefined, height: pageSize.height || undefined }}
            >
              <canvas aria-label={`PDF page ${pageNumber}`} />
              {placements.filter(item => item.page === pageNumber - 1).map(placement => (
                <button
                  type="button"
                  key={placement.id}
                  className={[
                    'hr-template-editor__placement',
                    placement.kind === 'blank' ? 'hr-template-editor__placement--blank' : '',
                    selectedId === placement.id ? 'hr-template-editor__placement--selected' : '',
                  ].filter(Boolean).join(' ')}
                  style={{
                    left: `${placement.x * 100}%`,
                    top: `${placement.y * 100}%`,
                    width: `${placement.width * 100}%`,
                    height: `${placement.height * 100}%`,
                    color: placement.color,
                    fontSize: `${placement.font_size}px`,
                    fontWeight: placement.bold ? 700 : 400,
                  }}
                  onPointerDown={event => startDrag(event, placement)}
                  onPointerMove={moveDrag}
                  onPointerUp={stopDrag}
                  onPointerCancel={stopDrag}
                  onClick={event => {
                    event.stopPropagation()
                    setSelectedId(placement.id)
                  }}
                  title="Drag to reposition"
                >
                  {placementPreview(placement)}
                </button>
              ))}
              {rendering && <div className="hr-template-editor__loading"><LoaderCircle className="hr-template-spinner" size={20} /> Rendering page…</div>}
            </div>
          </div>
        </div>
      </div>

      <footer className="hr-template-editor__footer">
        <span>{placements.length} field{placements.length === 1 ? '' : 's'} placed. All pages are saved with the template.</span>
        <div>
          <button type="button" className="hr-template-editor__secondary" onClick={onCancel} disabled={saving}>Back</button>
          <button type="button" className="hr-primary-button" onClick={() => void onSave(placements)} disabled={saving || rendering || placements.length === 0}>
            {saving ? <LoaderCircle size={15} className="hr-template-spinner" /> : <Save size={15} />}
            {saving ? 'Saving and generating…' : 'Save template'}
          </button>
        </div>
      </footer>
    </section>
  )
}
