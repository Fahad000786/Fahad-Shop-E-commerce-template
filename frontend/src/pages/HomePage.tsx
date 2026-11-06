import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  HeartHandshake,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { categories, products } from "../data/products";
import { ProductCard } from "../components/ui/ProductCard";
import { RatingStars } from "../components/ui/RatingStars";
import { formatPrice } from "../lib/format";

const trustItems = [
  { icon: Truck, title: "Fast, free delivery", copy: "Free over Rs. 5,000" },
  { icon: RotateCcw, title: "7-day easy returns", copy: "No awkward questions" },
  { icon: ShieldCheck, title: "Secure checkout", copy: "Cards & local wallets" },
  { icon: HeartHandshake, title: "Real human support", copy: "Mon–Sat, 9am–7pm" },
];

const editorialBrands = ["AUREL", "NOMAD", "KANSO", "ROAM", "FORM & FIELD", "LOAM", "SLATE", "STILL"];

function SectionHeading({
  eyebrow,
  title,
  action,
  actionLabel,
}: {
  eyebrow: string;
  title: React.ReactNode;
  action?: string;
  actionLabel?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {action && actionLabel && (
        <Link to={action} className="text-link">
          {actionLabel} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}

export function HomePage() {
  const trendingRef = useRef<HTMLDivElement>(null);
  const [trendingTab, setTrendingTab] = useState("all");
  const [timeLeft, setTimeLeft] = useState({ hours: 38, minutes: 42, seconds: 18 });

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimeLeft((current) => {
        const total = current.hours * 3600 + current.minutes * 60 + current.seconds - 1;
        if (total <= 0) return { hours: 0, minutes: 0, seconds: 0 };
        return {
          hours: Math.floor(total / 3600),
          minutes: Math.floor((total % 3600) / 60),
          seconds: total % 60,
        };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const trendingProducts = useMemo(() => {
    const list =
      trendingTab === "all"
        ? products.filter((product) =>
            ["aurora-anc-headphones", "cove-lounge-chair", "stride-runner", "radiance-face-serum"].includes(
              product.id,
            ),
          )
        : products.filter((product) => product.category === trendingTab).slice(0, 4);
    return list;
  }, [trendingTab]);

  const dealProducts = products
    .filter((product) => product.compareAt)
    .sort((a, b) => (b.compareAt! - b.price) / b.compareAt! - (a.compareAt! - a.price) / a.compareAt!)
    .slice(0, 4);

  const newArrivals = products.filter((product) => product.isNew).slice(0, 4);
  const heroProduct = products[0];

  const tabs = [
    { id: "all", label: "The edit" },
    { id: "tech", label: "Tech" },
    { id: "home", label: "Home" },
    { id: "style", label: "Style" },
  ];

  return (
    <main>
      <section className="home-hero">
        <div className="home-hero__grain" aria-hidden="true" />
        <div className="shell home-hero__inner">
          <div className="home-hero__copy">
            <div className="home-hero__eyebrow" data-reveal>
              <span className="status-dot" />
              <span>New season, same good taste</span>
            </div>
            <h1 data-reveal>
              Good things,<br />
              <em>thoughtfully</em> found.
            </h1>
            <p data-reveal>
              Everyday upgrades and uncommon finds — chosen for how they look,
              how they last, and how they make you feel.
            </p>
            <div className="home-hero__actions" data-reveal>
              <Link to="/shop?sort=new" className="btn btn--primary btn--lg">
                Shop new arrivals <ArrowRight size={17} />
              </Link>
              <Link to="/shop" className="btn btn--outline btn--lg">
                Explore the shop
              </Link>
            </div>
            <div className="home-hero__proof" data-reveal>
              <div className="avatar-stack" aria-hidden="true">
                <span>MK</span>
                <span>AR</span>
                <span>ST</span>
                <span>+</span>
              </div>
              <div>
                <span className="home-hero__stars">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={13} fill="currentColor" />
                  ))}
                  <strong>4.9</strong>
                </span>
                <small>Loved by 12,000+ homes across Pakistan</small>
              </div>
            </div>
          </div>

          <div className="home-hero__visual" data-reveal>
            <div className="home-hero__arch">
              <img
                src="/images/hero.webp"
                alt="Aurora noise-cancelling headphones in warm yellow"
                fetchPriority="high"
              />
              <span className="home-hero__arch-label">Aurel · Aurora</span>
            </div>

            <button
              type="button"
              className="home-hero__badge"
              onClick={() => window.scrollTo({ top: window.innerHeight * 0.74, behavior: "smooth" })}
            >
              <span><Sparkles size={14} /></span>
              <span>Fahad<br />selects</span>
              <ArrowDownRight size={19} />
            </button>

            <Link to={`/product/${heroProduct.slug}`} className="hero-product-card">
              <span className="hero-product-card__label">Bestseller</span>
              <div className="hero-product-card__row">
                <img src={heroProduct.images[0]} alt="" />
                <div>
                  <strong>Aurora ANC</strong>
                  <span>Quiet, wherever you are.</span>
                  <em>{formatPrice(heroProduct.price)}</em>
                </div>
                <span className="hero-product-card__arrow"><ArrowUpRight size={17} /></span>
              </div>
            </Link>

            <div className="home-hero__note">
              <span>01</span>
              <p>Chosen slowly.<br />Shipped quickly.</p>
            </div>
          </div>
        </div>

        <div className="trust-ribbon">
          <div className="trust-ribbon__inner shell">
            {trustItems.map(({ icon: Icon, title, copy }) => (
              <div key={title} className="trust-ribbon__item">
                <Icon size={19} />
                <span><strong>{title}</strong><small>{copy}</small></span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="category-section section">
        <div className="shell">
          <SectionHeading
            eyebrow="Shop your way"
            title={<>Find your <em>thing.</em></>}
            action="/shop"
            actionLabel="All categories"
          />
          <div className="category-grid" data-reveal>
            {categories.map((category, index) => {
              const count = products.filter((product) => product.category === category.id).length;
              return (
                <Link
                  key={category.id}
                  to={`/shop?category=${category.id}`}
                  className="category-card"
                >
                  <img src={category.image} alt={category.name} loading="lazy" />
                  <span className="category-card__shade" />
                  <span className="category-card__number">0{index + 1}</span>
                  <span className="category-card__content">
                    <small>{count} pieces</small>
                    <strong>{category.shortName}</strong>
                    <span>Shop now <ArrowUpRight size={14} /></span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="trending-section section">
        <div className="shell">
          <div className="section-heading section-heading--tabs">
            <div>
              <span className="eyebrow">What everyone’s into</span>
              <h2>This week’s <em>edit.</em></h2>
            </div>
            <div className="tab-switcher" role="tablist" aria-label="Filter trending products">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={trendingTab === tab.id}
                  className={trendingTab === tab.id ? "is-active" : ""}
                  onClick={() => setTrendingTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="product-grid product-grid--4" ref={trendingRef} data-reveal>
            {trendingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <div className="section-mobile-action">
            <Link to="/shop" className="btn btn--outline">Shop all products <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      <section className="editorial-section shell section">
        <div className="editorial" data-reveal>
          <div className="editorial__media">
            <img src="/images/story-interior.webp" alt="A calm living room with considered home pieces" loading="lazy" />
            <span className="editorial__caption">The home edit · Lahore</span>
          </div>
          <div className="editorial__panel">
            <span className="eyebrow eyebrow--light">A slower kind of Sunday</span>
            <h2>Your space,<br /><em>but calmer.</em></h2>
            <p>
              Pieces with quiet presence — warm light, soft textures and a little
              room to breathe. Small changes that somehow change everything.
            </p>
            <Link to="/shop?category=home" className="btn btn--cream">
              Shop home & living <ArrowRight size={16} />
            </Link>
            <div className="editorial__meta">
              <span><Check size={13} /> Small-batch makers</span>
              <span><Check size={13} /> Made to last</span>
            </div>
          </div>
        </div>
      </section>

      <section className="offers-section section">
        <div className="shell">
          <div className="offers-head" data-reveal>
            <div>
              <span className="eyebrow">The 48-hour edit</span>
              <h2>Good prices.<br /><em>Briefly.</em></h2>
            </div>
            <div className="countdown" aria-label="Offer countdown">
              <div><strong>{String(timeLeft.hours).padStart(2, "0")}</strong><span>hrs</span></div>
              <i>:</i>
              <div><strong>{String(timeLeft.minutes).padStart(2, "0")}</strong><span>min</span></div>
              <i>:</i>
              <div><strong>{String(timeLeft.seconds).padStart(2, "0")}</strong><span>sec</span></div>
            </div>
            <Link to="/shop?deals=1" className="text-link">See all offers <ArrowRight size={16} /></Link>
          </div>
          <div className="product-grid product-grid--4" data-reveal>
            {dealProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      <section className="new-section section">
        <div className="shell">
          <SectionHeading
            eyebrow="Fresh off the shelf"
            title={<>New, and <em>noteworthy.</em></>}
            action="/shop?sort=new"
            actionLabel="All new arrivals"
          />
          <div className="new-grid" data-reveal>
            {newArrivals.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                className={index === 0 ? "new-grid__feature" : ""}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="brand-strip" aria-label="Brands we carry">
        <div className="brand-strip__track">
          {[...editorialBrands, ...editorialBrands].map((brand, index) => (
            <span key={`${brand}-${index}`}>{brand}<i /></span>
          ))}
        </div>
      </section>

      <section className="reviews-section section">
        <div className="shell">
          <div className="reviews-head" data-reveal>
            <div>
              <span className="eyebrow">From our people</span>
              <h2>Good things are<br /><em>being said.</em></h2>
            </div>
            <div className="reviews-score">
              <strong>4.9</strong>
              <div>
                <RatingStars rating={5} size={15} compact />
                <span>Based on 1,284 reviews</span>
              </div>
            </div>
          </div>
          <div className="review-grid" data-reveal>
            {[
              {
                quote:
                  "The headphones arrived a day early and the packaging felt like a gift. It’s rare to find this level of care locally.",
                name: "Mahnoor K.",
                city: "Lahore",
                product: "Aurora ANC Headphones",
                initials: "MK",
              },
              {
                quote:
                  "I ordered the chair on a Sunday and had it by Wednesday. It’s beautiful in person — even better than the pictures.",
                name: "Ali R.",
                city: "Karachi",
                product: "Cove Lounge Chair",
                initials: "AR",
              },
              {
                quote:
                  "The little follow-up note after delivery made me smile. Thoughtful products and genuinely thoughtful service.",
                name: "Sana T.",
                city: "Islamabad",
                product: "No. 08 Eau de Parfum",
                initials: "ST",
              },
            ].map((review) => (
              <figure key={review.name} className="review-card">
                <RatingStars rating={5} size={14} compact />
                <blockquote>“{review.quote}”</blockquote>
                <figcaption>
                  <span className="review-card__avatar">{review.initials}</span>
                  <span>
                    <strong>{review.name}</strong>
                    <small>{review.city} · Verified buyer</small>
                  </span>
                </figcaption>
                <span className="review-card__product">{review.product}</span>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="service-section">
        <div className="shell service-grid">
          <div className="service-card" data-reveal>
            <span className="service-card__number">01</span>
            <PackageCheck size={25} />
            <h3>Packed with care</h3>
            <p>Every order is checked by hand and packed in recyclable materials.</p>
          </div>
          <div className="service-card" data-reveal>
            <span className="service-card__number">02</span>
            <Truck size={25} />
            <h3>Across Pakistan</h3>
            <p>Reliable delivery to every city, with tracking from door to door.</p>
          </div>
          <div className="service-card" data-reveal>
            <span className="service-card__number">03</span>
            <HeartHandshake size={25} />
            <h3>Here if you need us</h3>
            <p>Real people, quick replies and a return policy that respects your time.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
