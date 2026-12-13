import { useEffect, useState, type ChangeEvent } from 'react'
import { FileText, Info, LoaderCircle, Upload } from 'lucide-react'
import hrTemplateService, {
  type HrTemplateRecord,
  type HrTemplateType,
} from '../services/hrTemplateService'
import '../styles/hr-template-engine.css'

const templateTypes: Array<{ type: HrTemplateType; title: string; description: string }> = [
  { type: 'offer', title: 'Offer letter template', description: 'Used to generate an offer letter for each employee.' },
  { type: 'joining', title: 'Joining letter template', description: 'Used to generate a joining letter for each employee.' },
]

const fields = [
  'employee_name', 'first_name', 'last_name', 'employee_id', 'email', 'mobile_number',
  'joining_date', 'department', 'designation', 'branch_name', 'reporting_manager',
  'employment_type', 'probation_period', 'basic_salary', 'monthly_salary', 'bank_name', 'bank_branch_name',
  'bank_account_holder_name', 'bank_account_number', 'bank_account_type',
  'bank_ifsc_code', 'issue_date',
]

function formatUpdatedAt(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString()
}

export default function TemplateEnginePage() {
  const [templates, setTemplates] = useState<HrTemplateRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [uploadingType, setUploadingType] = useState<HrTemplateType | null>(null)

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
    setNotice('')
    try {
      await hrTemplateService.uploadTemplate(type, file)
      const updatedTemplates = await hrTemplateService.listTemplates()
      setTemplates(updatedTemplates)
      const allConfigured = (['offer', 'joining'] as const).every(templateType =>
        updatedTemplates.some(template => template.type === templateType && template.configured),
      )
      setNotice(allConfigured
        ? 'Both templates are configured. Employee letters have been generated or refreshed.'
        : 'Template saved. Upload the other template to generate employee letters.')
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Could not upload this template.')
    } finally {
      setUploadingType(null)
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
          <span>Upload fillable PDF templates to generate employee letters automatically.</span>
        </div>
        <span className="hr-page-header__tag"><FileText size={15} /> PDF templates</span>
      </header>

      <div className="hr-data-notice" role="note">
        <Info size={17} aria-hidden="true" />
        <span>Use fillable PDF form fields with the supported employee field names below. Letters are generated after both templates are configured; replacing either template refreshes both letters for existing employees.</span>
      </div>
      {error && <div className="hr-form-error" role="alert">{error}</div>}
      {notice && <div className="hr-data-notice" role="status">{notice}</div>}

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
              <label className="hr-primary-button hr-template-upload">
                <Upload size={15} /> {uploading ? 'Uploading…' : template?.configured ? 'Replace PDF' : 'Upload PDF'}
                <input type="file" accept="application/pdf,.pdf" disabled={loading || uploadingType !== null} onChange={event => void handleUpload(type, event)} />
              </label>
            </article>
          )
        })}
      </section>

      <section className="hr-card hr-template-fields">
        <header><h2>Supported PDF field names</h2><p>Use these field names in your fillable PDF; unsupported names remain unchanged.</p></header>
        <div>{fields.map(field => <code key={field}>{field}</code>)}</div>
      </section>
    </main>
  )
}
