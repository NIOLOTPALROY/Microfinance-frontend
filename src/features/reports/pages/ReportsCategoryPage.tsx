import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { reportCategories, reportList } from '../constants/reportList'
import ReportCardGrid from '../components/ReportCardGrid'
import '../styles/reports.css'

export default function ReportsCategoryPage() {
  const { categoryId } = useParams()
  const category = reportList.find(item => item.id === categoryId)
  const categoryDetails = reportCategories.find(item => item.id === categoryId)

  if (!category || !categoryDetails) {
    return (
      <main className="reports-page">
        <div className="reports-home-empty">
          <strong>Report category not found</strong>
          <span>Select a category from the Reports navigation.</span>
          <Link to="/">Back to dashboard</Link>
        </div>
      </main>
    )
  }

  const Icon = categoryDetails.icon

  return (
    <main className="reports-page reports-category-page">
      <Link className="reports-back-button" to="/">
        <ArrowLeft size={15} aria-hidden="true" />
        Back to dashboard
      </Link>
      <header className="reports-category-header">
        <nav className="reports-breadcrumb reports-category-breadcrumb" aria-label="Breadcrumb">
          <span>Reports</span>
          <ChevronRight size={13} aria-hidden="true" />
          <strong aria-current="page">{category.title}</strong>
        </nav>
        <div className="reports-category-heading">
          <span className="reports-category-heading__icon"><Icon size={20} aria-hidden="true" /></span>
          <div className="reports-category-heading__copy">
            <h1>{category.title}</h1>
            <p>{category.description}</p>
          </div>
          <span className="reports-category-count">
            {category.reports.length} {category.reports.length === 1 ? 'report' : 'reports'}
          </span>
        </div>
      </header>
      <ReportCardGrid reports={category.reports} />
    </main>
  )
}
