import { useEffect, useState, type ChangeEvent } from 'react'
import { FileText, Info, LoaderCircle, Upload } from 'lucide-react'
import useAuth from '../../auth/hooks/useAuth'
import hrTemplateService, {
  type HrTemplatePlacement,
  type HrTemplateRecord,
  type HrTemplateType,
} from '../services/hrTemplateService'
import HrTemplateEditor from './HrTemplateEditor'
import '../styles/hr-template-engine.css'
import { notifyError, notifySuccess } from '../../../services/notifications'

const templateTypes: Array<{ type: HrTemplateType; title: string; description: string }> = [
  { type: 'offer', title: 'Offer letter template', description: 'Used to generate an offer letter for each employee.' },
  { type: 'joining', title: 'Joining letter template', description: 'Used to generate a joining letter for each employee.' },
]

type TemplateDraft = {
  type: HrTemplateType
  key: string
  file: File
}

function formatUpdatedAt(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString()
}

export default function TemplateEnginePage() {
  const { hasPermission, hasRole } = useAuth()
  const canManageTemplates = hasRole('admin') || hasPermission('hr.templates.manage')
  const [templates, setTemplates] = useState<HrTemplateRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [uploadingType, setUploadingType] = useState<HrTemplateType | null>(null)
  const [draft, setDraft] = useState<TemplateDraft | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    hrTemplateService.listTemplates(controller.signal)
      .then(result => {
        if (!controller.signal.aborted) {
          setTemplates(result)
          setError('')
        }
      })
      .catch(requestError => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : 'Could not load letter templates.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  async function handleUpload(type: HrTemplateType, event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Upload a PDF template.')
      return
    }

    setUploadingType(type)
    setError('')
    try {
      const key = await hrTemplateService.uploadTemplate(type, file)
      setDraft({ type, key, file })
      notifySuccess('PDF uploaded. Place employee fields or add fixed text on the pages, then save.')
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : 'Could not upload this template.'
      setError(message)
      notifyError(message)
    } finally {
      setUploadingType(null)
    }
  }

  async function handleSaveLayout(fieldLayout: HrTemplatePlacement[]) {
    if (!draft) return
    setSaving(true)
    setError('')
    try {
      await hrTemplateService.configureTemplate(
        draft.type,
        draft.key,
        draft.file.name,
        fieldLayout,
      )
      const updatedTemplates = await hrTemplateService.listTemplates()
      setTemplates(updatedTemplates)
      setDraft(null)
      const allConfigured = (['offer', 'joining'] as const).every(templateType =>
        updatedTemplates.some(template => template.type === templateType && template.configured),
      )
      notifySuccess(allConfigured
        ? 'Both templates are configured. Employee letters have been generated or refreshed.'
        : 'Template saved. Upload the other template to generate employee letters.')
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Could not save this template.'
      setError(message)
      notifyError(message)
    } finally {
      setSaving(false)
    }
  }

  function templateFor(type: HrTemplateType) {
    return templates.find(template => template.type === type)
  }

  return (
    <main className="hr-page hr-template-engine">
      <header className="hr-page-header">
        <div>
          <p>PEOPLE OPERATIONS</p>
          <h1>Template Engine</h1>
          <span>Upload a PDF, place the fields, and customize each employee letter.</span>
        </div>
        <span className="hr-page-header__tag"><FileText size={15} /> PDF templates</span>
      </header>

      <div className="hr-data-notice" role="note">
        <Info size={17} aria-hidden="true" />
        <span>Uploaded PDFs do not need pre-made form fields. Add employee data fields, fixed text, or blank boxes directly on the PDF. Letters generate after both templates are configured; replacing either template refreshes existing employee letters.</span>
      </div>
      {error && <div className="hr-form-error" role="alert">{error}</div>}

      {draft ? (
        <HrTemplateEditor
          type={draft.type}
          file={draft.file}
          saving={saving}
          onSave={handleSaveLayout}
          onCancel={() => {
            if (!saving) {
              setDraft(null)
            }
          }}
        />
      ) : (
      <>
      <section className="hr-template-grid" aria-label="Letter templates">
        {templateTypes.map(({ type, title, description }) => {
          const template = templateFor(type)
          const uploading = uploadingType === type
          return (
            <article className="hr-card hr-template-card" key={type}>
              <div className="hr-template-card__icon"><FileText size={20} /></div>
              <div className="hr-template-card__content">
                <h2>{title}</h2>
                <p>{description}</p>
                {loading ? <span className="hr-template-card__status"><LoaderCircle size={14} className="hr-template-spinner" /> Loading template…</span>
                  : template?.configured ? <span className="hr-template-card__status hr-template-card__status--ready">Configured · {template.file_name}</span>
                    : <span className="hr-template-card__status hr-template-card__status--missing">No template uploaded</span>}
                {template?.updated_at && <small>Updated {formatUpdatedAt(template.updated_at)}</small>}
              </div>
              {canManageTemplates && <label className="hr-primary-button hr-template-upload">
                <Upload size={15} /> {uploading ? 'Uploading…' : template?.configured ? 'Replace PDF' : 'Upload PDF'}
                <input type="file" accept="application/pdf,.pdf" disabled={loading || uploadingType !== null} onChange={event => void handleUpload(type, event)} />
              </label>}
            </article>
          )
        })}
      </section>

      <section className="hr-card hr-template-fields">
        <header><h2>Available employee fields</h2><p>Choose and place these fields in the editor after uploading a PDF. Fixed text and blank boxes can also be added.</p></header>
        <div>{['Employee name', 'Employee number', 'Email', 'Joining date', 'Department', 'Designation', 'Branch', 'Salary', 'Bank details'].map(field => <code key={field}>{field}</code>)}</div>
      </section>
      </>
      )}
    </main>
  )
}
