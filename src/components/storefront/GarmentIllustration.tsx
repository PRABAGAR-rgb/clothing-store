import type { GarmentIllustrationType } from '@/types/product';

export interface GarmentIllustrationProps {
  type: GarmentIllustrationType;
  label: string;
  accentHex?: string;
}

export function GarmentIllustration({
  type,
  label,
  accentHex = '#2B241E',
}: GarmentIllustrationProps) {
  return (
    <div className="garment-illustration" role="img" aria-label={label}>
      <svg
        viewBox="0 0 240 300"
        className="garment-illustration__svg"
        aria-hidden="true"
      >
        <rect x="16" y="16" width="208" height="268" fill="none" stroke="#DDD6CA" strokeWidth="1" />
        {type === 'jeans' && (
          <g fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M72 48 H168 L174 128 L162 252 H128 L120 138 L112 252 H78 L66 128 Z" />
            <path d="M72 64 H168" strokeWidth="1.5" />
            <path d="M120 48 V92" strokeWidth="1.5" />
            <path d="M72 86 Q88 92 94 70" strokeWidth="1.4" />
            <path d="M168 86 Q152 92 146 70" strokeWidth="1.4" />
          </g>
        )}
        {type === 'shorts' && (
          <g fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M70 74 H170 L182 198 H134 L120 148 L106 198 H58 Z" />
            <path d="M70 90 H170" strokeWidth="1.5" />
            <path d="M120 74 V114" strokeWidth="1.5" />
          </g>
        )}
        {(type === 'formal' || type === 'denim') && (
          <g fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M88 54 L54 78 L36 168 L64 176 L76 112 L76 238 H164 V112 L176 176 L204 168 L186 78 L152 54 L120 78 Z" />
            <path d="M120 78 V238" strokeWidth="1.5" />
            <path d="M98 58 L120 112 L142 58" strokeWidth="1.5" />
          </g>
        )}
        {(type === 'polo' || type === 'knitwear') && (
          <g fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M92 56 L50 82 L38 148 L68 156 L76 116 L76 238 H164 V116 L172 156 L202 148 L190 82 L148 56 Q120 72 92 56 Z" />
            {type === 'polo' && <path d="M120 66 V108" strokeWidth="1.6" />}
            <path d="M76 226 H164" strokeWidth="1.4" />
          </g>
        )}
        {type === 'accessories' && (
          <g fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinejoin="round">
            <ellipse cx="120" cy="148" rx="68" ry="44" />
            <ellipse cx="120" cy="148" rx="52" ry="30" strokeWidth="1.5" />
            <rect x="44" y="132" width="28" height="32" rx="3" fill="#F3EFE9" />
            <line x1="58" y1="148" x2="72" y2="148" strokeWidth="2" />
          </g>
        )}
        {type === 'footwear' && (
          <g fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M48 186 H196 V198 H48 Z" />
            <path d="M52 186 V142 Q66 146 88 122 L114 148 Q158 150 192 174 Q198 180 194 186" />
            <path d="M104 146 Q122 156 144 152" strokeWidth="1.5" />
          </g>
        )}
      </svg>
      <span className="garment-illustration__tag">SWAG FASHION · STUDIO ARCHIVE</span>
    </div>
  );
}
