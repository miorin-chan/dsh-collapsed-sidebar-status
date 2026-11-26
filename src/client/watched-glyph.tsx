// Uses the eye and watch artwork from @miorin/dsh-watched-sessions 0.1.3,
// src/client/watched-area.tsx: EyeIcon and WatchIcon (MIT).
export function WatchedGlyph({ watchMode }: { readonly watchMode: boolean }) {
  return (
    <svg aria-hidden="true" data-dsh-watch-icon={watchMode ? 'watch' : 'eye'} width="12" height="12"
      viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2"
      strokeLinecap="round" strokeLinejoin="round">
      {watchMode ? <>
        <path d="M5.75 4.4V2.1a.6.6 0 0 1 .6-.6h3.3a.6.6 0 0 1 .6.6v2.3" />
        <path d="M5.75 11.6v2.3a.6.6 0 0 0 .6.6h3.3a.6.6 0 0 0 .6-.6v-2.3" />
        <circle cx="8" cy="8" r="3.9" />
        <path d="M12.6 7.1v1.8M8 6.1V8l1.5 1" />
      </> : <>
        <path d="M1.75 8C3.1 5.4 5.35 3.9 8 3.9S12.9 5.4 14.25 8C12.9 10.6 10.65 12.1 8 12.1S3.1 10.6 1.75 8Z" />
        <circle cx="8" cy="8" r="2" />
      </>}
    </svg>
  )
}
