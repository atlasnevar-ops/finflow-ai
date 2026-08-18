// High quality inline self-contained SVG avatars (100% reliable, zero network dependency)
export const PRESET_AVATARS: string[] = [
  // 1. Man in neon glasses (Tech / Entrepreneur)
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="bg1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="%2300F2FE"/>
        <stop offset="100%" stop-color="%234FACFE"/>
      </linearGradient>
      <linearGradient id="skin1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="%23FBD786"/>
        <stop offset="100%" stop-color="%23f7797d"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(%23bg1)"/>
    <circle cx="60" cy="55" r="28" fill="%23FFE0B2"/>
    <path d="M40 40 Q60 20 80 40 Q60 30 40 40" fill="%232D3748"/>
    <path d="M36 48 Q32 30 60 26 Q88 30 84 48 Q80 34 60 32 Q40 34 36 48" fill="%231A202C"/>
    <rect x="42" y="48" width="15" height="10" rx="3" fill="%230F172A" stroke="%2300F2FE" stroke-width="2"/>
    <rect x="63" y="48" width="15" height="10" rx="3" fill="%230F172A" stroke="%2300F2FE" stroke-width="2"/>
    <line x1="57" y1="53" x2="63" y2="53" stroke="%2300F2FE" stroke-width="2"/>
    <path d="M52 70 Q60 76 68 70" stroke="%23E53E3E" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M25 110 Q60 85 95 110" fill="%231E293B"/>
  </svg>`,

  // 2. Woman with bob haircut & headphones (Creator)
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="bg2" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="%23FF4B72"/>
        <stop offset="100%" stop-color="%236366F1"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(%23bg2)"/>
    <circle cx="60" cy="56" r="26" fill="%23FFDFC4"/>
    <path d="M34 50 Q30 25 60 22 Q90 25 86 50 Q88 70 78 74 Q74 54 70 52 Q60 50 50 52 Q46 54 42 74 Q32 70 34 50" fill="%23312E81"/>
    <circle cx="48" cy="54" r="3.5" fill="%231E1B4B"/>
    <circle cx="72" cy="54" r="3.5" fill="%231E1B4B"/>
    <path d="M54 68 Q60 74 66 68" stroke="%23E11D48" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <rect x="28" y="46" width="8" height="16" rx="4" fill="%23F43F5E"/>
    <rect x="84" y="46" width="8" height="16" rx="4" fill="%23F43F5E"/>
    <path d="M32 46 Q60 18 88 46" stroke="%23F43F5E" stroke-width="4" fill="none"/>
    <path d="M30 115 Q60 88 90 115" fill="%230F172A"/>
  </svg>`,

  // 3. Cyber AI Bot (Fintech mascot)
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="bg3" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="%2307090E"/>
        <stop offset="100%" stop-color="%231E1B4B"/>
      </linearGradient>
      <linearGradient id="cyber" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="%2300F2FE"/>
        <stop offset="100%" stop-color="%236366F1"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(%23bg3)"/>
    <rect x="35" y="35" width="50" height="42" rx="14" fill="%231E293B" stroke="url(%23cyber)" stroke-width="3"/>
    <line x1="60" y1="35" x2="60" y2="22" stroke="%2300F2FE" stroke-width="3"/>
    <circle cx="60" cy="20" r="5" fill="%23FF4B72"/>
    <circle cx="48" cy="54" r="5" fill="%2300F2FE"/>
    <circle cx="72" cy="54" r="5" fill="%2300F2FE"/>
    <line x1="47" y1="67" x2="73" y2="67" stroke="%2300F2FE" stroke-width="3" stroke-linecap="round"/>
    <rect x="27" y="46" width="6" height="18" rx="3" fill="%236366F1"/>
    <rect x="87" y="46" width="6" height="18" rx="3" fill="%236366F1"/>
    <path d="M30 115 Q60 92 90 115" fill="%23334155"/>
  </svg>`,

  // 4. Stylish Man in Hoodie with Beard
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="bg4" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="%23F59E0B"/>
        <stop offset="100%" stop-color="%23EF4444"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(%23bg4)"/>
    <circle cx="60" cy="54" r="25" fill="%23FCD34D"/>
    <path d="M42 38 Q60 22 78 38 Q60 30 42 38" fill="%2378350F"/>
    <path d="M45 58 Q60 84 75 58 Q72 74 60 76 Q48 74 45 58" fill="%2378350F"/>
    <circle cx="50" cy="50" r="3" fill="%23451A03"/>
    <circle cx="70" cy="50" r="3" fill="%23451A03"/>
    <path d="M26 115 Q60 82 94 115" fill="%231E293B"/>
    <path d="M40 95 Q60 112 80 95" fill="%230F172A"/>
  </svg>`,

  // 5. Professional Business Woman with Glasses
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="bg5" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="%2310B981"/>
        <stop offset="100%" stop-color="%2306B6D4"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(%23bg5)"/>
    <circle cx="60" cy="56" r="26" fill="%23FFE4E6"/>
    <path d="M35 52 Q35 24 60 24 Q85 24 85 52 Q60 36 35 52" fill="%23881337"/>
    <circle cx="48" cy="54" r="7" fill="none" stroke="%23BE123C" stroke-width="2"/>
    <circle cx="72" cy="54" r="7" fill="none" stroke="%23BE123C" stroke-width="2"/>
    <line x1="55" y1="54" x2="65" y2="54" stroke="%23BE123C" stroke-width="2"/>
    <circle cx="48" cy="54" r="2.5" fill="%234C0519"/>
    <circle cx="72" cy="54" r="2.5" fill="%234C0519"/>
    <path d="M53 70 Q60 76 67 70" stroke="%23E11D48" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M28 115 Q60 88 92 115" fill="%23047857"/>
  </svg>`,

  // 6. Minimalist VIP Black & Gold
  `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="bg6" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="%230F172A"/>
        <stop offset="100%" stop-color="%23000000"/>
      </linearGradient>
      <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="%23FDE68A"/>
        <stop offset="50%" stop-color="%23F59E0B"/>
        <stop offset="100%" stop-color="%23D97706"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(%23bg6)"/>
    <circle cx="60" cy="60" r="56" fill="none" stroke="url(%23gold)" stroke-width="2"/>
    <circle cx="60" cy="46" r="20" fill="url(%23gold)"/>
    <path d="M26 102 Q60 72 94 102" fill="url(%23gold)"/>
  </svg>`,
];
