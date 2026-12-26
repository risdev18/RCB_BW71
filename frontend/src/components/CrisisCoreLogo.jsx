export function CrisisCoreLogo({ darkBg = false, size = 34 }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M20 3L6 8.5V19.5C6 28.4 11.9 35.8 20 38C28.1 35.8 34 28.4 34 19.5V8.5L20 3Z"
          fill="#166534"
          stroke="#26B864"
          strokeWidth="2"
        />
        <path
          d="M10.5 20.5H15L17.5 14L21 26L23.5 18.5L25.5 20.5H29.5"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 800,
          fontSize: Math.round(size * 0.56),
          letterSpacing: '0.03em',
          color: darkBg ? '#F3F1E8' : '#0D2618',
          lineHeight: 1,
        }}
      >
        CRISIS<span style={{ color: darkBg ? '#34D378' : '#1E7E45' }}>CORE</span>
      </span>
    </div>
  );
}
