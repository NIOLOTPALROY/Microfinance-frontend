
import brandLogo from '../../../assets/Logo.webp'

interface BrandLogoProps {
  className?: string
}

function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <a
      href="/"
      aria-label="AM Door To Door Micro Foundation home"
      className={`brand group inline-flex items-center gap-3 no-underline ${className}`}
    >
      <img className="brand__logo" src={brandLogo} alt="" />
      <span className="brand__copy">
        <span className="brand__title">AM Door To Door</span>
        <span className="brand__subtitle">Micro Foundation</span>
      </span>
    </a>
  )
}

export default BrandLogo
