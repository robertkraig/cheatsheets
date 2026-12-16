/** Shows an error from api.ts, or nothing when there isn't one. */
export function ErrorMessage({ error }: { error: Error | null }) {
  return error && <p role="alert" className="bad-text">{error.message}</p>;
}
