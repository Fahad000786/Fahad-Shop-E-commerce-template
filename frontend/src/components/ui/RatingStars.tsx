import { Star } from "lucide-react";
import { classNames } from "../../lib/format";

interface RatingStarsProps {
  rating: number;
  count?: number;
  size?: number;
  compact?: boolean;
}

export function RatingStars({ rating, count, size = 14, compact = false }: RatingStarsProps) {
  return (
    <span
      className={classNames("rating", compact && "rating--compact")}
      aria-label={`Rated ${rating} out of 5${count ? ` from ${count} reviews` : ""}`}
    >
      <span className="rating__stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            strokeWidth={1.7}
            className={star <= Math.round(rating) ? "is-filled" : ""}
            fill={star <= Math.round(rating) ? "currentColor" : "none"}
          />
        ))}
      </span>
      {!compact && <span className="rating__score">{rating.toFixed(1)}</span>}
      {count !== undefined && <span className="rating__count">({count})</span>}
    </span>
  );
}
