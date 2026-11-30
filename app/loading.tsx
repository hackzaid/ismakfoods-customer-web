/** Shown while a page's data loads on navigation: the page's own shape, never a spinner. */
export default function Loading() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading">
      <div className="container page-head">
        <div className="skeleton" style={{ height: 36, width: "min(320px, 70%)" }} />
        <div className="skeleton" style={{ height: 20, width: "min(420px, 90%)", marginTop: 8 }} />
      </div>
      <div className="container">
        <div className="product-grid" style={{ paddingTop: 24 }}>
          {Array.from({ length: 8 }, (_, index) => <div key={index} className="skeleton" style={{ height: 128 }} />)}
        </div>
      </div>
    </div>
  );
}
