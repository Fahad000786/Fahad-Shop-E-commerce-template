import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react";
import { useShop } from "../context/ShopContext";
import { classNames } from "../lib/format";
import { apiRegister, apiLogin, ApiError } from "../lib/api";

type Mode = "login" | "register";

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, user, pushToast } = useShop();
  const redirect = searchParams.get("redirect") || "/account";
  const [mode, setMode] = useState<Mode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    terms: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const passwordStrength =
    Number(form.password.length >= 8) +
    Number(/[A-Z]/.test(form.password)) +
    Number(/\d/.test(form.password)) +
    Number(/[^A-Za-z0-9]/.test(form.password));

  const update = (field: keyof typeof form, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: "" }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (mode === "register" && !form.name.trim()) next.name = "Tell us your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email address.";
    if (form.password.length < 6) next.password = "Use at least 6 characters.";
    if (mode === "register" && !form.terms) next.terms = "Please accept the terms to continue.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    const attemptAuth = async () => {
      try {
        if (mode === "register") {
          await apiRegister({
            full_name: form.name,
            email: form.email,
            phone: form.phone,
            password: form.password,
          });
        }
        await apiLogin({ email: form.email, password: form.password });
        // Keep local UI state in sync so the rest of the app keeps working.
        login(form.email, mode === "register" ? form.name : undefined);
        setLoading(false);
        navigate(redirect, { replace: true });
      } catch (err: unknown) {
        // HTTP validation errors (e.g. wrong password, duplicate email) are
        // surfaced to the user. Only network failures fall back to the demo.
        if (err instanceof ApiError) {
          setLoading(false);
          const field =
            err.code === "auth.invalid_credentials" ? "password" : undefined;
          setErrors({
            ...(field ? { [field]: err.message } : {}),
            ...(field ? {} : { _api: err.message }),
          });
          pushToast({ title: err.message, tone: "error" });
          return;
        }
        // Network failure → the backend is unavailable; keep the demo working.
        login(form.email, mode === "register" ? form.name : undefined);
        setLoading(false);
        navigate(redirect, { replace: true });
      }
    };
    attemptAuth();
  };

  const useDemo = () => {
    setMode("login");
    setForm((current) => ({ ...current, email: "demo@fahadshop.pk", password: "demo123" }));
    setErrors({});
    pushToast({
      title: "Demo account ready",
      description: "Press “Sign in” to continue.",
      tone: "info",
    });
  };

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <section className="auth-visual">
          <img src="/images/story-fashion.webp" alt="A considered everyday wardrobe" />
          <div className="auth-visual__shade" />
          <Link to="/" className="auth-logo">fahad<span>.</span>shop</Link>
          <div className="auth-visual__quote">
            <span className="eyebrow eyebrow--light">A place for good things</span>
            <blockquote>“The best things aren’t always the loudest. They’re the ones you reach for every day.”</blockquote>
            <div>
              <span className="auth-visual__avatar">FA</span>
              <span><strong>Fahad Ahmed</strong><small>Founder, Fahad Shop</small></span>
            </div>
          </div>
          <div className="auth-visual__perk">
            <Star size={14} fill="currentColor" />
            <span>Loved by 12,000+ homes across Pakistan</span>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-panel__inner">
            <Link to="/" className="auth-back">← Back to shop</Link>

            {user ? (
              <div className="auth-signed-in">
                <span className="auth-signed-in__icon"><Check size={24} /></span>
                <h1>You’re already signed in.</h1>
                <p>Hello again, {user.name.split(" ")[0]}. Ready to pick up where you left off?</p>
                <Link to="/account" className="btn btn--primary btn--full">Go to my account <ArrowRight size={16} /></Link>
                <Link to="/shop" className="btn btn--ghost btn--full">Continue shopping</Link>
              </div>
            ) : (
              <>
                <div className="auth-heading">
                  <span className="eyebrow">{mode === "login" ? "Welcome back" : "A good place to start"}</span>
                  <h1>{mode === "login" ? "Sign in." : "Create your account."}</h1>
                  <p>
                    {mode === "login"
                      ? "Your saved pieces and order updates are waiting."
                      : "Save your favourites, track orders and check out faster."}
                  </p>
                </div>

                <div className="auth-tabs" role="tablist" aria-label="Account options">
                  <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "is-active" : ""} onClick={() => { setMode("login"); setErrors({}); }}>
                    Sign in
                  </button>
                  <button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "is-active" : ""} onClick={() => { setMode("register"); setErrors({}); }}>
                    Create account
                  </button>
                </div>

                <button type="button" className="google-button" onClick={() => pushToast({ title: "Google sign-in is not connected in this demo", description: "Use the demo account below instead.", tone: "info" })}>
                  <span className="google-button__mark">G</span> Continue with Google
                </button>

                <div className="auth-divider"><span>or with email</span></div>

                <form className="auth-form" onSubmit={submit} noValidate>
                  {mode === "register" && (
                    <label className="field field--full">
                      <span>Full name</span>
                      <div className="auth-input">
                        <UserRound size={16} />
                        <input value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="Fahad Ahmed" autoComplete="name" className={errors.name ? "has-error" : ""} />
                      </div>
                      {errors.name && <small className="field-error">{errors.name}</small>}
                    </label>
                  )}

                  <label className="field field--full">
                    <span>Email address</span>
                    <div className="auth-input">
                      <Mail size={16} />
                      <input type="email" value={form.email} onChange={(event) => update("email", event.target.value)} placeholder="you@email.com" autoComplete="email" className={errors.email ? "has-error" : ""} />
                    </div>
                    {errors.email && <small className="field-error">{errors.email}</small>}
                  </label>

                  {mode === "register" && (
                    <label className="field field--full">
                      <span>Phone number <em>Optional</em></span>
                      <div className="auth-input">
                        <Phone size={16} />
                        <input type="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="+92 300 1234567" autoComplete="tel" />
                      </div>
                    </label>
                  )}

                  <label className="field field--full">
                    <span className="field__split">
                      Password
                      {mode === "login" && <button type="button" onClick={() => pushToast({ title: "Password reset is disabled in this demo", tone: "info" })}>Forgot password?</button>}
                    </span>
                    <div className="auth-input">
                      <Lock size={16} />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={(event) => update("password", event.target.value)}
                        placeholder="At least 6 characters"
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        className={errors.password ? "has-error" : ""}
                      />
                      <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"}>
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {errors.password && <small className="field-error">{errors.password}</small>}
                  </label>

                  {mode === "register" && form.password && (
                    <div className="password-strength">
                      <div>
                        {[1, 2, 3, 4].map((level) => (
                          <span key={level} className={passwordStrength >= level ? "is-active" : ""} />
                        ))}
                      </div>
                      <small>{passwordStrength >= 4 ? "Strong password" : passwordStrength >= 2 ? "Getting there" : "Keep going"}</small>
                    </div>
                  )}

                  {mode === "register" && (
                    <label className="terms-check">
                      <input type="checkbox" checked={form.terms} onChange={(event) => update("terms", event.target.checked)} />
                      <span className="checkbox-custom" aria-hidden="true" />
                      <span>I agree to the <Link to="/terms" target="_blank">terms</Link> and <Link to="/privacy" target="_blank">privacy policy</Link>.</span>
                    </label>
                  )}
                  {errors.terms && <small className="field-error">{errors.terms}</small>}

                  <button type="submit" className="btn btn--primary btn--full btn--lg" disabled={loading}>
                    {loading ? "One moment…" : mode === "login" ? <>Sign in <ArrowRight size={16} /></> : <>Create my account <ArrowRight size={16} /></>}
                  </button>
                </form>

                <button type="button" className="demo-account" onClick={useDemo}>
                  <Sparkles size={16} />
                  <span><strong>Just looking?</strong> Use the demo account</span>
                  <ChevronRight />
                </button>

                <p className="auth-security"><ShieldCheck size={13} /> Your details are safe with us. We never share your information.</p>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function ChevronRight() {
  return <ArrowRight size={14} />;
}
