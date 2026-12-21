import type { TokenId } from '../shared/gameTypes.ts';

interface TokenIconProps {
  token: TokenId;
  color?: string;
  size?: number;
  className?: string;
}

export function TokenIcon({ token, color = '#D4AF37', size = 24, className = '' }: TokenIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {token === 'hat' && (
        <g>
          <path
            d="M8.5 21.5L10.2 8.5C10.35 7.4 11.3 6.5 12.4 6.5H19.6C20.7 6.5 21.65 7.4 21.8 8.5L23.5 21.5H8.5Z"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="9.2" y="17.2" width="13.6" height="3.1" fill="#10211B" fillOpacity="0.45" />
          <path
            d="M4.5 22.8C4.5 21.6 5.5 21 6.7 21H25.3C26.5 21 27.5 21.6 27.5 22.8C27.5 24 26.2 24.8 24.5 24.8H7.5C5.8 24.8 4.5 24 4.5 22.8Z"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.6"
          />
        </g>
      )}

      {token === 'car' && (
        <g>
          <path
            d="M6.5 18.5L9.2 12.2C9.7 11.1 10.8 10.4 12 10.4H19.8C21 10.4 22.1 11.1 22.6 12.2L25.5 18.5H6.5Z"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect
            x="4.5"
            y="17.2"
            width="23"
            height="5.6"
            rx="2.4"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.6"
          />
          <circle cx="9.8" cy="23.2" r="2.7" fill="#10211B" stroke={color} strokeWidth="1.3" />
          <circle cx="22.2" cy="23.2" r="2.7" fill="#10211B" stroke={color} strokeWidth="1.3" />
          <path d="M11.5 13H20.3L21.5 16H10.3L11.5 13Z" fill="#10211B" fillOpacity="0.4" />
        </g>
      )}

      {token === 'ship' && (
        <g>
          <rect
            x="14.2"
            y="6.2"
            width="3.6"
            height="7.8"
            rx="1"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.5"
          />
          <path
            d="M9.5 16.5V12.5C9.5 11.7 10.2 11 11 11H21C21.8 11 22.5 11.7 22.5 12.5V16.5H9.5Z"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.5"
          />
          <path
            d="M4.5 17H27.5L24.2 24.2C23.7 25 22.8 25.5 21.8 25.5H10.2C9.2 25.5 8.3 25 7.8 24.2L4.5 17Z"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="20.5" r="1.1" fill="#10211B" />
          <circle cx="16" cy="20.5" r="1.1" fill="#10211B" />
          <circle cx="19.5" cy="20.5" r="1.1" fill="#10211B" />
        </g>
      )}

      {token === 'dog' && (
        <g>
          <path
            d="M8.5 17.5C8.5 15.6 10 14.2 12 14.2H18.5L21 10.2L22.5 7.5L24.2 10.2L27.2 11.8L26.2 15.2L23.2 15.8L22.2 24.5H19.2V20.5H12.2V24.5H9.2L8.5 19.5L5.8 17.8L6.8 15.8L8.5 17.5Z"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="22.8" cy="12.1" r="1" fill="#10211B" />
        </g>
      )}

      {token === 'thimble' && (
        <g>
          <path
            d="M10.2 11.2C10.2 8.2 12.7 6 16 6C19.3 6 21.8 8.2 21.8 11.2L24 23.5H8L10.2 11.2Z"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect
            x="6.8"
            y="22.5"
            width="18.4"
            height="3.2"
            rx="1.4"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.5"
          />
          <circle cx="13.8" cy="12" r="1" fill="#10211B" fillOpacity="0.6" />
          <circle cx="18.2" cy="12" r="1" fill="#10211B" fillOpacity="0.6" />
          <circle cx="16" cy="15.2" r="1" fill="#10211B" fillOpacity="0.6" />
          <circle cx="12.8" cy="18" r="1" fill="#10211B" fillOpacity="0.6" />
          <circle cx="19.2" cy="18" r="1" fill="#10211B" fillOpacity="0.6" />
        </g>
      )}

      {token === 'crown' && (
        <g>
          <path
            d="M5.5 22.5L4.5 11.5L11.2 15.8L16 8L20.8 15.8L27.5 11.5L26.5 22.5H5.5Z"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect
            x="6"
            y="22"
            width="20"
            height="3.4"
            rx="1.2"
            fill={color}
            stroke="#10211B"
            strokeWidth="1.5"
          />
          <circle cx="16" cy="17.8" r="1.4" fill="#10211B" fillOpacity="0.55" />
        </g>
      )}
    </svg>
  );
}
