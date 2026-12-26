/** Two interlocking blocks whose gap draws the diagonal of the N. */
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M2 3l8.6 8.6V21H2zM22 21l-8.6-8.6V3H22z" />
    </svg>
  );
}
export function Logo() {
  return <span className="logo"><LogoMark size={20} />nixio</span>;
}
