export type CompanyDashboardDirector = {
  id: string
  name: string
  designation: 'Managing Director' | 'Director'
  investment: number
  portrait: string
}

function createPortrait(background: string, skin: string, hair: string, shirt: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${background}"/><stop offset="1" stop-color="#f4f8ff"/></linearGradient></defs>
    <rect width="120" height="120" rx="60" fill="url(#bg)"/>
    <path d="M20 120c3-27 18-40 40-40s37 13 40 40" fill="${shirt}"/>
    <path d="M38 52c0-21 10-34 25-34 17 0 25 14 22 36l-7 14H44z" fill="${hair}"/>
    <ellipse cx="60" cy="51" rx="21" ry="25" fill="${skin}"/>
    <path d="M39 49c2-20 11-31 25-31 12 0 21 9 23 25-10-2-17-8-21-15-6 10-15 17-27 21" fill="${hair}"/>
    <path d="M51 56h2m14 0h2" stroke="#39445a" stroke-width="3" stroke-linecap="round"/>
    <path d="M54 68c4 3 8 3 12 0" fill="none" stroke="#a95751" stroke-width="2" stroke-linecap="round"/>
  </svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export const demoCompanyOverview = {
  name: 'DoorToDoor Microfinance',
  tagline: 'Building financial confidence, one community at a time.',
  foundedYear: 2016,
  totalLoansIssued: 1284,
  totalClients: 2450,
} as const

export const demoCompanyDirectors: CompanyDashboardDirector[] = [
  {
    id: 'demo-director-nilotpal',
    name: 'Nilotpal Roy',
    designation: 'Managing Director',
    investment: 6_000_000,
    portrait: createPortrait('#d7eaff', '#c98662', '#263a55', '#3270b7'),
  },
  {
    id: 'demo-director-koyel',
    name: 'Koyel Giri',
    designation: 'Director',
    investment: 5_000_000,
    portrait: createPortrait('#efe4ff', '#d99d79', '#342940', '#7d67bc'),
  },
  {
    id: 'demo-director-jagannath',
    name: 'Jagannath Pradhan',
    designation: 'Director',
    investment: 4_000_000,
    portrait: createPortrait('#d9f3eb', '#9c654a', '#302d30', '#148b7b'),
  },
]

export const demoCompanyGrowth = [
  { month: 'Jan', growth: 54 },
  { month: 'Feb', growth: 61 },
  { month: 'Mar', growth: 67 },
  { month: 'Apr', growth: 73 },
  { month: 'May', growth: 82 },
  { month: 'Jun', growth: 91 },
  { month: 'Jul', growth: 103 },
  { month: 'Aug', growth: 111 },
  { month: 'Sep', growth: 124 },
  { month: 'Oct', growth: 136 },
  { month: 'Nov', growth: 148 },
  { month: 'Dec', growth: 163 },
] as const

export const demoDirectorPortraits = demoCompanyDirectors.map(({ portrait }) => portrait)
