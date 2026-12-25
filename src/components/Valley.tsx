// Themeable landscape shared by the sign-in panel and the dashboard.
function Valley() {
  return (
    <svg className="valley" viewBox="0 0 800 410" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="valley-sun" x2="0" y2="1">
          <stop stopColor="var(--sun)" />
          <stop offset="1" stopColor="var(--light)" />
        </linearGradient>
        <linearGradient id="valley-slope" x2=".2" y2="1">
          <stop stopColor="var(--field)" />
          <stop offset="1" stopColor="var(--shade)" />
        </linearGradient>
        <g id="cottage">
          <path fill="var(--light)" d="M0 0v-35l26-25 27 25V0Z" />
          <path fill="var(--field)" d="M53 0v-35h55V0Z" />
          <path fill="var(--pine)" d="M-7-32l32-32h58l33 32H51L25-57 1-32ZM20 0v-25h12V0ZM65-23h10v14H65Zm22 0h10v14H87Z" />
          <path stroke="var(--field)" strokeWidth="3" d="M20-40h11" />
          <path d="M31-59h52m-46 6h53m-47 6h52m-46 6h53" stroke="var(--light)" opacity=".3" />
        </g>
        <g id="palm">
          <path d="M-3 2Q6-77 0-131Q10-84 5 2Z" />
          <path id="frond" d="M0-128Q22-157 58-129Q43-135 37-134l-7-5 3 5-10 1-4-4 1 5-9 1-1-2-1 3Z" />
          {[32, 70, -47, 145, 183, 216].map(angle => (
            <use key={angle} href="#frond" transform={`rotate(${angle} 0 -128) scale(.94 ${angle > 90 ? -1 : 1}) translate(0 ${angle > 90 ? 256 : 0})`} />
          ))}
        </g>
        <g id="tree">
          <path d="M-4 1L0-78 4 1Z" />
          <path d="M0-19C-42-27-17-110 1-112 19-112 39-20 0-19" />
          <path d="M0-19v-83l2 45 11-20-11 25v20l-1 13m-1-17-13-26 13 21" fill="var(--light)" opacity=".45" />
        </g>
        <path id="bird" d="M-16-5Q-6-7 0 1Q5-9 19-10Q6-7 0 6Q-6-4-16-5" />
        <pattern id="furrows" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
          <path stroke="var(--light)" opacity=".35" d="M0 0V6" strokeWidth="2" />
        </pattern>
      </defs>

      <g transform="translate(554 160)">
        {[112, 146, 188, 235].map(r => <circle key={r} r={r} fill="none" stroke="var(--light)" opacity=".16" />)}
        <circle r="84" fill="url(#valley-sun)" />
      </g>
      <g fill="var(--light)">
        <use href="#bird" transform="translate(387 93) rotate(14)" />
        <use href="#bird" transform="translate(423 68) scale(.7)" />
        <use href="#bird" transform="translate(354 78) scale(.54)" />
        <use href="#bird" transform="translate(681 51) scale(.6)" />
      </g>
      <path fill="var(--field)" opacity=".6" d="M0 144Q64 126 108 158T233 177Q288 151 344 167T483 172Q565 126 619 144T800 99V319H0" />
      <path fill="var(--field)" d="M0 120C162 111 230 253 435 188S610 199 800 130V290H0" />
      <path fill="var(--shade)" d="M800 116Q655 125 546 182T242 182Q94 141 0 181V315H800" />
      <path fill="var(--field)" d="M0 206C180 104 335 282 800 175V348H0" />
      <path fill="var(--light)" d="M230 214Q430 242 800 169V240L330 261" />
      <path fill="var(--shade)" d="M0 171Q161 138 476 256H0" />
      <path fill="url(#furrows)" d="M0 171Q161 138 476 256H0" />

      <g fill="var(--pine)">
        <use href="#tree" transform="translate(132 200) scale(.48)" />
        <use href="#cottage" transform="translate(140 197) scale(.41)" />
        <use href="#cottage" transform="translate(181 201) scale(.31)" />
        <use href="#tree" transform="translate(231 213) scale(.59)" />
        <use href="#tree" transform="translate(253 217) scale(.37)" />
        <use href="#palm" transform="translate(602 216) scale(.64) rotate(-9)" />
        <use href="#palm" transform="translate(621 213) scale(.82) rotate(7)" />
        <use href="#cottage" transform="translate(561 227) scale(.74)" />
        <use href="#cottage" transform="translate(673 220) scale(.89)" />
        <use href="#cottage" transform="translate(618 233)" />
        <use href="#tree" transform="translate(540 231) scale(.63)" />
        <use href="#tree" transform="translate(516 234) scale(.4)" />
        <use href="#tree" transform="translate(786 235) scale(1.1)" />
      </g>
      <path fill="url(#valley-slope)" d="M0 218Q192 161 465 266L800 229V410H0" />
      <g stroke="var(--light)" fill="none" opacity=".55">
        {Array.from({length: 12}, (_, i) => <path key={i} d={`M0 ${221+i*12}Q${170-i*10} ${164+i*4} 465 268`} />)}
      </g>
      <path fill="var(--field)" d="M800 213Q544 199 123 335L0 410H800" />
      <path fill="var(--light)" d="M800 214Q552 204 251 300Q526 227 800 239" />
      <path fill="var(--light)" d="M573 219C286 251 731 275 207 373L402 368C750 263 328 252 573 219" />
      <path fill="var(--shade)" d="M800 249Q544 240 408 362L800 409" />
      <g stroke="var(--field)" fill="none">
        {Array.from({length: 12}, (_, i) => <path key={i} d={`M800 ${253+i*11}Q${581+i*6} ${244+i*3} 416 362`} strokeWidth={1+i*.17} />)}
      </g>
      <g fill="var(--pine)">
        <use href="#palm" transform="translate(42 298) scale(1.49) rotate(10)" />
        <use href="#palm" transform="translate(89 301) scale(1.12) rotate(-9)" />
        <use href="#tree" transform="translate(130 309) scale(.91)" />
        <use href="#tree" transform="translate(165 311) scale(.6)" />
        <path d="M0 232Q30 217 65 260Q90 244 111 271Q150 266 181 298Q248 291 313 340Q610 370 800 271V410H0" />
        <path fill="var(--near)" d="M0 263Q125 288 216 338Q431 393 645 293Q751 247 800 265V410H0" />
      </g>
    </svg>
  )
}

export default Valley
