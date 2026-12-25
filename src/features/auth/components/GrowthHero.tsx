import { useEffect, useState } from 'react'
import BrandLogo from './BrandLogo'

const tips = [
  'Record every collection on the spot and give the member a receipt.',
  'Explain the interest rate, charges and repayment dates before disbursal.',
  'Check repayment capacity first. A right-sized loan protects the family.',
]

function GrowthHero() {
  const [tipIndex, setTipIndex] = useState(0)
  const [tipVisible, setTipVisible] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => {
      setReducedMotion(preference.matches)
      if (preference.matches) setTipVisible(true)
    }
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    if (reducedMotion) return

    let transitionTimeout: number | undefined
    const rotationInterval = window.setInterval(() => {
      setTipVisible(false)
      transitionTimeout = window.setTimeout(() => {
        setTipIndex((current) => (current + 1) % tips.length)
        setTipVisible(true)
      }, 400)
    }, 3500)

    return () => {
      window.clearInterval(rotationInterval)
      if (transitionTimeout !== undefined) window.clearTimeout(transitionTimeout)
    }
  }, [reducedMotion])

  return (
    <section className="growth-hero" aria-label="AM Door To Door Micro Foundation overview">
      <div className="growth-hero__particles" aria-hidden="true">
        {Array.from({ length: 16 }, (_, index) => (
          <span className="growth-hero__particle" key={index} />
        ))}
      </div>
      <div className="growth-hero__brand">
        <BrandLogo />
      </div>

      <div className="growth-hero__copy">
        <h1>Small loans.<br /><em>Big growth.</em></h1>
        <p>Members, loans and daily collections in one clear workspace.</p>
      </div>

      <svg className="growth-hero__art" viewBox="0 -40 500 330" role="img" aria-label="A growth chart with savings, borrowing, investment, earnings and growth">
        <rect className="growth-hero__bar" x="40" y="200" width="54" height="50" rx="8" fill="#c9f26a" fillOpacity="0.3" />
        <text x="67" y="278" textAnchor="middle" fill="#cfd8d0" fontSize="13">Save</text>
        <rect className="growth-hero__bar" x="132" y="165" width="54" height="85" rx="8" fill="#c9f26a" fillOpacity="0.44" />
        <text x="159" y="278" textAnchor="middle" fill="#cfd8d0" fontSize="13">Borrow</text>
        <rect className="growth-hero__bar" x="224" y="125" width="54" height="125" rx="8" fill="#c9f26a" fillOpacity="0.58" />
        <text x="251" y="278" textAnchor="middle" fill="#cfd8d0" fontSize="13">Invest</text>
        <rect className="growth-hero__bar" x="316" y="85" width="54" height="165" rx="8" fill="#c9f26a" fillOpacity="0.72" />
        <text x="343" y="278" textAnchor="middle" fill="#cfd8d0" fontSize="13">Earn</text>
        <rect className="growth-hero__bar" x="408" y="45" width="54" height="205" rx="8" fill="#c9f26a" fillOpacity="0.86" />
        <text x="435" y="278" textAnchor="middle" fill="#cfd8d0" fontSize="13">Grow</text>
        <path className="growth-hero__trend" d="M60 185 L152 150 L244 110 L336 70 L440 22" fill="none" stroke="#fff" strokeWidth="2" />

        {[67, 159, 251, 343, 435].map((x, index) => (
          <g className={`growth-hero__coin growth-hero__coin--${index + 1}`} key={x} transform={`translate(${x} 0)`}>
            <g className="growth-hero__coin-drop">
              <circle r="13" fill="#fbbf24" stroke="#fde68a" strokeWidth="2" />
              <text y="5" textAnchor="middle" fontSize="14" fontWeight="700" fill="#713f12">₹</text>
            </g>
          </g>
        ))}

        {[{ x: 67, y: 200 }, { x: 159, y: 165 }, { x: 251, y: 125 }, { x: 343, y: 85 }].map((plant, index) => (
          <g
            className={`growth-hero__plant growth-hero__plant--${index + 1}`}
            key={plant.x}
            transform={`translate(${plant.x} ${plant.y}) scale(${0.8 + index * 0.1})`}
          >
            <path d="M0 0V-24" stroke="#86c440" strokeWidth="3" />
            <path d="M0-20C-20-18-24-34-22-38C-6-38 0-30 0-20Z" fill="#86c440" />
            <path d="M0-24C18-22 24-38 22-44C6-44 0-34 0-24Z" fill="#c9f26a" />
          </g>
        ))}

        {!reducedMotion && (
          <circle r="7" fill="#fff">
            <animateMotion dur="3.5s" repeatCount="indefinite" path="M60 185 L152 150 L244 110 L336 70 L440 22" />
          </circle>
        )}
        <circle className="growth-hero__ring" cx="440" cy="22" r="10" fill="none" stroke="#c9f26a" strokeWidth="2" />
      </svg>

      <p className={`growth-hero__tip${tipVisible ? '' : ' growth-hero__tip--hidden'}`} aria-live="polite">
        {tips[tipIndex]}
      </p>
    </section>
  )
}

export default GrowthHero
