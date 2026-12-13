export function Bag({ color, label }: { color: string; label: string }) {
  return (
    <svg viewBox="0 0 80 100" role="img" aria-label={`Bag of ${label}`} className="bag">
      <path d="M14 14h52l6 78a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill={color} />
      <path d="M14 14 18 4h44l4 10z" fill={color} opacity="0.7" />
      <rect x="20" y="38" width="40" height="30" rx="3" fill="#fbf6ee" />
      <ellipse cx="40" cy="53" rx="8" ry="11" fill={color} />
      <path d="M40 42c-5 8 5 14 0 22" stroke="#fbf6ee" strokeWidth="2" fill="none" />
    </svg>
  );
}
