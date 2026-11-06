import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  Smartphone,
  Tag,
  Truck,
  UserRound,
} from "lucide-react";
import type { Address, PaymentMethod } from "../types";
import { useShop } from "../context/ShopContext";
import { addDays, formatPrice, orderEstimate } from "../lib/format";
import { classNames } from "../lib/format";

type Step = 1 | 2 | 3 | 4;

const steps = [
  { id: 1, label: "Information", icon: UserRound },
  { id: 2, label: "Delivery", icon: Truck },
  { id: 3, label: "Payment", icon: CreditCard },
  { id: 4, label: "Review", icon: CheckCircle2 },
] as const;

const shippingOptions = [
  {
    id: "standard",
    name: "Standard delivery",
    description: "3–5 working days",
    price: 250,
    days: 4,
    icon: Truck,
  },
  {
    id: "express",
    name: "Express delivery",
    description: "1–2 working days",
    price: 450,
    days: 2,
    icon: Package,
  },
  {
    id: "same-day",
    name: "Same-day delivery",
    description: "Order before 12pm · Lahore, Karachi, Islamabad",
    price: 900,
    days: 0,
    icon: MapPin,
  },
] as const;

const paymentOptions: Array<{
  id: PaymentMethod;
  name: string;
  description: string;
  icon: typeof CreditCard;
}> = [
  { id: "card", name: "Card", description: "Visa, Mastercard, debit or credit", icon: CreditCard },
  { id: "cod", name: "Cash on delivery", description: "Pay when your order arrives", icon: Banknote },
  { id: "wallet", name: "JazzCash / Easypaisa", description: "Pay from your mobile wallet", icon: Smartphone },
  { id: "bank", name: "Bank transfer", description: "Transfer and upload your receipt", icon: Building2 },
];

