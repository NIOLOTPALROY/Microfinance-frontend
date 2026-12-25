import { printSheet } from '@/printing/printSheet'
import type { RepaymentLedgerItem } from '../loans/personal/services/personalLoanAccountService'
import { formatLoanCurrencyDetailed } from '../loans/personal/utils/loanFormatting'

export function printRepaymentReceipt(payment: RepaymentLedgerItem) {
  const receipt = document.createElement('article')
  receipt.className = 'payment-receipt'
  const heading = document.createElement('header')
  const title = document.createElement('h1')
  title.textContent = 'Payment receipt'
  const amount = document.createElement('strong')
  amount.textContent = formatLoanCurrencyDetailed(payment.amount)
  const product = document.createElement('span')
  product.textContent = 'Personal loan collection'
  const amountLabel = document.createElement('span')
  amountLabel.textContent = 'Amount received'
  const labelGroup = document.createElement('div')
  labelGroup.append(product, title)
  const total = document.createElement('div')
  total.append(amountLabel, amount)
  heading.append(labelGroup, total)

  const paidAt = new Date(payment.date)
  const paymentDate = Number.isNaN(paidAt.getTime()) ? payment.date : paidAt.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: payment.date.length > 10 ? 'short' : undefined,
    timeZone: 'Asia/Kolkata',
  })
  const fields = [
    ['Member', payment.customerName],
    ['Member ID', payment.memberId],
    ['Loan account', payment.accountNo],
    ['Branch', payment.branch],
    ['Payment date', paymentDate],
    ['Payment method', payment.paymentMethod],
    ['Transaction reference', payment.reference],
    ['Received by', payment.receivedBy],
  ]
  const details = document.createElement('dl')
  for (const [label, value] of fields) {
    const group = document.createElement('div')
    const term = document.createElement('dt')
    const description = document.createElement('dd')
    term.textContent = label
    description.textContent = value || '—'
    group.append(term, description)
    details.append(group)
  }
  receipt.append(heading, details)
  return printSheet({
    title: 'Payment receipt ' + payment.id,
    reference: payment.id,
    date: payment.date,
    content: receipt,
  })
}
