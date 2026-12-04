// The page for an unknown address, inside the site's shell. The framework answers it with status 404.

export const metadata = { title: "Page not found | PharmaDB", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="wrap section">
      <div className="stack" style={{ maxWidth: 560 }}>
        <p className="label">404</p>
        <h1>Page not found</h1>
        <p className="lead">There is no page at this address. It may have moved, or the link may be mistyped.</p>
        <div className="row">
          <a href="/check" className="btn btn-primary">
            Check a product
          </a>
          <a href="/" className="btn">
            Go to the home page
          </a>
        </div>
      </div>
    </div>
  );
}
