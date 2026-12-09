import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  Clock,
  FileText,
  Landmark,
  Receipt,
  Scale,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReportDefinition } from '../types/report'
import './report-components.css'

const reportIcons: Record<string, LucideIcon> = {
  'loan-disbursement': Banknote,
  'active-closed-loans': Briefcase,
  'loan-application-status': FileText,
  'personal-group-summary': Users,
  'outstanding-principal-interest': Landmark,
  'daily-collection': CalendarDays,
  'due-upcoming-emi': Clock,
  'overdue-defaulters': AlertTriangle,
  'collection-efficiency': BarChart3,
  'branch-performance': Building2,
  'employee-performance': UserRound,
  'income-report': Receipt,
  'cash-book': BookOpen,
  'profit-loss': Scale,
}

type ReportCardTone = 'blue' | 'green' | 'violet' | 'amber' | 'teal' | 'rose'

const reportTones: Record<string, ReportCardTone> = {
  'loan-disbursement': 'green',
  'active-closed-loans': 'blue',
  'loan-application-status': 'violet',
  'personal-group-summary': 'teal',
  'outstanding-principal-interest': 'amber',
  'daily-collection': 'blue',
  'due-upcoming-emi': 'amber',
  'overdue-defaulters': 'rose',
  'collection-efficiency': 'green',
  'branch-performance': 'blue',
  'employee-performance': 'violet',
  'income-report': 'green',
  'cash-book': 'teal',
  'profit-loss': 'amber',
}

type Props = {
  reports: ReportDefinition[]
}

export default function ReportCardGrid({ reports }: Props) {
  return (
    <ul className="reports-card-grid" aria-label="Reports in this category">
      {reports.map(report => {
        const Icon = reportIcons[report.id] ?? FileText
        const tone = reportTones[report.id] ?? 'blue'
        return (
          <li key={report.id}>
            <Link className={`reports-card reports-card--${tone}`} to={report.path}>
              <span className="reports-card__icon"><Icon size={18} aria-hidden="true" /></span>
              <strong className="reports-card__title">{report.name}</strong>
              <span className="reports-card__description">{report.description}</span>
              <span className="reports-card__action">
                View report <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
