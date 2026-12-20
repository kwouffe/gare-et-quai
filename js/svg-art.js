/**
 * Illustrations SVG sur mesure pour Gare & Quai — style rétro-moderne chaleureux (hommage Saashi & Saashi).
 */

export function getPassengerSVG(typeId, strokeColor = '#1F2429', fillAccent = '#FAF7F0') {
  switch (typeId) {
    case 'business':
      // Voyageur d'affaires : chapeau melon/feutre + cravate + mallette
      return `
        <svg viewBox="0 0 64 64" class="card-illus" aria-hidden="true">
          <circle cx="32" cy="21" r="9.5" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.4"/>
          <path d="M20 17 H44" stroke="${strokeColor}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M24 17 C24 10, 40 10, 40 17" fill="${strokeColor}"/>
          <circle cx="29" cy="21.5" r="1.2" fill="${strokeColor}"/>
          <circle cx="35" cy="21.5" r="1.2" fill="${strokeColor}"/>
          <path d="M18 48 C18 36, 46 36, 46 48" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M32 34 L29 44 L32 47 L35 44 Z" fill="${strokeColor}"/>
          <rect x="37" y="42" width="16" height="12" rx="2.5" fill="${strokeColor}"/>
          <path d="M41 42 V39 H49 V42" fill="none" stroke="${strokeColor}" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M43 48 H47" stroke="${fillAccent}" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
    case 'student':
      // Étudiant : casquette/toque ou casque + livre + sac à dos
      return `
        <svg viewBox="0 0 64 64" class="card-illus" aria-hidden="true">
          <circle cx="32" cy="22" r="9.5" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.4"/>
          <path d="M22 18 C24 11, 40 11, 42 18 L47 19" fill="none" stroke="${strokeColor}" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="29" cy="22.5" r="1.2" fill="${strokeColor}"/>
          <circle cx="35" cy="22.5" r="1.2" fill="${strokeColor}"/>
          <path d="M29.5 26 Q32 28 34.5 26" fill="none" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M19 48 C19 36, 45 36, 45 48" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.4"/>
          <rect x="20" y="38" width="24" height="15" rx="2.5" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.4"/>
          <line x1="32" y1="38" x2="32" y2="53" stroke="${strokeColor}" stroke-width="2.2"/>
          <line x1="24" y1="43" x2="29" y2="43" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="35" y1="43" x2="40" y2="43" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="35" y1="47" x2="39" y2="47" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`;
    case 'family':
      // Famille : chapeau de soleil + valise vintage de vacances
      return `
        <svg viewBox="0 0 64 64" class="card-illus" aria-hidden="true">
          <ellipse cx="32" cy="17" rx="15" ry="4" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.2"/>
          <path d="M24 16 C25 9, 39 9, 40 16" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.2"/>
          <circle cx="32" cy="25" r="7.5" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.2"/>
          <circle cx="29.5" cy="24.5" r="1.1" fill="${strokeColor}"/>
          <circle cx="34.5" cy="24.5" r="1.1" fill="${strokeColor}"/>
          <path d="M29.5 28 Q32 30.2 34.5 28" fill="none" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round"/>
          <rect x="17" y="36" width="30" height="19" rx="4" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.4"/>
          <path d="M26 36 V32 H38 V36" fill="none" stroke="${strokeColor}" stroke-width="2.2" stroke-linejoin="round"/>
          <line x1="25" y1="36" x2="25" y2="55" stroke="${strokeColor}" stroke-width="2.2"/>
          <line x1="39" y1="36" x2="39" y2="55" stroke="${strokeColor}" stroke-width="2.2"/>
          <circle cx="32" cy="45.5" r="3" fill="${strokeColor}"/>
        </svg>`;
    case 'hiker':
      // Randonneur : bonnet + sac de montagne + sommets
      return `
        <svg viewBox="0 0 64 64" class="card-illus" aria-hidden="true">
          <path d="M12 50 L26 26 L36 42 L44 31 L54 50 Z" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M22 33 L26 36 L30 33" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round"/>
          <path d="M41 36 L44 38 L47 36" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round"/>
          <circle cx="46" cy="18" r="5" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.2"/>
          <path d="M18 22 L23 14 L28 22 Z" fill="${strokeColor}"/>
          <line x1="23" y1="22" x2="23" y2="26" stroke="${strokeColor}" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`;
    case 'senior':
      // Senior Flâneur : lunettes rondes + tasse de thé fumante (Buffet de la Gare)
      return `
        <svg viewBox="0 0 64 64" class="card-illus" aria-hidden="true">
          <path d="M24 14 Q26 10 24 7" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round"/>
          <path d="M32 13 Q34 9 32 6" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round"/>
          <path d="M40 14 Q42 10 40 7" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round"/>
          <path d="M16 22 H44 V35 C44 43 38 48 30 48 C22 48 16 43 16 35 Z" fill="${fillAccent}" stroke="${strokeColor}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M44 26 H49 C52 26 53 33 49 35 H44" fill="none" stroke="${strokeColor}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M12 52 H48" stroke="${strokeColor}" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="26" cy="33" r="3.2" fill="none" stroke="${strokeColor}" stroke-width="2"/>
          <circle cx="35" cy="33" r="3.2" fill="none" stroke="${strokeColor}" stroke-width="2"/>
          <line x1="29.2" y1="33" x2="31.8" y2="33" stroke="${strokeColor}" stroke-width="2"/>
        </svg>`;
    default:
      return '';
  }
}

export function getDestinationSVG(destId) {
  switch (destId) {
    case 'metropole':
      return `
        <svg viewBox="0 0 64 48" class="dest-illus" aria-hidden="true">
          <rect x="8" y="20" width="12" height="22" rx="1" fill="#E8E1D3" stroke="#1F2429" stroke-width="2"/>
          <rect x="23" y="8" width="18" height="34" rx="1" fill="#FAF7F0" stroke="#1F2429" stroke-width="2"/>
          <rect x="44" y="16" width="12" height="26" rx="1" fill="#E8E1D3" stroke="#1F2429" stroke-width="2"/>
          <circle cx="32" cy="17" r="4.5" fill="#E2B44B" stroke="#1F2429" stroke-width="1.8"/>
          <path d="M32 14.5 V17 H34" fill="none" stroke="#1F2429" stroke-width="1.5" stroke-linecap="round"/>
          <rect x="27" y="26" width="4" height="4" fill="#2F4858"/>
          <rect x="33" y="26" width="4" height="4" fill="#2F4858"/>
          <rect x="27" y="33" width="4" height="4" fill="#2F4858"/>
          <rect x="33" y="33" width="4" height="4" fill="#2F4858"/>
          <line x1="4" y1="42" x2="60" y2="42" stroke="#1F2429" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`;
    case 'campus':
      return `
        <svg viewBox="0 0 64 48" class="dest-illus" aria-hidden="true">
          <polygon points="32,7 10,19 54,19" fill="#468A66" stroke="#1F2429" stroke-width="2" stroke-linejoin="round"/>
          <rect x="14" y="19" width="36" height="23" fill="#FAF7F0" stroke="#1F2429" stroke-width="2"/>
          <line x1="22" y1="19" x2="22" y2="42" stroke="#1F2429" stroke-width="2"/>
          <line x1="42" y1="19" x2="42" y2="42" stroke="#1F2429" stroke-width="2"/>
          <path d="M27 42 V30 C27 27 37 27 37 30 V42" fill="#E8E1D3" stroke="#1F2429" stroke-width="2"/>
          <line x1="6" y1="42" x2="58" y2="42" stroke="#1F2429" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`;
    case 'littoral':
      return `
        <svg viewBox="0 0 64 48" class="dest-illus" aria-hidden="true">
          <circle cx="48" cy="14" r="6" fill="#E2B44B" stroke="#1F2429" stroke-width="2"/>
          <path d="M20 36 L24 14 H32 L36 36 Z" fill="#FAF7F0" stroke="#1F2429" stroke-width="2" stroke-linejoin="round"/>
          <path d="M22.5 22 H33.5" stroke="#D95D4E" stroke-width="4"/>
          <path d="M21.2 30 H34.8" stroke="#D95D4E" stroke-width="4"/>
          <rect x="24" y="9" width="8" height="5" fill="#D95D4E" stroke="#1F2429" stroke-width="1.8"/>
          <path d="M6 40 Q14 35 22 40 T38 40 T58 40" fill="none" stroke="#3378A8" stroke-width="2.8" stroke-linecap="round"/>
        </svg>`;
    case 'alpin':
      return `
        <svg viewBox="0 0 64 48" class="dest-illus" aria-hidden="true">
          <polygon points="8,42 26,12 42,42" fill="#FAF7F0" stroke="#1F2429" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="28,42 44,17 58,42" fill="#E8E1D3" stroke="#1F2429" stroke-width="2" stroke-linejoin="round"/>
          <polyline points="20,22 26,25 32,22" fill="none" stroke="#7A5480" stroke-width="2.2" stroke-linecap="round"/>
          <polyline points="39,25 44,28 49,25" fill="none" stroke="#7A5480" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="4" y1="42" x2="60" y2="42" stroke="#1F2429" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`;
    case 'express':
      return `
        <svg viewBox="0 0 64 48" class="dest-illus" aria-hidden="true">
          <path d="M8 34 V18 C8 14 12 12 18 12 H44 C52 12 57 20 58 28 V34 Z" fill="#FAF7F0" stroke="#1F2429" stroke-width="2.2" stroke-linejoin="round"/>
          <rect x="14" y="17" width="10" height="7" rx="1.5" fill="#3378A8" stroke="#1F2429" stroke-width="1.6"/>
          <rect x="27" y="17" width="10" height="7" rx="1.5" fill="#468A66" stroke="#1F2429" stroke-width="1.6"/>
          <path d="M40 17 H47 C50 17 52 20 53 24 H40 Z" fill="#D95D4E" stroke="#1F2429" stroke-width="1.6"/>
          <line x1="9" y1="29" x2="57" y2="29" stroke="#D69422" stroke-width="3"/>
          <circle cx="18" cy="37" r="3.5" fill="#1F2429"/>
          <circle cx="34" cy="37" r="3.5" fill="#1F2429"/>
          <circle cx="48" cy="37" r="3.5" fill="#1F2429"/>
          <line x1="4" y1="42" x2="60" y2="42" stroke="#1F2429" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`;
    default:
      return '';
  }
}

export function getEventIconSVG(iconId) {
  const icons = {
    storm: `<svg viewBox="0 0 32 32" class="ev-svg"><path d="M9 18 H23 C26 18 27 13 24 11 C23 7 16 6 14 10 C10 9 7 13 9 18 Z" fill="#E8E1D3" stroke="#1F2429" stroke-width="2"/><polygon points="17,17 12,24 16,24 14,30 22,21 17.5,21" fill="#E2B44B" stroke="#1F2429" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
    signal: `<svg viewBox="0 0 32 32" class="ev-svg"><rect x="11" y="4" width="10" height="20" rx="4" fill="#232931" stroke="#1F2429" stroke-width="1.8"/><circle cx="16" cy="10" r="2.6" fill="#D95D4E"/><circle cx="16" cy="18" r="2.6" fill="#E2B44B"/><line x1="16" y1="24" x2="16" y2="30" stroke="#1F2429" stroke-width="2.5"/></svg>`,
    vip: `<svg viewBox="0 0 32 32" class="ev-svg"><polygon points="16,4 19.5,11.5 28,12.5 21.5,18.2 23.2,26.5 16,22.5 8.8,26.5 10.5,18.2 4,12.5 12.5,11.5" fill="#E2B44B" stroke="#1F2429" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    school: `<svg viewBox="0 0 32 32" class="ev-svg"><polygon points="16,6 4,12 16,18 28,12" fill="#468A66" stroke="#1F2429" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 15 V23 C9 25 23 25 23 23 V15" fill="#FAF7F0" stroke="#1F2429" stroke-width="1.8"/></svg>`,
    sun: `<svg viewBox="0 0 32 32" class="ev-svg"><circle cx="16" cy="16" r="6.5" fill="#E2B44B" stroke="#1F2429" stroke-width="1.8"/><path d="M16 4 V7 M16 25 V28 M4 16 H7 M25 16 H28 M7.5 7.5 L9.8 9.8 M22.2 22.2 L24.5 24.5 M24.5 7.5 L22.2 9.8 M9.8 22.2 L7.5 24.5" stroke="#D95D4E" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    mountain: `<svg viewBox="0 0 32 32" class="ev-svg"><polygon points="4,26 15,7 26,26" fill="#FAF7F0" stroke="#1F2429" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="23" r="3" fill="#8A5A8E" stroke="#1F2429" stroke-width="1.5"/></svg>`,
    luggage: `<svg viewBox="0 0 32 32" class="ev-svg"><rect x="6" y="10" width="20" height="16" rx="3" fill="#D99B26" stroke="#1F2429" stroke-width="2"/><path d="M12 10 V7 H20 V10" fill="none" stroke="#1F2429" stroke-width="2"/><path d="M16 14 V19 M16 22 V23" stroke="#1F2429" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    shield: `<svg viewBox="0 0 32 32" class="ev-svg"><path d="M16 4 L26 8 V16 C26 22 21.5 26 16 28 C10.5 26 6 22 6 16 V8 Z" fill="#3378A8" stroke="#1F2429" stroke-width="2" stroke-linejoin="round"/><path d="M12 16 L15 19 L21 13" fill="none" stroke="#FAF7F0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    megaphone: `<svg viewBox="0 0 32 32" class="ev-svg"><path d="M6 14 H12 L24 8 V24 L12 18 H6 Z" fill="#3378A8" stroke="#1F2429" stroke-width="2" stroke-linejoin="round"/><path d="M10 18 L12 26" stroke="#1F2429" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    train: `<svg viewBox="0 0 32 32" class="ev-svg"><rect x="5" y="9" width="22" height="14" rx="4" fill="#468A66" stroke="#1F2429" stroke-width="2"/><rect x="9" y="12" width="6" height="5" fill="#FAF7F0"/><rect x="17" y="12" width="6" height="5" fill="#FAF7F0"/><circle cx="10" cy="25" r="2.2" fill="#1F2429"/><circle cx="22" cy="25" r="2.2" fill="#1F2429"/></svg>`,
    crowd: `<svg viewBox="0 0 32 32" class="ev-svg"><circle cx="11" cy="11" r="4" fill="#D95D4E" stroke="#1F2429" stroke-width="1.8"/><circle cx="21" cy="11" r="4" fill="#3378A8" stroke="#1F2429" stroke-width="1.8"/><path d="M5 25 C5 19 17 19 17 25" fill="#FAF7F0" stroke="#1F2429" stroke-width="1.8"/><path d="M15 25 C15 19 27 19 27 25" fill="#FAF7F0" stroke="#1F2429" stroke-width="1.8"/></svg>`,
    heart: `<svg viewBox="0 0 32 32" class="ev-svg"><path d="M16 26 C16 26 5 19.5 5 12 C5 8 8 5.5 11.5 5.5 C13.8 5.5 15.2 6.8 16 8.3 C16.8 6.8 18.2 5.5 20.5 5.5 C24 5.5 27 8 27 12 C27 19.5 16 26 16 26 Z" fill="#D95D4E" stroke="#1F2429" stroke-width="2" stroke-linejoin="round"/></svg>`,
    tea: `<svg viewBox="0 0 32 32" class="ev-svg"><path d="M7 13 H22 V20 C22 24 19 26 14.5 26 C10 26 7 24 7 20 Z" fill="#E2B44B" stroke="#1F2429" stroke-width="2"/><path d="M22 15 H25 C27 15 27 20 25 21 H22" fill="none" stroke="#1F2429" stroke-width="2"/></svg>`,
    wrench: `<svg viewBox="0 0 32 32" class="ev-svg"><path d="M21 6 C17 6 15 9 16 12 L7 21 L11 25 L20 16 C23 17 26 15 26 11 L22 12 L20 10 Z" fill="#E8E1D3" stroke="#1F2429" stroke-width="2" stroke-linejoin="round"/></svg>`,
  };
  return icons[iconId] || icons.signal;
}
