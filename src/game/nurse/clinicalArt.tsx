/**
 * Medical-atlas painterly SVG clinical illustrations replacing crude procedural schematics.
 * Warm watercolor-gouache clinical palette matching the painted hospital plates
 * (warm cream linen, sterile surgical teal drapes, natural volumetric skin shading,
 * realistic hair/vessels/cotyledons/stainless-steel speculars).
 */
import type { ReactNode } from 'react'

/** Shared soft-paper & surgical-material SVG definitions (scoped by prefix to avoid ID collisions). */
export function AtlasDefs({ p }: { p: string }) {
  return (
    <defs>
      {/* Subtle watercolor paper grain */}
      <filter id={`${p}-grain`} x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" seed="7" result="noise" />
        <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.30  0 0 0 0.045 0" in="noise" result="tint" />
        <feComposite in="tint" in2="SourceGraphic" operator="atop" />
      </filter>

      {/* Soft ambient drop shadow */}
      <filter id={`${p}-shadow`} x="-15%" y="-15%" width="130%" height="135%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#231c15" floodOpacity="0.22" />
      </filter>

      {/* Warm skin volumetric shading */}
      <radialGradient id={`${p}-skin`} cx="48%" cy="38%" r="62%">
        <stop offset="0%" stopColor="#f3cdb0" />
        <stop offset="52%" stopColor="#e3b18e" />
        <stop offset="86%" stopColor="#cb916e" />
        <stop offset="100%" stopColor="#b57a59" />
      </radialGradient>

      {/* Inner thigh shading */}
      <linearGradient id={`${p}-thigh-l`} x1="0%" y1="30%" x2="100%" y2="55%">
        <stop offset="0%" stopColor="#c78d6a" />
        <stop offset="45%" stopColor="#eac0a0" />
        <stop offset="100%" stopColor="#d19874" />
      </linearGradient>
      <linearGradient id={`${p}-thigh-r`} x1="100%" y1="30%" x2="0%" y2="55%">
        <stop offset="0%" stopColor="#c78d6a" />
        <stop offset="45%" stopColor="#ecc3a4" />
        <stop offset="100%" stopColor="#d19874" />
      </linearGradient>

      {/* Sterile teal surgical drape */}
      <linearGradient id={`${p}-drape`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#6ea0ad" />
        <stop offset="48%" stopColor="#568795" />
        <stop offset="100%" stopColor="#3e6d7a" />
      </linearGradient>
      <linearGradient id={`${p}-drape-fold`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#365e6a" stopOpacity="0.42" />
        <stop offset="50%" stopColor="#89bac6" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#365e6a" stopOpacity="0.38" />
      </linearGradient>

      {/* Stretched perineal mucosa & pale distended perineum */}
      <radialGradient id={`${p}-mucosa`} cx="50%" cy="46%" r="54%">
        <stop offset="0%" stopColor="#993442" />
        <stop offset="68%" stopColor="#bd525e" />
        <stop offset="100%" stopColor="#d4767f" />
      </radialGradient>
      <radialGradient id={`${p}-perineum-bulge`} cx="50%" cy="42%" r="58%">
        <stop offset="0%" stopColor="#f8e5d8" />
        <stop offset="55%" stopColor="#ebbfa5" />
        <stop offset="100%" stopColor="#d49c7e" />
      </radialGradient>

      {/* Wet dark fetal scalp hair */}
      <radialGradient id={`${p}-crown`} cx="44%" cy="34%" r="60%">
        <stop offset="0%" stopColor="#4c382c" />
        <stop offset="38%" stopColor="#2e2018" />
        <stop offset="78%" stopColor="#1d130e" />
        <stop offset="100%" stopColor="#120b08" />
      </radialGradient>

      {/* Pearly umbilical cord */}
      <linearGradient id={`${p}-cord`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#9fb0bd" />
        <stop offset="28%" stopColor="#dde7ee" />
        <stop offset="58%" stopColor="#eef4f7" />
        <stop offset="85%" stopColor="#b0c0cc" />
        <stop offset="100%" stopColor="#8597a6" />
      </linearGradient>
      <linearGradient id={`${p}-cord-h`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#93a5b3" />
        <stop offset="26%" stopColor="#e2ebf1" />
        <stop offset="52%" stopColor="#f3f7fa" />
        <stop offset="80%" stopColor="#b5c5d1" />
        <stop offset="100%" stopColor="#7f91a0" />
      </linearGradient>

      {/* Stainless steel receiving tray */}
      <linearGradient id={`${p}-steel`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#e8ecef" />
        <stop offset="30%" stopColor="#cfd6dc" />
        <stop offset="58%" stopColor="#f2f5f7" />
        <stop offset="84%" stopColor="#aeb8c0" />
        <stop offset="100%" stopColor="#919ca6" />
      </linearGradient>
      <radialGradient id={`${p}-steel-well`} cx="46%" cy="42%" r="60%">
        <stop offset="0%" stopColor="#dce2e7" />
        <stop offset="72%" stopColor="#bac3cb" />
        <stop offset="100%" stopColor="#8f9aa4" />
      </radialGradient>

      {/* Placental tissue */}
      <radialGradient id={`${p}-placenta`} cx="46%" cy="44%" r="56%">
        <stop offset="0%" stopColor="#9e353d" />
        <stop offset="50%" stopColor="#81242c" />
        <stop offset="85%" stopColor="#631820" />
        <stop offset="100%" stopColor="#4a1017" />
      </radialGradient>
      <radialGradient id={`${p}-cotyledon`} cx="38%" cy="32%" r="65%">
        <stop offset="0%" stopColor="#b84850" />
        <stop offset="58%" stopColor="#87262f" />
        <stop offset="100%" stopColor="#5d151d" />
      </radialGradient>

      {/* Cream linen background */}
      <radialGradient id={`${p}-linen`} cx="50%" cy="45%" r="70%">
        <stop offset="0%" stopColor="#f6efe2" />
        <stop offset="75%" stopColor="#ebe1cf" />
        <stop offset="100%" stopColor="#ded2bc" />
      </radialGradient>

      {/* Gloved surgical hand */}
      <linearGradient id={`${p}-glove`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fbf6e8" />
        <stop offset="58%" stopColor="#ede2c7" />
        <stop offset="100%" stopColor="#d3c29e" />
      </linearGradient>

      {/* Warm rosy newborn skin volumetric shading */}
      <radialGradient id={`${p}-baby-skin`} cx="44%" cy="34%" r="68%">
        <stop offset="0%" stopColor="#fae0cc" />
        <stop offset="48%" stopColor="#efc0a4" />
        <stop offset="84%" stopColor="#d99d80" />
        <stop offset="100%" stopColor="#c28366" />
      </radialGradient>

      {/* Newborn linear body shading for curved trunk/limbs */}
      <linearGradient id={`${p}-baby-body`} x1="35%" y1="5%" x2="55%" y2="98%">
        <stop offset="0%" stopColor="#f9dcc6" />
        <stop offset="48%" stopColor="#eebe9f" />
        <stop offset="82%" stopColor="#d89c7f" />
        <stop offset="100%" stopColor="#c08064" />
      </linearGradient>

      {/* Soft rosy newborn cheek blush */}
      <radialGradient id={`${p}-baby-cheek`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#e58c82" stopOpacity="0.48" />
        <stop offset="100%" stopColor="#e58c82" stopOpacity="0" />
      </radialGradient>

      {/* Deep birth canal cavity */}
      <radialGradient id={`${p}-canal`} cx="50%" cy="48%" r="56%">
        <stop offset="0%" stopColor="#4f1621" />
        <stop offset="55%" stopColor="#7a2432" />
        <stop offset="86%" stopColor="#a8414f" />
        <stop offset="100%" stopColor="#c96570" />
      </radialGradient>
    </defs>
  )
}

/* ================================================================ Station 2 (Signs) & Midwife 1: Crowning Medical Atlas */

/**
 * High-detail medical-atlas lithotomy crowning illustration (1000 x 750 viewBox).
 * Preserves the exact anatomical landmark coordinates for Station 2 hotspots:
 *  - Crowning head centered around (500, 305)
 *  - Bulging perineum around (500, 472)
 *  - Pouting anus around (500, 527)
 */
export function CrowningAtlas({
  prefix = 'crown',
  children,
}: {
  prefix?: string
  children?: ReactNode
}) {
  return (
    <svg viewBox="0 0 1000 750" className="block h-full w-full select-none" role="img" aria-label="Medical illustration of lithotomy view showing crowning fetal head, bulging perineum, and pouting anus framed by sterile teal drapes.">
      <AtlasDefs p={prefix} />
      <g filter={`url(#${prefix}-grain)`}>
        {/* Sterile surgical drape table backdrop */}
        <rect width="1000" height="750" fill={`url(#${prefix}-drape)`} />
        {/* Soft fabric drapery folds */}
        <path d="M0 0 Q180 180 140 750 L0 750 Z" fill={`url(#${prefix}-drape-fold)`} />
        <path d="M1000 0 Q820 180 860 750 L1000 750 Z" fill={`url(#${prefix}-drape-fold)`} />

        {/* Central anatomical pelvic & perineal field */}
        <path
          d="M210 75 C320 42 680 42 790 75 C825 220 820 440 760 585 C670 645 330 645 240 585 C180 440 175 220 210 75 Z"
          fill={`url(#${prefix}-skin)`}
          stroke="#a87051"
          strokeWidth="2.5"
        />
        {/* Soft medial inguinal & gluteal shading for natural 3D pelvic contour */}
        <path d="M275 115 C255 240 265 425 320 568" stroke="#b97f5e" strokeWidth="18" strokeOpacity="0.22" strokeLinecap="round" fill="none" />
        <path d="M725 115 C745 240 735 425 680 568" stroke="#b97f5e" strokeWidth="18" strokeOpacity="0.22" strokeLinecap="round" fill="none" />

        {/* Sterile leg drapes folded cleanly over flexed thighs along inguinal creases (no stray slivers) */}
        <path d="M-10 -10 L300 -10 C258 155 248 360 285 605 L245 760 L-10 760 Z" fill={`url(#${prefix}-drape)`} stroke="#365d68" strokeWidth="3" />
        <path d="M1010 -10 L700 -10 C742 155 752 360 715 605 L755 760 L1010 760 Z" fill={`url(#${prefix}-drape)`} stroke="#365d68" strokeWidth="3" />
        {/* Drape highlight creases */}
        <path d="M85 10 Q145 270 120 740" stroke="#9ec9d4" strokeWidth="6" strokeOpacity="0.25" fill="none" />
        <path d="M915 10 Q855 270 880 740" stroke="#9ec9d4" strokeWidth="6" strokeOpacity="0.25" fill="none" />
        <path d="M210 10 Q195 310 215 740" stroke="#2c515c" strokeWidth="4" strokeOpacity="0.22" fill="none" />
        <path d="M790 10 Q805 310 785 740" stroke="#2c515c" strokeWidth="4" strokeOpacity="0.22" fill="none" />

        {/* Upper abdominal sterile surgical drape hem */}
        <path d="M160 -10 L840 -10 L805 110 Q500 138 195 110 Z" fill={`url(#${prefix}-drape)`} stroke="#365d68" strokeWidth="3" />
        <path d="M210 96 Q500 122 790 96" stroke="#8fc0cc" strokeWidth="3" strokeOpacity="0.45" fill="none" />

        {/* Lower under-buttock sterile drape & clean absorbent sheet */}
        <path d="M195 578 Q500 622 805 578 L840 760 L160 760 Z" fill={`url(#${prefix}-drape)`} stroke="#365d68" strokeWidth="3" />
        <path d="M275 610 Q500 644 725 610 L745 750 L255 750 Z" fill="#edf2f0" stroke="#b9c6c1" strokeWidth="2" />

        {/* Mons & outer labia majora contours (anatomical medical illustration) */}
        <path d="M500 126 C400 152 332 238 338 336 C344 414 398 466 472 478" fill="none" stroke="#b27858" strokeWidth="4" strokeLinecap="round" opacity="0.72" />
        <path d="M500 126 C600 152 668 238 662 336 C656 414 602 466 528 478" fill="none" stroke="#b27858" strokeWidth="4" strokeLinecap="round" opacity="0.72" />
        <path d="M500 144 C418 166 358 242 362 328 C367 398 416 446 500 456 C584 446 633 398 638 328 C642 242 582 166 500 144 Z" fill="#d99a7e" opacity="0.42" />

        {/* Stretched thin, pale, glistening BULGING PERINEUM (y ~ 450..505) */}
        <path
          d="M398 432 Q500 508 602 432 Q592 500 500 512 Q408 500 398 432 Z"
          fill={`url(#${prefix}-perineum-bulge)`}
          stroke="#c88d70"
          strokeWidth="1.8"
        />
        {/* Specular highlight showing tense stretched perineal skin */}
        <path d="M446 474 Q500 490 554 474" stroke="#fff7f0" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.78" />
        <path d="M465 486 Q500 495 535 486" stroke="#d18b6e" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.45" />

        {/* Distended vulvar introitus rim */}
        <ellipse cx="500" cy="305" rx="126" ry="148" fill={`url(#${prefix}-mucosa)`} stroke="#8f3240" strokeWidth="3.5" />

        {/* CROWNING FETAL HEAD: wet dark hair, curved hair whorls, vernix highlight */}
        <ellipse cx="500" cy="305" rx="112" ry="134" fill={`url(#${prefix}-crown)`} stroke="#4a2824" strokeWidth="2" />
        {/* Individual glistening wet dark hair strands */}
        {[-74, -52, -30, -10, 10, 30, 52, 74].map((dx, idx) => (
          <path
            key={dx}
            d={`M${500 + dx * 0.65} ${185 + Math.abs(dx) * 0.35} Q${500 + dx * 1.15} 300 ${500 + dx * 0.72} ${415 - Math.abs(dx) * 0.3}`}
            stroke={idx % 2 === 0 ? '#5c4538' : '#3d2c23'}
            strokeWidth="2.4"
            fill="none"
            opacity="0.58"
          />
        ))}
        {/* Wet glistening crown specular reflection + tiny vernix streak */}
        <ellipse cx="468" cy="252" rx="34" ry="22" fill="#ffffff" opacity="0.14" transform="rotate(-18 468 252)" />
        <path d="M542 268 Q554 282 546 300" stroke="#f5eee0" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.42" />

        {/* POUTING ANUS (centered cleanly at 500, 527) */}
        <g>
          <ellipse cx="500" cy="527" rx="28" ry="22" fill="#ba7d65" opacity="0.6" />
          <ellipse cx="500" cy="527" rx="19" ry="15" fill="#7d3b38" stroke="#995749" strokeWidth="2.4" />
          <ellipse cx="500" cy="527" rx="9" ry="7" fill="#4f1e1e" />
          {/* Subtle radial mucosal pouting folds */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180
            return (
              <line
                key={deg}
                x1={500 + Math.cos(rad) * 10}
                y1={527 + Math.sin(rad) * 8}
                x2={500 + Math.cos(rad) * 21}
                y2={527 + Math.sin(rad) * 16}
                stroke="#6b2e2c"
                strokeWidth="1.4"
                opacity="0.55"
              />
            )
          })}
        </g>
      </g>
      {children}
    </svg>
  )
}

/* ================================================================ Station 9: Placental Separation Medical Atlas */

/**
 * Replaces ugly separation.jpg with a clear medical-atlas plate (1000 x 750 viewBox):
 *  - Upper-left circular abdominal inset (cx=230, cy=285): Firm, globular, risen uterus
 *  - Center vertical cord (x=430..570, y=135..480): Lengthening clamped umbilical cord
 *  - Center lower (x=400..600, y=495..570): Sudden gush of blood onto underpad
 *  - Bottom center (x=240..760, y=570..690): Placenta visible at the vulva above stainless tray
 */
export function SeparationAtlas({ prefix = 'sep' }: { prefix?: string }) {
  return (
    <svg viewBox="0 0 1000 750" className="block h-full w-full select-none" role="img" aria-label="Medical illustration of the four signs of placental separation: firm globular risen uterus inset, lengthening cord, gush of blood, and placenta visible at vulva.">
      <AtlasDefs p={prefix} />
      <g filter={`url(#${prefix}-grain)`}>
        <rect width="1000" height="750" fill={`url(#${prefix}-drape)`} />
        <path d="M0 0 Q190 220 155 750 L0 750 Z" fill={`url(#${prefix}-drape-fold)`} />
        <path d="M1000 0 Q810 220 845 750 L1000 750 Z" fill={`url(#${prefix}-drape-fold)`} />

        {/* Draped pelvic field */}
        <path
          d="M275 85 C370 48 630 48 725 85 C775 200 778 415 710 545 C635 612 365 612 290 545 C222 415 225 200 275 85 Z"
          fill={`url(#${prefix}-skin)`}
          stroke="#a87051"
          strokeWidth="2.5"
        />
        <path d="M180 -10 L820 -10 L785 112 Q500 136 215 112 Z" fill={`url(#${prefix}-drape)`} stroke="#365d68" strokeWidth="3" />

        {/* Absorbent sterile underpad & stainless receiving tray below */}
        <path d="M210 532 Q500 568 790 532 L830 760 L170 760 Z" fill={`url(#${prefix}-drape)`} stroke="#365d68" strokeWidth="3" />
        <path d="M250 554 Q500 584 750 554 L780 740 L220 740 Z" fill="#f4f2ec" stroke="#c8c2b4" strokeWidth="2" />

        {/* Stainless receiving tray at bottom */}
        <ellipse cx="500" cy="645" rx="235" ry="72" fill={`url(#${prefix}-steel)`} stroke="#7e8a94" strokeWidth="3" filter={`url(#${prefix}-shadow)`} />
        <ellipse cx="500" cy="642" rx="198" ry="52" fill={`url(#${prefix}-steel-well)`} stroke="#8f9aa4" strokeWidth="1.5" />

        {/* Vulvar opening */}
        <path d="M500 148 C435 170 398 225 404 295 C410 348 446 382 500 392 C554 382 590 348 596 295 C602 225 565 170 500 148 Z" fill="#d4957a" opacity="0.55" />
        <ellipse cx="500" cy="272" rx="68" ry="82" fill={`url(#${prefix}-mucosa)`} stroke="#8c303e" strokeWidth="3" />

        {/* SUDDEN GUSH OF BLOOD trickling onto underpad (y ~ 485..575) */}
        <path
          d="M474 345 C470 420 445 488 424 524 C452 552 548 556 582 522 C560 486 532 420 526 345 Z"
          fill="#9e1925"
          opacity="0.72"
        />
        <ellipse cx="500" cy="526" rx="88" ry="28" fill="#8c1420" opacity="0.82" />
        <ellipse cx="484" cy="518" rx="44" ry="12" fill="#c93644" opacity="0.45" />

        {/* PLACENTA EDGE VISIBLE AT VULVA & DESCENDING INTO RECEIVING DISH */}
        <g filter={`url(#${prefix}-shadow)`}>
          <path
            d="M416 585 C430 554 466 544 500 546 C534 544 570 554 584 585 C602 624 568 666 500 670 C432 666 398 624 416 585 Z"
            fill={`url(#${prefix}-placenta)`}
            stroke="#4c1118"
            strokeWidth="2.5"
          />
          <circle cx="472" cy="602" r="24" fill={`url(#${prefix}-cotyledon)`} opacity="0.72" />
          <circle cx="526" cy="604" r="26" fill={`url(#${prefix}-cotyledon)`} opacity="0.7" />
          <circle cx="500" cy="632" r="24" fill={`url(#${prefix}-cotyledon)`} opacity="0.65" />
          {/* Glistening membrane sheen */}
          <path d="M448 584 Q500 568 552 586" stroke="#f7dfe2" strokeWidth="3" strokeOpacity="0.35" fill="none" />
        </g>

        {/* LENGTHENING UMBILICAL CORD with ivory clamp descended lower */}
        <g filter={`url(#${prefix}-shadow)`}>
          <path d="M500 264 C520 330 484 410 502 478 C514 522 522 562 504 592" stroke={`url(#${prefix}-cord)`} strokeWidth="26" strokeLinecap="round" fill="none" />
          {/* Spiraled Wharton's jelly vessels inside cord */}
          <path d="M495 274 C515 316 490 356 506 396 C518 432 488 470 508 510 C518 538 510 568 500 586" stroke="#854e63" strokeWidth="4.5" strokeOpacity="0.45" fill="none" />
          <path d="M506 274 C490 318 516 358 494 398 C484 434 514 472 496 512 C488 540 506 566 510 584" stroke="#5b7c99" strokeWidth="3.5" strokeOpacity="0.45" fill="none" />
          {/* Ivory plastic cord clamp showing lengthened position */}
          <g transform="translate(502 456) rotate(-6)">
            <rect x="-32" y="-12" width="64" height="24" rx="6" fill="#f4efe2" stroke="#b3a483" strokeWidth="2.5" />
            <line x1="-22" y1="-4" x2="22" y2="-4" stroke="#c7ba9c" strokeWidth="2.5" />
            <line x1="-22" y1="4" x2="22" y2="4" stroke="#c7ba9c" strokeWidth="2.5" />
          </g>
        </g>

        {/* UPPER-LEFT MEDICAL ATLAS INSET: Firm, Globular, Risen Uterus in Abdomen */}
        <g filter={`url(#${prefix}-shadow)`}>
          <circle cx="230" cy="285" r="134" fill="#f7f1e5" stroke="#ffffff" strokeWidth="8" />
          <clipPath id={`${prefix}-inset-clip`}>
            <circle cx="230" cy="285" r="128" />
          </clipPath>
          <g clipPath={`url(#${prefix}-inset-clip)`}>
            {/* Mother's lower torso / abdomen in cutaway view */}
            <rect x="96" y="150" width="268" height="270" fill="#eef4f6" />
            <path d="M110 155 C120 270 112 375 135 425 L325 425 C348 375 340 270 350 155 Z" fill={`url(#${prefix}-skin)`} stroke="#ad7556" strokeWidth="2.5" />
            {/* Umbilicus dimple */}
            <ellipse cx="230" cy="202" rx="7" ry="5" fill="#ad7556" opacity="0.7" />
            {/* Firm, globular risen uterine fundus right near umbilicus */}
            <circle cx="230" cy="288" r="64" fill="#c7646d" fillOpacity="0.48" stroke="#8f2935" strokeWidth="3.5" />
            <circle cx="214" cy="272" r="24" fill="#f7c8cc" opacity="0.38" />
            {/* Upward rise arrows showing fundus risen high */}
            <path d="M230 250 L230 220 M221 230 L230 218 L239 230" stroke="#1d6b45" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Symphysis pubis landmark below */}
            <path d="M188 380 Q230 368 272 380" stroke="#7d4f38" strokeWidth="3" strokeDasharray="6 5" fill="none" opacity="0.65" />
          </g>
          <circle cx="230" cy="285" r="134" fill="none" stroke="#365d68" strokeWidth="3" />
        </g>
      </g>
    </svg>
  )
}

/* ================================================================ Station 10: Delivered Placenta Medical Atlas */

/**
 * Replaces ugly blurry placenta.jpg (1000 x 750 viewBox):
 * Overhead stainless-steel receiving tray on warm cream tabletop holding a detailed
 * normal term placenta: lobulated cotyledons, translucent amnion/chorion membranes,
 * central cord insertion with branching chorionic vessels, and cut cord stump.
 */
export function PlacentaAtlas({ prefix = 'plac' }: { prefix?: string }) {
  const cotyledons: { cx: number; cy: number; rx: number; ry: number; rot: number }[] = [
    { cx: 432, cy: 365, rx: 48, ry: 36, rot: -18 },
    { cx: 515, cy: 342, rx: 52, ry: 38, rot: 8 },
    { cx: 586, cy: 388, rx: 46, ry: 38, rot: 25 },
    { cx: 416, cy: 438, rx: 48, ry: 40, rot: 12 },
    { cx: 492, cy: 422, rx: 54, ry: 44, rot: -6 },
    { cx: 576, cy: 458, rx: 46, ry: 38, rot: -15 },
    { cx: 456, cy: 500, rx: 48, ry: 36, rot: 6 },
    { cx: 536, cy: 502, rx: 48, ry: 36, rot: -10 },
  ]
  return (
    <svg viewBox="0 0 1000 750" className="block h-full w-full select-none" role="img" aria-label="Medical illustration of delivered term placenta in a stainless-steel tray showing intact cotyledons, membranes, central cord insertion, and umbilical cord vessels.">
      <AtlasDefs p={prefix} />
      <g filter={`url(#${prefix}-grain)`}>
        {/* Warm hospital linen tabletop */}
        <rect width="1000" height="750" fill={`url(#${prefix}-linen)`} />
        <path d="M0 580 Q500 555 1000 580 L1000 750 L0 750 Z" fill="#e2d6c0" opacity="0.55" />

        {/* Large shallow stainless-steel hospital receiving basin */}
        <ellipse cx="500" cy="410" rx="340" ry="272" fill={`url(#${prefix}-steel)`} stroke="#86929c" strokeWidth="4" filter={`url(#${prefix}-shadow)`} />
        <ellipse cx="500" cy="408" rx="296" ry="234" fill={`url(#${prefix}-steel-well)`} stroke="#9aa5ae" strokeWidth="2.5" />
        {/* Specular highlight on steel rim */}
        <path d="M235 280 Q360 175 560 172" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" strokeOpacity="0.55" fill="none" />

        {/* Translucent folded amnion & chorion membranes gathered cleanly around the rim */}
        <path
          d="M275 415 C266 320 338 232 458 220 C590 206 708 282 722 396 C736 512 645 606 512 612 C376 618 284 522 275 415 Z"
          fill="#d9c6c6"
          fillOpacity="0.46"
          stroke="#b89d9e"
          strokeWidth="2.5"
        />
        <path d="M312 522 Q415 595 568 584 Q662 560 700 475" stroke="#fff8f5" strokeWidth="4" strokeOpacity="0.55" fill="none" />

        {/* Main round placental disc */}
        <ellipse cx="500" cy="422" rx="184" ry="158" fill={`url(#${prefix}-placenta)`} stroke="#4e121a" strokeWidth="3.5" filter={`url(#${prefix}-shadow)`} />

        {/* Detailed lobulated cotyledons with subtle fibrous septa */}
        {cotyledons.map((c, idx) => (
          <ellipse
            key={idx}
            cx={c.cx}
            cy={c.cy}
            rx={c.rx}
            ry={c.ry}
            transform={`rotate(${c.rot} ${c.cx} ${c.cy})`}
            fill={`url(#${prefix}-cotyledon)`}
            stroke="#59151d"
            strokeWidth="2.2"
            opacity="0.84"
          />
        ))}

        {/* Glistening translucent amniotic sheen over fetal plate */}
        <ellipse cx="478" cy="390" rx="135" ry="102" fill="#f7e3e6" opacity="0.14" />

        {/* Radiating branching chorionic blood vessels from CENTRAL insertion (500, 392) */}
        <g fill="none" strokeLinecap="round">
          <path d="M500 392 Q452 356 382 340 M436 352 Q416 324 398 308" stroke="#c94452" strokeWidth="5.5" opacity="0.82" />
          <path d="M500 392 Q440 426 356 446 M426 428 Q398 468 378 486" stroke="#476c8e" strokeWidth="6" opacity="0.72" />
          <path d="M500 392 Q564 362 634 366 M574 364 Q602 336 626 324" stroke="#c94452" strokeWidth="5.5" opacity="0.82" />
          <path d="M500 392 Q568 432 632 478 M564 434 Q598 440 628 430" stroke="#476c8e" strokeWidth="6" opacity="0.72" />
          <path d="M500 392 Q494 468 478 538 M492 478 Q522 512 544 544" stroke="#b53644" strokeWidth="5" opacity="0.78" />
        </g>

        {/* Central umbilical cord insertion collar */}
        <ellipse cx="500" cy="392" rx="26" ry="20" fill="#d9e0e6" stroke="#8d9aa6" strokeWidth="2.5" />

        {/* Twisted pearly umbilical cord stump rising toward top-right (ending around 566, 264) */}
        <g filter={`url(#${prefix}-shadow)`}>
          <path d="M500 390 C508 352 540 318 564 268" stroke={`url(#${prefix}-cord)`} strokeWidth="26" strokeLinecap="round" fill="none" />
          <path d="M498 384 C512 356 526 332 558 274" stroke="#8c4a5e" strokeWidth="4.5" strokeOpacity="0.48" fill="none" />
          <path d="M506 386 C510 356 544 328 566 278" stroke="#537594" strokeWidth="3.5" strokeOpacity="0.48" fill="none" />
          {/* Neatly cut cord end showing 2 arteries + 1 vein */}
          <g transform="translate(566 264) rotate(24)">
            <ellipse cx="0" cy="0" rx="14" ry="10" fill="#e8eef2" stroke="#909fa9" strokeWidth="2" />
            <ellipse cx="0" cy="-3" rx="4.5" ry="3.2" fill="#7d1924" />
            <circle cx="-5" cy="3.5" r="2.2" fill="#69141e" />
            <circle cx="5" cy="3.5" r="2.2" fill="#69141e" />
          </g>
        </g>
      </g>
    </svg>
  )
}

/* ================================================================ Station 10 Inset: Umbilical Cord Cross-Section (2A1V) */

/**
 * Replaces blurry vessels.jpg with a crisp magnified cross-section of a healthy umbilical cord:
 * 1 larger thin-walled vein + 2 smaller thick-walled arteries embedded in pearly Wharton's jelly.
 */
export function VesselsAtlas({ prefix = 'ves' }: { prefix?: string }) {
  return (
    <svg viewBox="0 0 240 180" className="block h-full w-full select-none" role="img" aria-label="Magnified cross-section of umbilical cord showing two thick-walled arteries and one larger vein in Wharton's jelly.">
      <AtlasDefs p={prefix} />
      <rect width="240" height="180" fill={`url(#${prefix}-drape)`} />
      {/* Subtle cord sheath outer ring */}
      <circle cx="120" cy="90" r="62" fill="#dfe7ec" stroke="#8ea1ae" strokeWidth="4" filter={`url(#${prefix}-shadow)`} />
      {/* Translucent gelatinous Wharton's jelly interior */}
      <circle cx="120" cy="90" r="54" fill="#edf2f5" stroke="#c3d0d8" strokeWidth="2" />
      <ellipse cx="104" cy="74" rx="28" ry="18" fill="#ffffff" opacity="0.55" transform="rotate(-22 104 74)" />
      {/* ONE larger thin-walled umbilical vein (upper center) */}
      <g>
        <ellipse cx="120" cy="68" rx="20" ry="15" fill="#c7838a" stroke="#994b55" strokeWidth="2" />
        <ellipse cx="120" cy="68" rx="15" ry="10.5" fill="#7c1622" />
        <ellipse cx="115" cy="64" rx="4.5" ry="2.2" fill="#d96b77" opacity="0.55" />
      </g>
      {/* TWO smaller thick-walled muscular umbilical arteries (lower left & right) */}
      {[
        { cx: 96, cy: 110 },
        { cx: 144, cy: 110 },
      ].map((a, idx) => (
        <g key={idx}>
          <circle cx={a.cx} cy={a.cy} r="13.5" fill="#d49ca1" stroke="#9c555e" strokeWidth="2.4" />
          <circle cx={a.cx} cy={a.cy} r="7.5" fill="#6b121c" />
          <circle cx={a.cx - 2} cy={a.cy - 2} r="2" fill="#c95b67" opacity="0.55" />
        </g>
      ))}
    </svg>
  )
}

/* ================================================================ Midwife Station 5: Umbilical Cord & Ruler Atlas */

/**
 * Replaces ugly flat clamp.jpg with a medical-atlas wide 2:1 illustration (240 x 120 viewBox).
 * Preserves exact CLAMP_PICTURE coordinates: umbilicusX = 48, cordY = 62, pxPerCm = 20.
 */
export function ClampAtlas({ prefix = 'clmp' }: { prefix?: string }) {
  const ticks = Array.from({ length: 10 }, (_, i) => i)
  return (
    <g>
      <AtlasDefs p={prefix} />
      {/* Soft off-white clinical sheet backdrop */}
      <rect width="240" height="120" fill={`url(#${prefix}-linen)`} />

      {/* Newborn warm rounded tummy on left (umbilical base at x = 48) */}
      <ellipse cx="18" cy="62" rx="42" ry="44" fill={`url(#${prefix}-skin)`} stroke="#a87051" strokeWidth="1.2" />
      <ellipse cx="44" cy="62" rx="8" ry="13" fill="#c78a6a" opacity="0.6" />

      {/* Realistic pearly spiraled umbilical cord (horizontal at y = 62, x = 48..240) */}
      <rect x="46" y="53" width="194" height="18" rx="4" fill={`url(#${prefix}-cord-h)`} stroke="#8294a3" strokeWidth="0.9" />
      {/* Coiled umbilical vessels visible beneath Wharton's jelly */}
      <path
        d="M50 66 Q62 55 74 66 T98 66 T122 66 T146 66 T170 66 T194 66 T218 66 T240 66"
        stroke="#8d465b"
        strokeWidth="2.4"
        strokeOpacity="0.45"
        fill="none"
      />
      <path
        d="M50 58 Q62 68 74 58 T98 58 T122 58 T146 58 T170 58 T194 58 T218 58 T240 58"
        stroke="#527594"
        strokeWidth="1.9"
        strokeOpacity="0.45"
        fill="none"
      />
      {/* Wet glistening cord highlight */}
      <line x1="50" y1="57.5" x2="238" y2="57.5" stroke="#ffffff" strokeWidth="1.6" strokeOpacity="0.65" />

      {/* Crisp clinical paper measuring tape right below (0 cm = x:48, 20 px/cm) */}
      <g>
        <rect x="46" y="84" width="192" height="22" rx="2" fill="#fbf6e9" stroke="#c8bda5" strokeWidth="1" />
        {ticks.map((cm) => {
          const x = 48 + cm * 20
          return (
            <g key={cm}>
              <line x1={x} y1="84" x2={x} y2={cm % 5 === 0 ? 97 : 93} stroke={cm === 0 || cm === 5 ? '#1d6b45' : '#6b6456'} strokeWidth={cm % 5 === 0 ? 1.2 : 0.8} />
              {cm < 9 && <line x1={x + 10} y1="84" x2={x + 10} y2="90" stroke="#9e9686" strokeWidth="0.6" />}
              <text x={x + 2} y="102.5" fontSize="5.2" fontWeight="700" fill={cm === 0 || cm === 5 ? '#145c3a' : '#57534e'}>
                {cm === 0 ? '0' : `${cm}`}
              </text>
            </g>
          )
        })}
      </g>

      {/* Clinical 2.5 cm minimum threshold guide line */}
      <line x1={48 + 2.5 * 20} y1="30" x2={48 + 2.5 * 20} y2="106" stroke="#1d6b45" strokeWidth="1.1" strokeDasharray="2.5 2" />
      <text x={48 + 2.5 * 20 - 2} y="25" textAnchor="end" fontSize="5.2" fontWeight="700" fill="#145c3a">
        2.5cm
      </text>
    </g>
  )
}

/* ================================================================ Station 5: Hands-On Sterile Field Delivery Bed Atlas */

/**
 * Interactive bedside delivery field for Station 5 (Sterile Field Setup).
 * Visually transforms in real time as the nurse performs each clinical action:
 *  - cleansePct / cleansed: shimmering 0.05% chlorhexidine wash strokes over the perineum
 *  - draped: crisp sterile surgical teal drape unfolds under Mrs Lai's buttocks
 *  - padded: clean quilted white maternity pad snaps over the anus
 *  - dished: stainless-steel kidney dish with cord clamps x2, cord scissors, artery forceps x2 appears on sterile field
 */
export function DeliveryFieldAtlas({
  prefix = 'fld',
  cleansePct,
  cleansed,
  draped,
  padded,
  dished,
}: {
  prefix?: string
  cleansePct: number
  cleansed: boolean
  draped: boolean
  padded: boolean
  dished: boolean
}) {
  return (
    <svg viewBox="0 0 800 560" className="block h-full w-full select-none" role="img" aria-label="Interactive delivery bed workspace for setting up the sterile field.">
      <AtlasDefs p={prefix} />
      <g filter={`url(#${prefix}-grain)`}>
        {/* Warm hospital resuscitation bed sheet */}
        <rect width="800" height="560" fill={`url(#${prefix}-linen)`} />
        {/* Bed frame rails left and right */}
        <rect x="0" y="0" width="28" height="560" fill="#b7c0c8" stroke="#859099" strokeWidth="2" />
        <rect x="772" y="0" width="28" height="560" fill="#b7c0c8" stroke="#859099" strokeWidth="2" />
        {/* Blue hospital bedsheet base */}
        <rect x="28" y="0" width="744" height="560" fill="#cfdce6" />
        <path d="M28 410 Q400 390 772 410 L772 560 L28 560 Z" fill="#bccdd9" />

        {/* STEP 3: STERILE TEAL DRAPE placed under Mrs Lai's buttocks */}
        {draped && (
          <g filter={`url(#${prefix}-shadow)`}>
            <path d="M115 322 Q400 296 685 322 L735 552 L65 552 Z" fill={`url(#${prefix}-drape)`} stroke="#315863" strokeWidth="3" />
            <path d="M165 348 Q400 328 635 348" stroke="#99cbd7" strokeWidth="3" strokeOpacity="0.48" fill="none" />
            <path d="M140 448 Q400 432 660 448" stroke="#2d515c" strokeWidth="2.5" strokeOpacity="0.3" fill="none" />
          </g>
        )}

        {/* Perineal & pelvic clinical region */}
        <path
          d="M210 112 C305 84 495 84 590 112 C618 205 606 318 548 378 C482 414 318 414 252 378 C194 318 182 205 210 112 Z"
          fill={`url(#${prefix}-skin)`}
          stroke="#a87051"
          strokeWidth="2.2"
        />
        {/* Soft inguinal & labia contours */}
        <path d="M400 132 C345 148 308 196 312 248 C316 290 348 320 385 326" fill="none" stroke="#b27858" strokeWidth="3" strokeLinecap="round" opacity="0.58" />
        <path d="M400 132 C455 148 492 196 488 248 C484 290 452 320 415 326" fill="none" stroke="#b27858" strokeWidth="3" strokeLinecap="round" opacity="0.58" />

        {/* Light-blue hospital gown draped cleanly over flexed thighs & upper pelvis (no stray skin strips) */}
        <path d="M28 0 L248 0 C220 135 212 250 232 370 L175 432 L28 432 Z" fill="#89aed0" stroke="#6488ab" strokeWidth="2.2" />
        <path d="M772 0 L552 0 C580 135 588 250 568 370 L625 432 L772 432 Z" fill="#89aed0" stroke="#6488ab" strokeWidth="2.2" />
        <path d="M28 0 L772 0 L740 120 Q400 152 60 120 Z" fill="#89aed0" stroke="#6488ab" strokeWidth="2.5" />
        <path d="M75 104 Q400 132 725 104" stroke="#b8d4ec" strokeWidth="3" strokeOpacity="0.45" fill="none" />

        {/* Introitus & crowning silhouette */}
        <ellipse cx="400" cy="232" rx="70" ry="80" fill={`url(#${prefix}-mucosa)`} stroke="#8c303e" strokeWidth="2.5" />
        <ellipse cx="400" cy="232" rx="58" ry="68" fill={`url(#${prefix}-crown)`} />
        <ellipse cx="384" cy="206" rx="18" ry="12" fill="#ffffff" opacity="0.14" transform="rotate(-15 384 206)" />

        {/* STEP 2: ANTISEPTIC CHLORHEXIDINE CLEANSE sheen & swab strokes */}
        {(cleansePct > 0 || cleansed) && (
          <g opacity={cleansed ? 0.52 : Math.max(0.18, cleansePct / 160)}>
            <ellipse cx="400" cy="252" rx="132" ry="104" fill="#d9f2ec" stroke="#2f9e7f" strokeWidth="2.5" strokeDasharray="8 6" />
            <path d="M312 215 Q400 185 488 215 M305 265 Q400 295 495 265 M328 312 Q400 330 472 312" stroke="#2f9e7f" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55" />
          </g>
        )}

        {/* Anal zone below perineum */}
        <ellipse cx="400" cy="348" rx="14" ry="11" fill="#82423d" stroke="#a66454" strokeWidth="2" />

        {/* STEP 4: STERILE MATERNITY PAD placed cleanly over anus */}
        {padded && (
          <g filter={`url(#${prefix}-shadow)`}>
            <rect x="316" y="322" width="168" height="58" rx="16" fill="#fcfbf8" stroke="#b9b5a9" strokeWidth="2.5" />
            <path d="M336 338 h128 M336 351 h128 M336 364 h128" stroke="#dcd8cc" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="322" y="328" width="156" height="46" rx="12" fill="none" stroke="#e8e4da" strokeWidth="1.5" />
          </g>
        )}

        {/* STEP 5: STAINLESS-STEEL KIDNEY DISH WITH CLAMPS x2, SCISSORS, FORCEPS x2 */}
        {dished && (
          <g transform="translate(400 472)" filter={`url(#${prefix}-shadow)`}>
            {/* Kidney-shaped stainless tray */}
            <path
              d="M-148 -18 C-152 -56 -88 -66 -28 -48 C-8 -42 8 -42 28 -48 C88 -66 152 -56 148 -18 C144 38 92 62 0 60 C-92 62 -144 38 -148 -18 Z"
              fill={`url(#${prefix}-steel)`}
              stroke="#76838d"
              strokeWidth="3"
            />
            <path
              d="M-126 -14 C-128 -42 -78 -48 -24 -34 C-6 -30 6 -30 24 -34 C78 -48 128 -42 126 -14 C122 26 78 44 0 42 C-78 44 -122 26 -126 -14 Z"
              fill={`url(#${prefix}-steel-well)`}
              stroke="#9aa6b0"
              strokeWidth="1.5"
            />
            {/* Cord clamps x2 (ivory) */}
            {[-88, -56].map((cx, i) => (
              <g key={i} transform={`translate(${cx} 2) rotate(-14)`}>
                <rect x="-10" y="-22" width="20" height="44" rx="4" fill="#f5efe0" stroke="#b5a584" strokeWidth="2" />
                <line x1="-6" y1="-6" x2="6" y2="-6" stroke="#c7b898" strokeWidth="2" />
                <line x1="-6" y1="6" x2="6" y2="6" stroke="#c7b898" strokeWidth="2" />
              </g>
            ))}
            {/* Cord scissors (stainless) */}
            <g transform="translate(2 4) rotate(10)">
              <line x1="-4" y1="-26" x2="4" y2="16" stroke="#606d78" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="4" y1="-26" x2="-4" y2="16" stroke="#85939e" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="-10" cy="22" r="8" fill="none" stroke="#606d78" strokeWidth="3" />
              <circle cx="10" cy="22" r="8" fill="none" stroke="#606d78" strokeWidth="3" />
            </g>
            {/* Artery forceps x2 (stainless) */}
            {[54, 86].map((fx, i) => (
              <g key={i} transform={`translate(${fx} 2) rotate(14)`}>
                <line x1="-2" y1="-26" x2="-1" y2="16" stroke="#64727d" strokeWidth="2.8" strokeLinecap="round" />
                <line x1="2" y1="-26" x2="1" y2="16" stroke="#96a4af" strokeWidth="2.8" strokeLinecap="round" />
                <circle cx="-6" cy="22" r="6" fill="none" stroke="#64727d" strokeWidth="2.4" />
                <circle cx="6" cy="22" r="6" fill="none" stroke="#64727d" strokeWidth="2.4" />
              </g>
            ))}
          </g>
        )}
      </g>
    </svg>
  )
}
