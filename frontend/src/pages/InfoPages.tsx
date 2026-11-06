import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { formatPrice } from "../lib/format";

function SimpleHero({
  eyebrow,
  title,
  description,
  children,
  image,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  children?: React.ReactNode;
  image?: string;
}) {
  return (
    <section className={`info-hero ${image ? "info-hero--with-image" : ""}`}>
      <div className="shell info-hero__inner">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{description}</p>
          {children}
        </div>
        {image && <div className="info-hero__image"><img src={image} alt="" /></div>}
      </div>
    </section>
  );
}

export function AboutPage() {
  return (
    <main className="about-page">
      <SimpleHero
        eyebrow="Our story"
        title={<>Good things.<br /><em>Found with care.</em></>}
        description="Fahad Shop began with a simple thought: buying something good shouldn’t feel complicated. We find useful, beautiful things, tell you why they’re worth it, and get them to you without the fuss."
        image="/images/story-interior.webp"
      >
        <Link to="/shop" className="btn btn--primary">Explore the shop <ArrowRight size={16} /></Link>
      </SimpleHero>

      <section className="about-stats shell">
        <div><strong>12k+</strong><span>Homes across Pakistan</span></div>
        <div><strong>4.9/5</strong><span>Average customer rating</span></div>
        <div><strong>30+</strong><span>Independent makers & brands</span></div>
        <div><strong>7 days</strong><span>Easy returns, always</span></div>
      </section>

      <section className="about-story shell section">
        <div className="about-story__lead">
          <span className="eyebrow">Why we started</span>
          <h2>A smaller,<br /><em>more thoughtful</em> shop.</h2>
        </div>
        <div className="about-story__copy">
          <p className="about-story__big">We were tired of endless options that all looked the same. So we built the shop we wanted to buy from — edited, honest and full of things that last.</p>
          <p>Every piece at Fahad Shop is chosen by a small team. We look for good materials, useful design and the kind of details you notice after living with something for a while. If it doesn’t earn its place, it doesn’t make the shop.</p>
          <p>Today we work with independent makers and smaller brands across Pakistan and beyond. We ship from Lahore, pack every order by hand, and keep a real person on the other end of your email.</p>
          <Link to="/contact" className="text-link">Say hello <ArrowRight size={15} /></Link>
        </div>
      </section>

      <section className="about-values section">
        <div className="shell">
          <div className="section-heading">
            <div><span className="eyebrow">What we believe</span><h2>Fewer, <em>better</em> things.</h2></div>
          </div>
          <div className="values-grid">
            {[
              { icon: Heart, title: "Chosen by people", copy: "Not an algorithm. Every product is picked, used and argued over by our small team." },
              { icon: ShieldCheck, title: "Honest by default", copy: "Real stock, real prices, real reviews. No fake urgency or invented discounts." },
              { icon: Package, title: "Made to be kept", copy: "We favour materials and makers that stand up to real life, not one season." },
              { icon: Sparkles, title: "A little more care", copy: "From the packaging to the follow-up email, the small things are the whole thing." },
            ].map((value) => {
              const Icon = value.icon;
              return (
                <div key={value.title} className="value-card">
                  <span><Icon size={22} /></span>
                  <h3>{value.title}</h3>
                  <p>{value.copy}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="about-founders shell section">
        <div className="about-founders__image"><img src="/images/fahadceo.png" alt="Fahad Ahmed, founder and CEO of Fahad Shop" /></div>
        <div className="about-founders__copy">
          <span className="eyebrow">A note from our CEO</span>
          <blockquote>“We’d rather have one thing you love than ten things you don’t. That’s the whole idea.”</blockquote>
          <div><span className="review-card__avatar">FA</span><span><strong>Fahad Ahmed</strong><small>Founder &amp; CEO, Fahad Shop</small></span></div>
          <Link to="/shop" className="btn btn--outline">See what we’ve chosen <ArrowRight size={15} /></Link>
        </div>
      </section>
    </main>
  );
}

export function ContactPage() {
  const [sent, setSent] = useState(false);
  return (
    <main className="contact-page">
      <SimpleHero
        eyebrow="We’re here"
        title={<>Hello, <em>human.</em></>}
        description="A real person will read this. Ask us anything about an order, a product or just to say hello — we usually reply within one working day."
      />
      <div className="shell contact-layout">
        <form
          className="contact-form"
          onSubmit={(event) => {
            event.preventDefault();
            setSent(true);
          }}
        >
          {sent ? (
            <div className="contact-success">
              <span><Check size={25} /></span>
              <h2>Message received.</h2>
              <p>Thanks for getting in touch. We’ll reply within one working day, Monday–Saturday.</p>
              <Link to="/shop" className="btn btn--primary">Back to the shop</Link>
            </div>
          ) : (
            <>
              <div className="contact-form__head">
                <span className="eyebrow">Send a note</span>
                <h2>How can we help?</h2>
              </div>
              <div className="form-grid">
                <label className="field"><span>Your name</span><input required placeholder="Fahad Ahmed" /></label>
                <label className="field"><span>Email address</span><input type="email" required placeholder="you@email.com" /></label>
                <label className="field"><span>Order number <em>Optional</em></span><input placeholder="FS-2026-01082" /></label>
                <label className="field">
                  <span>What’s it about?</span>
                  <select defaultValue="">
                    <option value="" disabled>Choose a topic</option>
                    <option>An order</option>
                    <option>Product question</option>
                    <option>Returns</option>
                    <option>Something else</option>
                  </select>
                </label>
                <label className="field field--full"><span>Message</span><textarea rows={5} required placeholder="Tell us a little more…" /></label>
              </div>
              <button type="submit" className="btn btn--primary">Send message <ArrowRight size={16} /></button>
              <p className="form-note">We’ll only use your details to reply to this message.</p>
            </>
          )}
        </form>

        <aside className="contact-aside">
          <div className="contact-card contact-card--dark">
            <span className="eyebrow eyebrow--light">Fastest reply</span>
            <h3>Talk to a human.</h3>
            <a href="mailto:hello@fahadshop.pk"><Mail size={17} /><span><small>Email</small>hello@fahadshop.pk</span></a>
            <a href="tel:+923001234567"><Phone size={17} /><span><small>Phone</small>+92 300 123 4567</span></a>
            <a href="https://wa.me/923001234567" target="_blank" rel="noreferrer"><MessageCircle size={17} /><span><small>WhatsApp</small>+92 300 123 4567</span></a>
            <div className="contact-hours"><Clock size={15} /><span>Mon–Sat, 9am–7pm PKT</span></div>
          </div>
          <div className="contact-card">
            <span className="eyebrow">Visit</span>
            <h3>The studio</h3>
            <p>24-C, Main Boulevard<br />Gulberg III, Lahore<br />Pakistan</p>
            <span className="contact-map"><MapPin size={16} /> By appointment only</span>
          </div>
          <div className="contact-quick">
            <h4>Quick answers</h4>
            <Link to="/shipping">Delivery times <ArrowRight size={13} /></Link>
            <Link to="/returns">Returns & refunds <ArrowRight size={13} /></Link>
            <Link to="/faq">All FAQs <ArrowRight size={13} /></Link>
          </div>
        </aside>
      </div>
    </main>
  );
}

const faqs = [
  ["Orders", "Where is my order?", "Once your order is packed you’ll receive an email with a tracking number. You can also track it any time from Account → Orders or our track order page."],
  ["Orders", "Can I change or cancel an order?", "If your order hasn’t shipped, we can usually change or cancel it. Email us as soon as possible with your order number and we’ll do our best."],
  ["Orders", "Can I order without an account?", "Yes. Guest checkout is available. You’ll still receive order updates by email, and can create an account afterwards."],
  ["Delivery", "How much is delivery?", "Standard delivery is Rs. 250, or free on orders over Rs. 5,000. Express is Rs. 450 and same-day delivery is Rs. 900 in Lahore, Karachi and Islamabad."],
  ["Delivery", "Do you deliver across Pakistan?", "Yes, we deliver to all major cities and most smaller towns. Some remote areas may take an extra day or two."],
  ["Delivery", "What if I miss my delivery?", "The courier will call before attempting delivery. If you’re unavailable, they’ll try again the next working day or leave a note with collection details."],
  ["Returns", "What is your return policy?", "You can return unused items within 7 days of delivery in their original packaging. Start a return from Account → Orders or contact us."],
  ["Returns", "When will I get my refund?", "Refunds are processed within 2 working days of your return arriving. Your bank may take a further 3–5 working days to show it."],
  ["Payments", "Which payment methods do you accept?", "Visa and Mastercard debit or credit cards, JazzCash, Easypaisa, bank transfer and cash on delivery."],
  ["Payments", "Is cash on delivery available?", "Yes, cash on delivery is available across Pakistan. Please have the exact amount ready for the courier."],
  ["Products", "Are your products covered by warranty?", "Electronics include the manufacturer’s warranty. If something isn’t right, contact us within 7 days and we’ll help."],
  ["Products", "Can I ask for product advice?", "Absolutely. Ask Fahad Assistant in the corner for product ideas, or email us and we’ll help you choose."],
];

export function FaqPage() {
  const [query, setQuery] = useState("");
  const filtered = faqs.filter(([, question, answer]) =>
    `${question} ${answer}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <main className="faq-page">
      <SimpleHero
        eyebrow="Help & FAQ"
        title={<>Good questions,<br /><em>clear answers.</em></>}
        description="Everything you need to know about ordering, delivery, returns and payments. Still stuck? A real person is one message away."
      />
      <div className="shell faq-layout">
        <div className="faq-main">
          <div className="faq-search">
            <Search size={18} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the FAQs…" aria-label="Search FAQs" />
            {query && <button type="button" onClick={() => setQuery("")}>Clear</button>}
          </div>
          {filtered.length ? (
            <div className="faq-list">
              {filtered.map(([category, question, answer], index) => (
                <details key={question} open={index === 0 && !query}>
                  <summary>
                    <span><small>{category}</small>{question}</span>
                    <ChevronDown size={18} />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>No answer for “{query}” yet.</h2>
              <p>Ask us directly and we’ll get back to you.</p>
              <Link to="/contact" className="btn btn--primary">Contact us</Link>
            </div>
          )}
        </div>
        <aside className="faq-aside">
          <div className="faq-assistant">
            <span><Sparkles size={20} /></span>
            <h3>Ask Fahad Assistant</h3>
            <p>Get quick answers about products, delivery and your order — any time.</p>
            <span className="faq-assistant__hint">Look for the button in the bottom corner.</span>
          </div>
          <div className="faq-links">
            <h4>Popular topics</h4>
            <Link to="/shipping">Delivery & shipping <ArrowRight size={13} /></Link>
            <Link to="/returns">Returns & exchanges <ArrowRight size={13} /></Link>
            <Link to="/track">Track an order <ArrowRight size={13} /></Link>
            <Link to="/contact">Contact support <ArrowRight size={13} /></Link>
          </div>
        </aside>
      </div>
    </main>
  );
}

export function ShippingPage() {
  return (
    <main className="policy-page">
      <SimpleHero
        eyebrow="Shipping & delivery"
        title={<>From us,<br /><em>to your door.</em></>}
        description="We pack every order by hand and send it with a tracked courier. Here’s what to expect from the moment you check out."
      />
      <div className="shell policy-layout">
        <div className="policy-main">
          <section>
            <h2>Delivery options</h2>
            <div className="shipping-table">
              <div className="shipping-table__head"><span>Method</span><span>Time</span><span>Cost</span></div>
              <div><span><strong>Standard</strong><small>All of Pakistan</small></span><span>3–5 working days</span><span>{formatPrice(250)} <em>free over {formatPrice(5000)}</em></span></div>
              <div><span><strong>Express</strong><small>Major cities</small></span><span>1–2 working days</span><span>{formatPrice(450)}</span></div>
              <div><span><strong>Same day</strong><small>Lahore, Karachi, Islamabad</small></span><span>Before 9pm, order by 12pm</span><span>{formatPrice(900)}</span></div>
            </div>
          </section>
          <section>
            <h2>How it works</h2>
            <div className="policy-steps">
              <div><span>01</span><h3>We check it by hand</h3><p>Every order is inspected and packed within 1–2 working days.</p></div>
              <div><span>02</span><h3>You get tracking</h3><p>As soon as it leaves us, you’ll receive a tracking number by email.</p></div>
              <div><span>03</span><h3>We keep you posted</h3><p>Follow its progress any time from your account or the tracking page.</p></div>
            </div>
          </section>
          <section>
            <h2>A few good things to know</h2>
            <ul className="policy-list">
              <li><Check size={15} /> Orders placed after 5pm or on Sunday are packed the next working day.</li>
              <li><Check size={15} /> Couriers call before delivery. Please keep your phone nearby.</li>
              <li><Check size={15} /> Delivery estimates are working days and exclude public holidays.</li>
              <li><Check size={15} /> If something goes missing, contact us within 14 days and we’ll sort it.</li>
            </ul>
          </section>
        </div>
        <aside className="policy-aside">
          <div className="policy-cta">
            <Truck size={24} />
            <h3>Track your order</h3>
            <p>See exactly where your parcel is right now.</p>
            <Link to="/track" className="btn btn--primary btn--sm">Track an order</Link>
          </div>
          <div className="policy-cta policy-cta--soft">
            <Sparkles size={24} />
            <h3>Need it sooner?</h3>
            <p>Ask Fahad Assistant about same-day delivery in your city.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}

export function ReturnsPage() {
  return (
    <main className="policy-page">
      <SimpleHero
        eyebrow="Returns & exchanges"
        title={<>Changed your mind?<br /><em>That’s okay.</em></>}
        description="Take your time. If something isn’t right, you have 7 days from delivery to send it back — as long as it’s unused and in its original packaging."
      />
      <div className="shell policy-layout">
        <div className="policy-main">
          <section>
            <h2>How returns work</h2>
            <div className="policy-steps policy-steps--four">
              <div><span>01</span><h3>Start your return</h3><p>Go to Account → Orders, or contact us with your order number.</p></div>
              <div><span>02</span><h3>Pack it up</h3><p>Reuse the original packaging where you can. Keep tags and accessories together.</p></div>
              <div><span>03</span><h3>Hand it over</h3><p>We’ll arrange a pickup or send you the nearest drop-off details.</p></div>
              <div><span>04</span><h3>Get your refund</h3><p>Once it arrives and is checked, we’ll refund within 2 working days.</p></div>
            </div>
          </section>
          <section>
            <h2>Good to know</h2>
            <ul className="policy-list">
              <li><Check size={15} /> Returns must be unused, with original tags and packaging.</li>
              <li><Check size={15} /> For hygiene reasons, opened beauty products can’t be returned unless faulty.</li>
              <li><Check size={15} /> Refunds go back to your original payment method. Cash on delivery is refunded by bank transfer.</li>
              <li><Check size={15} /> Faulty or damaged items are always our responsibility — we’ll cover return delivery.</li>
              <li><Check size={15} /> We can exchange sizes or colours where stock allows.</li>
            </ul>
          </section>
          <section>
            <h2>What can’t be returned?</h2>
            <p>For safety and hygiene, we can’t accept opened personal care items, earrings, or products that have been used or damaged after delivery. Custom or final-sale pieces are also excluded unless faulty.</p>
          </section>
        </div>
        <aside className="policy-aside">
          <div className="policy-cta">
            <RotateCcw size={24} />
            <h3>Start a return</h3>
            <p>Have your order number ready and we’ll take it from there.</p>
            <Link to="/contact" className="btn btn--primary btn--sm">Contact support</Link>
          </div>
          <div className="policy-cta policy-cta--soft">
            <Package size={24} />
            <h3>Track a return</h3>
            <p>We’ll email you as soon as your return arrives at our studio.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}

const legalContent = {
  privacy: {
    eyebrow: "Privacy",
    title: <>Your data,<br /><em>respected.</em></>,
    description: "The short version: we collect only what we need to get your order to you, and we never sell your information.",
    sections: [
      ["What we collect", "When you place an order we collect your name, email, phone number and delivery address. If you create an account, we also store your order history and saved items. Payment card details are handled by our payment provider and never stored by Fahad Shop."],
      ["How we use it", "We use your details to process orders, provide delivery updates, answer support requests, and improve the shop. With your permission, we may send occasional emails about new arrivals and offers. You can unsubscribe at any time."],
      ["Who we share with", "We share only the details needed to fulfil your order with our couriers and payment providers. They are required to protect your data. We never sell your personal information."],
      ["Your choices", "You can update your details from your account, clear saved items, or ask us to export or delete your data by emailing privacy@fahadshop.pk. Some order records are retained for accounting and legal requirements."],
      ["Cookies", "We use essential cookies to keep your bag and session working, plus optional analytics to understand what people find useful. You can control non-essential cookies in your browser."],
      ["Contact", "Questions about privacy? Email privacy@fahadshop.pk and a real person will reply within one working day."],
    ],
  },
  terms: {
    eyebrow: "Terms of service",
    title: <>The fine print,<br /><em>plainly put.</em></>,
    description: "These terms explain how Fahad Shop works when you browse, order and receive something from us.",
    sections: [
      ["Using the shop", "By using Fahad Shop you agree to provide accurate information, keep your account secure, and use the site for lawful purposes. You’re responsible for activity on your account."],
      ["Orders and pricing", "All prices are shown in Pakistani Rupees and include applicable taxes unless stated otherwise. We try to keep prices and stock accurate, but reserve the right to cancel an order if an item is unavailable or a pricing error is obvious. You’ll be refunded in full."],
      ["Payment", "We accept card, JazzCash, Easypaisa, bank transfer and cash on delivery. Online payments are processed by third-party providers. Card details are never stored by Fahad Shop."],
      ["Delivery", "Delivery estimates are not guaranteed and may be affected by weather, courier delays or public holidays. Risk passes to you upon delivery. Please inspect your order on arrival."],
      ["Returns", "Our returns policy forms part of these terms. Items must be unused and in original condition within 7 days of delivery, except where faulty or required by law."],
      ["Liability", "We are not liable for indirect or consequential losses. Nothing in these terms limits your rights under applicable consumer protection law."],
      ["Changes", "We may update these terms occasionally. The version on this page applies from the date of your order."],
    ],
  },
} as const;

export function LegalPage({ kind }: { kind: keyof typeof legalContent }) {
  const content = legalContent[kind];
  return (
    <main className="legal-page">
      <SimpleHero eyebrow={content.eyebrow} title={content.title} description={content.description} />
      <div className="shell legal-layout">
        <aside className="legal-toc">
          <span className="eyebrow">On this page</span>
          {content.sections.map(([title], index) => (
            <a key={title} href={`#section-${index + 1}`}>{title}</a>
          ))}
          <p>Last updated: October 2026</p>
        </aside>
        <article className="legal-content">
          {content.sections.map(([title, body], index) => (
            <section key={title} id={`section-${index + 1}`}>
              <span>0{index + 1}</span>
              <h2>{title}</h2>
              <p>{body}</p>
            </section>
          ))}
          <div className="legal-contact">
            <Mail size={18} />
            <p>Questions about this policy? <a href="mailto:hello@fahadshop.pk">hello@fahadshop.pk</a></p>
          </div>
        </article>
      </div>
    </main>
  );
}
