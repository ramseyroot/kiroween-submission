"use client";

// The page for an unexpected error while rendering, inside the site's shell. It shows no internal detail; the
// error itself is reported on the server.

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="wrap section">
      <div className="stack" style={{ maxWidth: 560 }} role="alert">
        <h1>Something went wrong</h1>
        <p className="lead">Something went wrong on our side. Please try again.</p>
        <div className="row">
          <button type="button" className="btn btn-primary" onClick={() => reset()}>
            Try again
          </button>
          <a href="/" className="btn">
            Go to the home page
          </a>
        </div>
      </div>
    </div>
  );
}
