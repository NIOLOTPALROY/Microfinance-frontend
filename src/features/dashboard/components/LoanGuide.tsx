import { useRef, useState } from 'react'
import { Captions, Download, Monitor, Smartphone, Volume2 } from 'lucide-react'
import chapters from '../data/loanGuide.json'
import '../styles/loan-guide.css'

const source = import.meta.env.BASE_URL + 'loan-guide.mp4'

export default function LoanGuide() {
  const video = useRef<HTMLVideoElement>(null)
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState(false)
  const current = chapters[index]

  function selectChapter(next: number) {
    setIndex(next)
    const player = video.current
    if (!player || failed) return
    player.currentTime = chapters[next].start
    player.scrollIntoView({ block: 'nearest' })
    void player.play().catch(error => {
      if (error.name === 'NotSupportedError') setFailed(true)
    })
  }

  return (
    <section className="loan-guide" aria-labelledby="loan-guide-title">
      <header>
        <div>
          <h2 id="loan-guide-title">Personal loan tutorial</h2>
          <p>Application to first EMI · Hindi · 2:20 · Demo data</p>
        </div>
        <a download="Personal-Loan-Hindi.mp4" href={source}><Download size={16} /> Download video</a>
      </header>
      <div className="loan-guide__layout">
        <div>
          <video ref={video} controls playsInline preload="metadata" src={source}
            aria-label="Personal loan tutorial with Hindi captions"
            onError={() => setFailed(true)}
            onTimeUpdate={event => {
              const time = event.currentTarget.currentTime
              setIndex(Math.max(0, chapters.findLastIndex(item => item.start <= time)))
            }}
          />
          {failed && <p role="alert">Video unavailable. Select a chapter to read the steps below.</p>}
          <div className="loan-guide__instructions">
            <strong>
              {current.narrated ? <Volume2 size={16} /> : <Captions size={16} />}
              {current.platform} · {current.narrated ? 'Hindi audio' : 'Captions only'}
            </strong>
            <h3>{index + 1}. {current.title}</h3>
            <p lang="hi">{current.hindi}</p>
          </div>
        </div>
        <nav aria-label="Tutorial chapters">
          {chapters.map((item, i) => {
            const Icon = item.platform === 'Agent app' ? Smartphone : Monitor
            return (
              <button type="button" key={item.start} aria-current={index === i ? 'step' : undefined}
                onClick={() => selectChapter(i)}>
                <Icon size={18} />
                <span>{item.title}<small>{item.platform}{item.narrated ? '' : ' · Captions only'}</small></span>
                <time dateTime={`PT${item.start}S`}>{Math.floor(item.start / 60)}:{String(item.start % 60).padStart(2, '0')}</time>
              </button>
            )
          })}
        </nav>
      </div>
    </section>
  )
}
