/** Speaker mark. Keep the shapes in step with public/logo.svg (browser tab icon). */
export function SpeakerMark({ className }: { className?: string }) {
  return (
    <svg viewBox="8 10 48 44" className={className} aria-hidden="true">
      <path d="M12 26h8l12-10v32L20 38h-8z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M40.5 24.5a10.6 10.6 0 0 1 0 15M47 17.5a20.5 20.5 0 0 1 0 29" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}
