import { useState } from 'react'
import { ArrowLeft, ArrowRight, Lightbulb } from 'lucide-react'
import Valley from '../../../components/Valley'
import BrandLogo from './BrandLogo'

const tips = [
  'Record each collection on the spot and give the member a receipt.',
  'Explain the interest rate, charges and repayment dates before disbursal.',
  'Check repayment capacity first. A right-sized loan protects the family.',
]

function GrowthHero() {
  const [tipIndex, setTipIndex] = useState(0)

  return (
    <section className="growth-hero" aria-label="AM Door To Door Micro Foundation">
      <BrandLogo />
      <div className="growth-hero__copy">
        <h1>Small loans.<br /><em>Big growth.</em></h1>
        <p>Manage members, loans and daily collections in one place.</p>
      </div>
      <Valley />
      <div className="field-tips">
        <div>
          <strong><Lightbulb size={16} /> Field tip</strong>
          <p aria-live="polite">{tips[tipIndex]}</p>
        </div>
        <button type="button" aria-label="Previous tip" onClick={() => setTipIndex((tipIndex + tips.length - 1) % tips.length)}>
          <ArrowLeft size={17} />
        </button>
        <button type="button" aria-label="Next tip" onClick={() => setTipIndex((tipIndex + 1) % tips.length)}>
          <ArrowRight size={17} />
        </button>
      </div>
    </section>
  )
}

export default GrowthHero