export function CheckoutPage() {
  const {
    cartLines,
    subtotal,
    discount,
    appliedCoupon,
    clearCart,
    createOrder,
    user,
    pushToast,
  } = useShop();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>(1);
  const [shippingId, setShippingId] = useState<(typeof shippingOptions)[number]["id"]>("standard");
  const [payment, setPayment] = useState<PaymentMethod>("card");
  const [walletProvider, setWalletProvider] = useState("JazzCash");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [walletPhone, setWalletPhone] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);
  const [address, setAddress] = useState<Address>({
    fullName: user?.name ?? "",
    phone: user?.phone ?? "",
    email: user?.email ?? "",
    line1: "",
    line2: "",
    city: "",
    province: user?.email === "demo@fahadshop.pk" ? "Punjab" : "",
    postalCode: "",
    country: "Pakistan",
  });

  const shippingOption = shippingOptions.find((option) => option.id === shippingId) ?? shippingOptions[0];
  const shippingFree =
    (shippingId === "standard" && (subtotal >= 5000 || appliedCoupon?.type === "shipping")) ||
    shippingId === "same-day" && subtotal >= 20000;
  const shippingCost = shippingFree ? 0 : shippingOption.price;
  const total = subtotal - discount + shippingCost;
  const estDelivery = orderEstimate(shippingOption.days);
  const summaryTotal = useMemo(() => subtotal - discount + shippingCost, [subtotal, discount, shippingCost]);

  useEffect(() => {
    if (!cartLines.length && !placing) {
      // Render the empty state rather than kicking a guest out mid-flow.
    }
  }, [cartLines.length, placing]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const updateAddress = (field: keyof Address, value: string) => {
    setAddress((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: "" }));
    }
  };

  const validateInfo = () => {
    const next: Record<string, string> = {};
    if (!address.fullName.trim()) next.fullName = "Please add the recipient’s name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) next.email = "Enter a valid email address.";
    if (address.phone.replace(/\D/g, "").length < 10) next.phone = "Enter a valid phone number.";
    if (!address.line1.trim()) next.line1 = "Please add a street address.";
    if (!address.city.trim()) next.city = "Please add a city.";
    if (!address.province.trim()) next.province = "Please select a province.";
    if (!address.postalCode.trim()) next.postalCode = "Please add a postal code.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validatePayment = () => {
    const next: Record<string, string> = {};
    if (payment === "card") {
      if (card.number.replace(/\s/g, "").length < 15) next.cardNumber = "Enter a valid card number.";
      if (!card.name.trim()) next.cardName = "Add the name on the card.";
      if (!/^\d{2}\s?\/\s?\d{2}$/.test(card.expiry)) next.cardExpiry = "Use MM / YY.";
      if (card.cvv.length < 3) next.cardCvv = "Enter the 3-digit code.";
    }
    if (payment === "wallet" && walletPhone.replace(/\D/g, "").length < 10) {
      next.walletPhone = "Enter the phone number linked to your wallet.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const continueStep = () => {
    if (step === 1 && !validateInfo()) return;
    if (step === 3 && !validatePayment()) return;
    setStep((current) => (current < 4 ? ((current + 1) as Step) : current));
  };

  const goBack = () => setStep((current) => (current > 1 ? ((current - 1) as Step) : current));

  const paymentLabel = (() => {
    if (payment === "card") {
      const digits = card.number.replace(/\s/g, "");
      return `Card ending ${digits.slice(-4) || "••••"}`;
    }
    if (payment === "wallet") return walletProvider;
    if (payment === "bank") return "Bank transfer";
    return "Cash on delivery";
  })();

  const placeOrder = () => {
    if (!accepted) {
      pushToast({ title: "Please accept the terms to continue", tone: "error" });
      return;
    }
    setPlacing(true);
    const order = createOrder({
      items: cartLines.map((line) => ({
        productId: line.productId,
        variantId: line.variantId,
        productName: line.product.name,
        variantName: line.variant.label,
        image: line.product.images[0],
        unitPrice: line.variant.price,
        quantity: line.quantity,
      })),
      subtotal,
      discount,
      shipping: shippingCost,
      total,
      paymentMethod: payment,
      paymentLabel,
      address,
      estimatedDelivery: addDays(new Date(), shippingOption.days).toISOString(),
      email: address.email,
      status: "Processing",
    });
    clearCart();
    pushToast({
      title: "Order placed",
      description: `Thank you — ${order.number} is confirmed.`,
      tone: "success",
    });
    navigate(`/order/${order.id}?new=1`);
  };

  if (!cartLines.length) {
    return (
      <main className="checkout-page">
        <div className="shell">
          <div className="empty-state checkout-empty">
            <span className="empty-state__icon"><Package size={30} /></span>
            <h1>Your bag is empty.</h1>
            <p>Add something good before heading to checkout.</p>
            <Link to="/shop" className="btn btn--primary">Explore the shop <ArrowRight size={16} /></Link>
          </div>
        </div>
      </main>
    );
  }

  const summary = (
    <aside className="checkout-summary">
      <div className="checkout-summary__card">
        <div className="checkout-summary__top">
          <h2>Your order <span>{cartLines.reduce((sum, line) => sum + line.quantity, 0)} items</span></h2>
          <Link to="/cart">Edit bag</Link>
        </div>
        <ul className="checkout-summary__items">
          {cartLines.map((line) => (
            <li key={`${line.productId}-${line.variantId}`}>
              <div className="checkout-summary__image">
                <img src={line.product.images[0]} alt={line.product.name} />
                <span>{line.quantity}</span>
              </div>
              <div>
                <strong>{line.product.name}</strong>
                <span>{line.variant.label}</span>
              </div>
              <span>{formatPrice(line.lineTotal)}</span>
            </li>
          ))}
        </ul>
        {appliedCoupon && (
          <div className="checkout-summary__coupon">
            <Tag size={14} /> <span>{appliedCoupon.code}</span>
            <strong>−{formatPrice(discount)}</strong>
          </div>
        )}
        <div className="summary-lines">
          <div><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
          {discount > 0 && <div className="summary-lines__discount"><span>Discount</span><strong>−{formatPrice(discount)}</strong></div>}
          <div><span>Delivery</span><strong>{shippingCost === 0 ? "Free" : formatPrice(shippingCost)}</strong></div>
        </div>
        <div className="summary-total">
          <span>Total <small>PKR</small></span>
          <strong>{formatPrice(summaryTotal)}</strong>
        </div>
        <div className="checkout-summary__delivery">
          <Truck size={17} />
          <span>Estimated delivery<strong>{estDelivery}</strong></span>
        </div>
        <div className="summary-trust">
          <span><Lock size={13} /> Secure & encrypted</span>
          <span><ShieldCheck size={13} /> Buyer protection</span>
        </div>
      </div>
      <div className="checkout-summary__help">
        <span>Need help ordering?</span>
        <a href="tel:+923001234567">+92 300 123 4567</a>
        <span>Mon–Sat, 9am–7pm</span>
      </div>
    </aside>
  );

  return (
    <main className="checkout-page">
      <div className="shell">
        <div className="checkout-brand-row">
          <Link to="/" className="checkout-back"><ArrowLeft size={15} /> Back to shop</Link>
          <span><Lock size={14} /> Secure checkout</span>
        </div>

        <div className="checkout-heading">
          <div>
            <span className="eyebrow">Almost yours</span>
            <h1>Checkout</h1>
          </div>
          {!user && (
            <p>Already have an account? <Link to="/login?redirect=/checkout">Sign in</Link> for faster checkout.</p>
          )}
        </div>

        <ol className="checkout-steps" aria-label="Checkout progress">
          {steps.map((item) => {
            const Icon = item.icon;
            const isDone = step > item.id;
            const isActive = step === item.id;
            return (
              <li key={item.id} className={classNames(isDone && "is-done", isActive && "is-active")}>
                <button
                  type="button"
                  onClick={() => isDone && setStep(item.id as Step)}
                  disabled={!isDone}
                  aria-current={isActive ? "step" : undefined}
                >
                  <span>{isDone ? <Check size={14} /> : <Icon size={15} />}</span>
                  <strong>{item.label}</strong>
                </button>
                {item.id < 4 && <i />}
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          className="checkout-mobile-summary-toggle"
          onClick={() => setSummaryOpen((open) => !open)}
          aria-expanded={summaryOpen}
        >
          <span><Package size={16} /> {summaryOpen ? "Hide" : "Show"} order summary <ChevronDown size={15} /></span>
          <strong>{formatPrice(summaryTotal)}</strong>
        </button>
        {summaryOpen && <div className="checkout-summary--mobile">{summary}</div>}

        <div className="checkout-layout">
          <section className="checkout-main">
            {step === 1 && (
              <div className="checkout-step-panel">
                <div className="step-heading">
                  <span>01</span>
                  <div>
                    <h2>Where should it go?</h2>
                    <p>We’ll use these details for delivery and order updates.</p>
                  </div>
                </div>

                {!user && (
                  <div className="checkout-guest-note">
                    <UserRound size={17} />
                    <p><strong>Checking out as a guest.</strong> You can create an account after placing your order.</p>
                  </div>
                )}

                <div className="form-grid">
                  <label className="field field--full">
                    <span>Full name</span>
                    <input
                      value={address.fullName}
                      onChange={(event) => updateAddress("fullName", event.target.value)}
                      autoComplete="name"
                      placeholder="Fahad Ahmed"
                      className={errors.fullName ? "has-error" : ""}
                    />
                    {errors.fullName && <small className="field-error">{errors.fullName}</small>}
                  </label>
                  <label className="field">
                    <span>Email address</span>
                    <input
                      type="email"
                      value={address.email}
                      onChange={(event) => updateAddress("email", event.target.value)}
                      autoComplete="email"
                      placeholder="you@email.com"
                      className={errors.email ? "has-error" : ""}
                    />
                    {errors.email && <small className="field-error">{errors.email}</small>}
                  </label>
                  <label className="field">
                    <span>Phone number</span>
                    <input
                      type="tel"
                      value={address.phone}
                      onChange={(event) => updateAddress("phone", event.target.value)}
                      autoComplete="tel"
                      placeholder="+92 300 1234567"
                      className={errors.phone ? "has-error" : ""}
                    />
                    {errors.phone && <small className="field-error">{errors.phone}</small>}
                  </label>
                  <label className="field field--full">
                    <span>Street address</span>
                    <input
                      value={address.line1}
                      onChange={(event) => updateAddress("line1", event.target.value)}
                      autoComplete="address-line1"
                      placeholder="House, street, area"
                      className={errors.line1 ? "has-error" : ""}
                    />
                    {errors.line1 && <small className="field-error">{errors.line1}</small>}
                  </label>
                  <label className="field field--full">
                    <span>Apartment, suite, etc. <em>Optional</em></span>
                    <input
                      value={address.line2}
                      onChange={(event) => updateAddress("line2", event.target.value)}
                      autoComplete="address-line2"
                      placeholder="Apartment, floor, landmark"
                    />
                  </label>
                  <label className="field">
                    <span>City</span>
                    <input
                      value={address.city}
                      onChange={(event) => updateAddress("city", event.target.value)}
                      autoComplete="address-level2"
                      placeholder="Lahore"
                      className={errors.city ? "has-error" : ""}
                    />
                    {errors.city && <small className="field-error">{errors.city}</small>}
                  </label>
                  <label className="field">
                    <span>Province</span>
                    <select
                      value={address.province}
                      onChange={(event) => updateAddress("province", event.target.value)}
                      className={errors.province ? "has-error" : ""}
                    >
                      <option value="">Select province</option>
                      <option>Punjab</option>
                      <option>Sindh</option>
                      <option>Khyber Pakhtunkhwa</option>
                      <option>Balochistan</option>
                      <option>Islamabad Capital Territory</option>
                      <option>Gilgit-Baltistan</option>
                      <option>Azad Kashmir</option>
                    </select>
                    {errors.province && <small className="field-error">{errors.province}</small>}
                  </label>
                  <label className="field">
                    <span>Postal code</span>
                    <input
                      value={address.postalCode}
                      onChange={(event) => updateAddress("postalCode", event.target.value)}
                      autoComplete="postal-code"
                      placeholder="54810"
                      className={errors.postalCode ? "has-error" : ""}
                    />
                    {errors.postalCode && <small className="field-error">{errors.postalCode}</small>}
                  </label>
                  <label className="field">
                    <span>Country</span>
                    <input value={address.country} readOnly aria-readonly="true" />
                  </label>
                </div>

                <div className="checkout-actions">
                  <Link to="/cart" className="btn btn--ghost"><ArrowLeft size={15} /> Back to bag</Link>
                  <button type="button" className="btn btn--primary" onClick={continueStep}>
                    Continue to delivery <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="checkout-step-panel">
                <div className="step-heading">
                  <span>02</span>
                  <div>
                    <h2>How soon do you need it?</h2>
                    <p>Choose the pace that suits you. All options are tracked.</p>
                  </div>
                </div>

                <div className="address-preview">
                  <MapPin size={17} />
                  <div>
                    <strong>{address.fullName}</strong>
                    <span>{address.line1}{address.line2 ? `, ${address.line2}` : ""}, {address.city}, {address.province}</span>
                  </div>
                  <button type="button" onClick={() => setStep(1)}>Edit</button>
                </div>

                <div className="shipping-options">
                  {shippingOptions.map((option) => {
                    const Icon = option.icon;
                    const isFree =
                      option.id === "standard" &&
                      (subtotal >= 5000 || appliedCoupon?.type === "shipping");
                    return (
                      <label key={option.id} className={classNames("shipping-option", shippingId === option.id && "is-selected")}>
                        <input
                          type="radio"
                          name="shipping"
                          checked={shippingId === option.id}
                          onChange={() => setShippingId(option.id)}
                        />
                        <span className="radio-custom" aria-hidden="true" />
                        <span className="shipping-option__icon"><Icon size={19} /></span>
                        <span className="shipping-option__copy">
                          <strong>{option.name}</strong>
                          <small>{option.description}</small>
                        </span>
                        <span className="shipping-option__date">
                          {option.days === 0 ? "Today" : orderEstimate(option.days)}
                        </span>
                        <strong className="shipping-option__price">{isFree ? "Free" : formatPrice(option.price)}</strong>
                      </label>
                    );
                  })}
                </div>

                <div className="checkout-perk">
                  <Truck size={18} />
                  <span><strong>Free standard delivery over Rs. 5,000.</strong> We’ll email tracking as soon as it leaves us.</span>
                </div>

                <div className="checkout-actions">
                  <button type="button" className="btn btn--ghost" onClick={goBack}><ArrowLeft size={15} /> Back</button>
                  <button type="button" className="btn btn--primary" onClick={continueStep}>
                    Continue to payment <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="checkout-step-panel">
                <div className="step-heading">
                  <span>03</span>
                  <div>
                    <h2>How would you like to pay?</h2>
                    <p>All transactions are encrypted and securely processed.</p>
                  </div>
                </div>

                <div className="payment-options">
                  {paymentOptions.map((option) => {
                    const Icon = option.icon;
                    return (
                      <label key={option.id} className={classNames("payment-option", payment === option.id && "is-selected")}>
                        <input
                          type="radio"
                          name="payment"
                          checked={payment === option.id}
                          onChange={() => { setPayment(option.id); setErrors({}); }}
                        />
                        <span className="payment-option__icon"><Icon size={20} /></span>
                        <span>
                          <strong>{option.name}</strong>
                          <small>{option.description}</small>
                        </span>
                        <span className="radio-custom" aria-hidden="true" />
                      </label>
                    );
                  })}
                </div>

                {payment === "card" && (
                  <div className="payment-form">
                    <div className="payment-form__head">
                      <span>Card details</span>
                      <span><Lock size={12} /> Encrypted</span>
                    </div>
                    <label className="field field--full">
                      <span>Card number</span>
                      <div className="card-field">
                        <CreditCard size={17} />
                        <input
                          inputMode="numeric"
                          value={card.number}
                          onChange={(event) => {
                            const formatted = event.target.value
                              .replace(/\D/g, "")
                              .slice(0, 16)
                              .replace(/(.{4})/g, "$1 ")
                              .trim();
                            setCard((current) => ({ ...current, number: formatted }));
                          }}
                          placeholder="4242 4242 4242 4242"
                          className={errors.cardNumber ? "has-error" : ""}
                          autoComplete="cc-number"
                        />
                      </div>
                      {errors.cardNumber && <small className="field-error">{errors.cardNumber}</small>}
                    </label>
                    <label className="field field--full">
                      <span>Name on card</span>
                      <input
                        value={card.name}
                        onChange={(event) => setCard((current) => ({ ...current, name: event.target.value }))}
                        placeholder={address.fullName || "Fahad Ahmed"}
                        autoComplete="cc-name"
                        className={errors.cardName ? "has-error" : ""}
                      />
                      {errors.cardName && <small className="field-error">{errors.cardName}</small>}
                    </label>
                    <div className="form-grid form-grid--tight">
                      <label className="field">
                        <span>Expiry</span>
                        <input
                          value={card.expiry}
                          onChange={(event) => setCard((current) => ({ ...current, expiry: event.target.value }))}
                          placeholder="MM / YY"
                          maxLength={7}
                          autoComplete="cc-exp"
                          className={errors.cardExpiry ? "has-error" : ""}
                        />
                        {errors.cardExpiry && <small className="field-error">{errors.cardExpiry}</small>}
                      </label>
                      <label className="field">
                        <span>CVV</span>
                        <input
                          type="password"
                          inputMode="numeric"
                          value={card.cvv}
                          onChange={(event) => setCard((current) => ({ ...current, cvv: event.target.value.replace(/\D/g, "").slice(0, 4) }))}
                          placeholder="123"
                          autoComplete="cc-csc"
                          className={errors.cardCvv ? "has-error" : ""}
                        />
                        {errors.cardCvv && <small className="field-error">{errors.cardCvv}</small>}
                      </label>
                    </div>
                    <p className="payment-form__disclaimer"><Lock size={12} /> This is a demo checkout — no payment will be taken.</p>
                  </div>
                )}

                {payment === "wallet" && (
                  <div className="payment-form">
                    <div className="wallet-switcher">
                      {["JazzCash", "Easypaisa"].map((provider) => (
                        <button
                          key={provider}
                          type="button"
                          className={walletProvider === provider ? "is-active" : ""}
                          onClick={() => setWalletProvider(provider)}
                        >
                          {provider}
                        </button>
                      ))}
                    </div>
                    <label className="field field--full">
                      <span>Mobile wallet number</span>
                      <div className="card-field">
                        <Smartphone size={17} />
                        <input
                          type="tel"
                          value={walletPhone}
                          onChange={(event) => {
                            setWalletPhone(event.target.value);
                            if (errors.walletPhone) setErrors((current) => ({ ...current, walletPhone: "" }));
                          }}
                          placeholder="03XX XXXXXXX"
                          className={errors.walletPhone ? "has-error" : ""}
                        />
                      </div>
                      {errors.walletPhone && <small className="field-error">{errors.walletPhone}</small>}
                    </label>
                    <p className="payment-form__disclaimer">You’ll receive a confirmation request on your phone after placing the order.</p>
                  </div>
                )}

                {payment === "bank" && (
                  <div className="payment-form bank-details">
                    <div className="bank-details__icon"><Building2 size={22} /></div>
                    <div>
                      <strong>Bank transfer details</strong>
                      <p>Place your order, then transfer the total to the account below. Our team will confirm within one working day.</p>
                      <dl>
                        <div><dt>Bank</dt><dd>Meezan Bank</dd></div>
                        <div><dt>Account title</dt><dd>Fahad Shop (Pvt) Ltd</dd></div>
                        <div><dt>Account number</dt><dd>0101 2345 6789 0123</dd></div>
                        <div><dt>Reference</dt><dd>Your order number</dd></div>
                      </dl>
                    </div>
                  </div>
                )}

                {payment === "cod" && (
                  <div className="payment-form cod-note">
                    <Banknote size={22} />
                    <div>
                      <strong>Pay when it arrives</strong>
                      <p>Please have the exact amount ready. Our courier will call before delivery. A small handling fee may apply in some areas.</p>
                    </div>
                  </div>
                )}

                <div className="checkout-actions">
                  <button type="button" className="btn btn--ghost" onClick={goBack}><ArrowLeft size={15} /> Back</button>
                  <button type="button" className="btn btn--primary" onClick={continueStep}>
                    Review your order <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="checkout-step-panel">
                <div className="step-heading">
                  <span>04</span>
                  <div>
                    <h2>Just checking everything’s right.</h2>
                    <p>One last look before we get your order moving.</p>
                  </div>
                </div>

                <div className="review-blocks">
                  <div className="review-block">
                    <div className="review-block__head">
                      <span><MapPin size={15} /> Delivery to</span>
                      <button type="button" onClick={() => setStep(1)}>Edit</button>
                    </div>
                    <strong>{address.fullName}</strong>
                    <p>{address.line1}{address.line2 ? `, ${address.line2}` : ""}<br />{address.city}, {address.province} {address.postalCode}<br />{address.country}</p>
                    <small>{address.email} · {address.phone}</small>
                  </div>
                  <div className="review-block">
                    <div className="review-block__head">
                      <span><Truck size={15} /> Delivery method</span>
                      <button type="button" onClick={() => setStep(2)}>Edit</button>
                    </div>
                    <strong>{shippingOption.name}</strong>
                    <p>{shippingOption.description} · Estimated {estDelivery}</p>
                    <small>{shippingCost === 0 ? "Free" : formatPrice(shippingCost)}</small>
                  </div>
                  <div className="review-block">
                    <div className="review-block__head">
                      <span><CreditCard size={15} /> Payment</span>
                      <button type="button" onClick={() => setStep(3)}>Edit</button>
                    </div>
                    <strong>{paymentLabel}</strong>
                    <p>{payment === "cod" ? "Pay on delivery" : payment === "bank" ? "Bank transfer pending confirmation" : "Secure online payment"}</p>
                    <small>{formatPrice(total)}</small>
                  </div>
                </div>

                <div className="review-items">
                  <h3>Your items</h3>
                  {cartLines.map((line) => (
                    <div key={`${line.productId}-${line.variantId}`} className="review-item-row">
                      <img src={line.product.images[0]} alt="" />
                      <div>
                        <strong>{line.product.name}</strong>
                        <span>{line.variant.label} · Qty {line.quantity}</span>
                      </div>
                      <span>{formatPrice(line.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <label className="terms-check">
                  <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
                  <span className="checkbox-custom" aria-hidden="true" />
                  <span>
                    I agree to the <Link to="/terms" target="_blank">terms of sale</Link> and{" "}
                    <Link to="/privacy" target="_blank">privacy policy</Link>, and confirm my details are correct.
                  </span>
                </label>

                <button
                  type="button"
                  className="btn btn--primary btn--full btn--lg place-order-btn"
                  onClick={placeOrder}
                  disabled={placing}
                >
                  {placing ? "Placing your order…" : <>Place order · {formatPrice(total)} <Lock size={15} /></>}
                </button>
                <p className="place-order-note"><ShieldCheck size={14} /> Secure and encrypted. No card details are stored by Fahad Shop.</p>

                <div className="checkout-actions checkout-actions--simple">
                  <button type="button" className="btn btn--ghost" onClick={goBack}><ArrowLeft size={15} /> Back to payment</button>
                </div>
              </div>
            )}
          </section>

          <div className="checkout-aside">{summary}</div>
        </div>

        <div className="checkout-footer-trust">
          <span><Lock size={18} /><strong>Secure checkout</strong><small>256-bit encryption</small></span>
          <span><ShieldCheck size={18} /><strong>Buyer protection</strong><small>Shop with confidence</small></span>
          <span><Truck size={18} /><strong>Tracked delivery</strong><small>Every step of the way</small></span>
          <span><CheckCircle2 size={18} /><strong>Easy returns</strong><small>7 days, no fuss</small></span>
        </div>
      </div>
    </main>
  );
}
