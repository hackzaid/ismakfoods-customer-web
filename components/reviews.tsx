"use client";

import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchProductReviews, submitReview, type Product, type ReviewSummary } from "@/lib/api";
import { useConfig } from "./config-context";
import { Alert, Button, TextArea } from "./ui";

/** Shown on cards only once a dish has enough reviews to mean something. */
export const MIN_REVIEWS_ON_CARD = 3;

export function CardRating({ product }: { product: Product }) {
  if (!product.rating || product.reviewCount === null || product.reviewCount < MIN_REVIEWS_ON_CARD) return null;
  return (
    <span className="card-rating" aria-label={`Rated ${product.rating} out of 5 from ${product.reviewCount} reviews`}>
      <Star aria-hidden />{product.rating.toFixed(1)}<span className="c-tertiary"> ({product.reviewCount})</span>
    </span>
  );
}

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="stars" aria-hidden style={{ ["--star" as string]: `${size}px` }}>
      {[1, 2, 3, 4, 5].map((index) => <Star key={index} className={index <= Math.round(value) ? "stars__on" : ""} />)}
    </span>
  );
}

function when(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Reviews on the dish page. Renders nothing until the dish has at least one review. */
export function ProductReviews({ productId }: { productId: number }) {
  const config = useConfig();
  const [data, setData] = useState<ReviewSummary | null>(null);
  useEffect(() => {
    if (!config) return;
    let alive = true;
    fetchProductReviews(productId, config).then((summary) => alive && setData(summary)).catch(() => undefined);
    return () => { alive = false; };
  }, [productId, config]);
  if (!data || !data.total) return null;
  return (
    <section className="reviews" aria-labelledby={`reviews-${productId}`}>
      <div className="reviews__head">
        <h2 id={`reviews-${productId}`} className="t-heading-sm">Reviews</h2>
        <span className="row gap-xs"><Stars value={data.average} /><span className="t-strong">{data.average.toFixed(1)}</span><span className="c-secondary">· {data.total} review{data.total === 1 ? "" : "s"}</span></span>
      </div>
      <ul className="reviews__list">
        {data.reviews.map((review) => (
          <li key={review.id} className="review">
            <div className="row gap-sm"><Stars value={review.rating} size={14} /><span className="t-strong t-body-sm">{review.name}</span><span className="t-body-sm c-tertiary">{when(review.at)}</span></div>
            {review.comment ? <p className="t-body-sm">{review.comment}</p> : null}
            {review.images.length ? (
              <div className="review__images">
                {/* eslint-disable-next-line @next/next/no-img-element -- customer photos of arbitrary size from the API */}
                {review.images.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt="Customer photo" loading="lazy" /></a>)}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** Rate one dish from a delivered order. */
function RateItem({ token, orderId, productId, name }: { token: string; orderId: number; productId: number; name: string }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!rating) return setError("Choose a star rating first.");
    if (comment.trim().length < 2) return setError("Add a few words about the dish.");
    setBusy(true);
    setError(null);
    try {
      await submitReview(token, { productId, orderId, rating, comment });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your review could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <div className="rate-item"><span className="t-strong">{name}</span><span className="t-body-sm c-secondary">Thanks, your review is in.</span></div>;
  return (
    <div className="rate-item">
      <span className="t-strong">{name}</span>
      <div className="star-input" role="radiogroup" aria-label={`Rate ${name}`}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} star${value === 1 ? "" : "s"}, ${RATING_WORDS[value]}`} className={value <= rating ? "star-input__on" : ""} onClick={() => setRating(value)}>
            <Star aria-hidden />
          </button>
        ))}
        {rating ? <span className="t-body-sm c-secondary">{RATING_WORDS[rating]}</span> : null}
      </div>
      {rating ? (
        <>
          <TextArea label={`Your review of ${name}`} maxLength={500} placeholder="What did you think?" value={comment} onChange={(event) => setComment(event.target.value)} />
          {error ? <Alert tone="danger" title={error} /> : null}
          <div><Button variant="secondary" loading={busy} onClick={send}>Send review</Button></div>
        </>
      ) : null}
    </div>
  );
}

/** On a delivered order: one row per distinct dish. */
export function RateOrder({ token, orderId, items }: { token: string; orderId: number; items: { productId: number; name: string }[] }) {
  const unique = items.filter((item, index) => item.productId && items.findIndex((other) => other.productId === item.productId) === index);
  if (!unique.length) return null;
  return (
    <section className="card card--flat-mobile stack gap-lg" aria-labelledby="rate-title">
      <div className="stack gap-xs">
        <h2 id="rate-title" className="t-heading-sm">How was your food?</h2>
        <p className="t-body-sm c-secondary">Your rating helps other customers choose, and tells the kitchen what to keep doing.</p>
      </div>
      {unique.map((item) => <RateItem key={item.productId} token={token} orderId={orderId} productId={item.productId} name={item.name} />)}
    </section>
  );
}
