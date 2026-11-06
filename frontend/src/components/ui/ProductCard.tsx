import { Link } from "react-router-dom";
import { ArrowUpRight, Heart, Plus } from "lucide-react";
import type { Product } from "../../types";
import { classNames, discountPercent, formatPrice } from "../../lib/format";
import { useShop } from "../../context/ShopContext";
import { RatingStars } from "./RatingStars";

interface ProductCardProps {
  product: Product;
  className?: string;
  compact?: boolean;
}

export function ProductCard({ product, className, compact = false }: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted } = useShop();
  const wished = isWishlisted(product.id);
  const discount = discountPercent(product.price, product.compareAt);
  const availableVariant = product.variants.find((variant) => variant.stock > 0);

  return (
    <article className={classNames("product-card", compact && "product-card--compact", className)}>
      <div className="product-card__media">
        <Link to={`/product/${product.slug}`} className="product-card__image-link" aria-label={product.name}>
          <img
            src={product.images[0]}
            alt={product.name}
            className="product-card__image"
            loading="lazy"
          />
          {product.images[1] && (
            <img
              src={product.images[1]}
              alt=""
              aria-hidden="true"
              className="product-card__image product-card__image--alt"
              loading="lazy"
            />
          )}
        </Link>

        <div className="product-card__badges">
          {product.badge && (
            <span className={classNames("badge", product.badge === "Limited" && "badge--dark")}>
              {product.badge}
            </span>
          )}
          {discount > 0 && <span className="badge badge--sale">-{discount}%</span>}
        </div>

        <button
          type="button"
          className={classNames("icon-btn product-card__wish", wished && "is-active")}
          onClick={() => toggleWishlist(product.id)}
          aria-label={wished ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          aria-pressed={wished}
        >
          <Heart size={17} fill={wished ? "currentColor" : "none"} />
        </button>

        <div className="product-card__quick">
          <button
            type="button"
            className="product-card__quick-btn"
            onClick={() => availableVariant && addToCart(product.id, availableVariant.id)}
            disabled={!availableVariant}
          >
            <Plus size={16} />
            <span>{availableVariant ? "Quick add" : "Sold out"}</span>
          </button>
          <Link
            to={`/product/${product.slug}`}
            className="product-card__quick-link"
            aria-label={`View ${product.name}`}
          >
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>

      <div className="product-card__body">
        <div className="product-card__meta">
          <span>{product.brand}</span>
          <RatingStars rating={product.rating} size={12} compact />
        </div>
        <h3 className="product-card__title">
          <Link to={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        <div className="product-card__price">
          <span>{formatPrice(product.price)}</span>
          {product.compareAt && <del>{formatPrice(product.compareAt)}</del>}
        </div>
        {!compact && (
          <span className="product-card__variants">
            {product.variants.length} {product.variants.length === 1 ? "option" : "options"}
          </span>
        )}
      </div>
    </article>
  );
}
