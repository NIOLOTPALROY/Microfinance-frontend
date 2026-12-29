const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const collectionFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatCollectionAmount(amount: number) {
  return collectionFormatter.format(amount)
}

export default function formatCurrency(amount: number) {
  return inrFormatter.format(amount)
}
