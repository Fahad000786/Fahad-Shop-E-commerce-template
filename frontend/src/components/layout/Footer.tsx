import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { BrandMark } from "./BrandMark";

const linkGroups = [
  {
    title: "Shop",
    links: [
      ["New arrivals", "/shop?sort=new"],
      ["Bestsellers", "/shop?sort=popular"],
      ["Tech & audio", "/shop?category=tech"],
      ["Home & living", "/shop?category=home"],
      ["Offers", "/shop?deals=1"],
    ],
  },
  {
    title: "Help",
    links: [
      ["Track your order", "/track"],
      ["Shipping", "/shipping"],
      ["Returns & exchanges", "/returns"],
      ["FAQs", "/faq"],
      ["Contact us", "/contact"],
    ],
  },
  {
    title: "About",
    links: [
      ["Our story", "/about"],
      ["Journal", "/about#journal"],
      ["Careers", "/about#careers"],
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
    ],
  },
];

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer className="site-footer">
      <div className="footer-newsletter shell">
        <div className="footer-newsletter__copy">
          <span className="eyebrow eyebrow--light">The Sunday edit</span>
          <h2>Good things,<br /><em>in your inbox.</em></h2>
          <p>New arrivals, considered stories and a little early access. No noise, we promise.</p>
        </div>
        <form
          className="newsletter-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (email.trim()) setSubscribed(true);
          }}
        >
          {subscribed ? (
            <div className="newsletter-form__success">
              <span>You’re on the list.</span>
              <p>Look out for something good on Sunday.</p>
            </div>
          ) : (
            <>
              <label htmlFor="newsletter-email">Email address</label>
              <div className="newsletter-form__row">
                <Mail size={17} />
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  placeholder="you@email.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <button type="submit" aria-label="Subscribe to newsletter">
                  Join <ArrowRight size={16} />
                </button>
              </div>
              <p>By joining, you agree to our privacy policy. Unsubscribe anytime.</p>
            </>
          )}
        </form>
      </div>

      <div className="footer-main shell">
        <div className="footer-brand">
          <BrandMark light />
          <p>Considered essentials and uncommon finds for the everyday. Independent, thoughtful, and delivered across Pakistan.</p>
          <div className="footer-contact">
            <a href="mailto:hello@fahadshop.pk"><Mail size={15} /> hello@fahadshop.pk</a>
            <a href="tel:+923001234567"><Phone size={15} /> +92 300 123 4567</a>
            <span><MapPin size={15} /> Gulberg III, Lahore</span>
          </div>
          <div className="footer-social">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
              <Instagram size={17} />
            </a>
            <a href="https://pinterest.com" target="_blank" rel="noreferrer" aria-label="Pinterest">
              <span className="footer-social__letter">P</span>
            </a>
            <a href="https://tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok">
              <span className="footer-social__letter">T</span>
            </a>
          </div>
        </div>

        <div className="footer-links">
          {linkGroups.map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              {group.links.map(([label, to]) => (
                <Link key={label} to={to}>{label}</Link>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="footer-bottom shell">
        <span>© {new Date().getFullYear()} Fahad Shop. Made with care in Pakistan.</span>
        <div className="footer-payments" aria-label="Accepted payment methods">
          <span>VISA</span>
          <span>Mastercard</span>
          <span>JazzCash</span>
          <span>Easypaisa</span>
          <span>COD</span>
        </div>
        <Link to="/admin" className="footer-admin">
          Store admin <ArrowUpRight size={13} />
        </Link>
      </div>
    </footer>
  );
}
