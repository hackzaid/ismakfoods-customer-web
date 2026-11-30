/** The dialog frame appears at once while the dish loads, so the tap feels answered. */
export default function Loading() {
  return (
    <div className="scrim">
        <div className="dialog dialog--product" aria-busy="true" aria-label="Loading">
          <div className="skeleton product-detail__photo" style={{ borderRadius: 0 }} />
          <div className="dialog__panel">
            <div className="product-detail__body">
              <div className="skeleton" style={{ height: 32, width: "60%" }} />
              <div className="skeleton" style={{ height: 48 }} />
              <div className="skeleton" style={{ height: 120 }} />
            </div>
          </div>
        </div>
    </div>
  );
}
