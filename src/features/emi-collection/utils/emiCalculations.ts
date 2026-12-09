export function toPaise(amount: number): number {
  return Math.round((Number(amount) + Number.EPSILON) * 100)
}

export function fromPaise(amount: number): number {
  return amount / 100
}

export function formatEmiMoney(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

export function allocatePayment(scheduledAmount: number, outstandingAmount: number, paymentAmount: number) {
  const scheduledPaise = toPaise(scheduledAmount)
  const outstandingPaise = toPaise(outstandingAmount)
  const paymentPaise = toPaise(paymentAmount)
  const appliedPaise = Math.min(paymentPaise, Math.max(0, outstandingPaise))
  const remainingPaise = Math.max(0, outstandingPaise - appliedPaise)
  const advancePaise = Math.max(0, paymentPaise - appliedPaise)
  return {
    appliedAmount: fromPaise(appliedPaise),
    remainingAmount: fromPaise(remainingPaise),
    advanceAmount: fromPaise(advancePaise),
    scheduledAmount: fromPaise(scheduledPaise),
  }
}
