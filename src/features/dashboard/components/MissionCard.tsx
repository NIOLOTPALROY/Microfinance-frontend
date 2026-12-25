import { ArrowUpRight, Sprout } from 'lucide-react'

function MissionCard({ onOpenMission }: { onOpenMission: () => void }) {
  return (
    <button className="mission-card" type="button" onClick={onOpenMission} title="Our mission">
      <Sprout size={20} />
      <span>Our mission</span>
      <ArrowUpRight size={16} />
    </button>
  )
}

export default MissionCard
