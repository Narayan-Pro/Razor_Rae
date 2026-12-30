/** Cricket balls, one for each life. The lost ones are only an outline. */
export function Lives({ left, of }: { left: number; of: number }) {
  return (
    <span className="lives" role="img" aria-label={`${left} of ${of} lives left`}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} className={i < left ? "life" : "life life-lost"} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M8 3.5Q12.5 12 8 20.5M16 3.5Q11.5 12 16 20.5" />
        </svg>
      ))}
    </span>
  );
}
