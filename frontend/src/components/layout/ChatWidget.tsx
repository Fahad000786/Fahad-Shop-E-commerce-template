import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Package,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import type { Order, Product } from "../../types";
import { useShop } from "../../context/ShopContext";
import { formatPrice } from "../../lib/format";
import { products, searchProducts } from "../../data/products";

interface ChatMessage {
  id: number;
  role: "bot" | "user";
  text: string;
  products?: Product[];
  order?: Order;
  quickReplies?: string[];
}

interface BuiltReply {
  text: string;
  products?: Product[];
  order?: Order;
  quickReplies?: string[];
}

const initialQuickReplies = [
  "Find a gift",
  "Track my order",
  "Shipping & returns",
  "Best headphones",
];

let messageId = 1;
const makeMessage = (role: ChatMessage["role"], reply: BuiltReply): ChatMessage => ({
  id: messageId++,
  role,
  ...reply,
});

export function ChatWidget() {
  const { user, orders, addToCart, pushToast } = useShop();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    makeMessage("bot", {
      text: "Hi, I’m Fahad Assistant. I can help you find something good, track an order, or answer a delivery question. What are you looking for?",
      quickReplies: initialQuickReplies,
    }),
  ]);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setSeen(true);
      window.setTimeout(() => inputRef.current?.focus(), 150);
    }
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const buildReply = (raw: string): BuiltReply => {
    const text = raw.toLowerCase();
    const userOrders = user
      ? orders.filter((order) => order.email.toLowerCase() === user.email.toLowerCase())
      : [];
    const latestOrder = userOrders[0];

    if (/^(hi|hey|hello|salaam|assalam)/i.test(text)) {
      return {
        text: "Hello! I’m here to help. You can ask me for product ideas, delivery times, order updates or our return policy.",
        quickReplies: initialQuickReplies,
      };
    }

    if (/track|where.*order|order.*status|parcel|delivery status/.test(text)) {
      if (!user) {
        return {
          text: "I can check that for you in a moment — you’ll just need to sign in first so I only show your orders. Your order updates live in Account → Orders.",
          quickReplies: ["Sign in", "What are your delivery times?"],
        };
      }
      if (!latestOrder) {
        return {
          text: "I can’t see any orders on this account yet. Once you place an order, I can share its status and tracking here.",
          quickReplies: ["Browse new arrivals", "Shipping & returns"],
        };
      }
      return {
        text: `Your latest order is ${latestOrder.number}. It’s currently ${latestOrder.status.toLowerCase()}${
          latestOrder.trackingNumber ? ` with ${latestOrder.courier}` : ""
        }. Here’s the latest:`,
        order: latestOrder,
        quickReplies: ["What are your delivery times?", "I need help with this order"],
      };
    }

    if (/return|refund|exchange/.test(text)) {
      return {
        text: "We accept returns within 7 days of delivery. Items should be unused and in their original packaging. Start a return from Account → Orders, or email hello@fahadshop.pk and we’ll guide you through it. Refunds are issued to the original payment method within 5–7 working days.",
        quickReplies: ["Start a return", "Contact support"],
      };
    }

    if (/shipping|delivery|deliver|how long|when.*arrive/.test(text)) {
      return {
        text: "Standard delivery is 3–5 working days and free over Rs. 5,000 (otherwise Rs. 250). Express is 1–2 working days for Rs. 450, and same-day is available in Lahore, Karachi and Islamabad for Rs. 900 when ordered before 12pm.",
        quickReplies: ["Track my order", "What payment methods do you accept?"],
      };
    }

    if (/payment|pay|jazzcash|easypaisa|cod|cash on delivery|card/.test(text)) {
      return {
        text: "You can pay by debit or credit card, JazzCash, Easypaisa, bank transfer or cash on delivery. Card details are handled by our payment provider — we never store them. Cash on delivery is available across Pakistan.",
        quickReplies: ["Is cash on delivery available?", "Browse bestsellers"],
      };
    }

    if (/coupon|discount|promo|code|offer/.test(text)) {
      return {
        text: "Try FAHAD10 for 10% off orders over Rs. 5,000, or FREESHIP for free standard delivery. You can add a code in your bag before checkout.",
        quickReplies: ["Shop the offers", "Show me bestsellers"],
      };
    }

    if (/human|support|agent|help me|complain/.test(text)) {
      return {
        text: "Of course. Our care team is available Monday–Saturday, 9am–7pm PKT. Email hello@fahadshop.pk or call +92 300 123 4567, and we’ll get back to you within one working day.",
        quickReplies: ["Shipping & returns", "Track my order"],
      };
    }

    if (/sign in|log in|login/.test(text)) {
      return {
        text: "You can sign in from the account icon in the header. For a quick demo, use demo@fahadshop.pk with any password.",
        quickReplies: ["Browse products"],
      };
    }

    if (/thank|thanks|great|nice/.test(text)) {
      return {
        text: "You’re very welcome. I’m here if anything else comes up.",
        quickReplies: ["Find a gift", "Browse new arrivals"],
      };
    }

    if (/gift|present|birthday|housewarming/.test(text)) {
      const gifts = products
        .filter((product) => product.price <= 16000 && product.rating >= 4.6)
        .slice(0, 3);
      return {
        text: "Here are three thoughtful picks that feel a little special — all under Rs. 16,000. Would you like me to narrow them by budget or the person’s interests?",
        products: gifts,
        quickReplies: ["Under Rs. 5,000", "For a new home", "For a tech lover"],
      };
    }

    const budgetMatch = text.match(/(?:under|below|less than|upto|up to)\s*(?:rs\.?\s*)?([\d,]+)/);
    if (budgetMatch) {
      const budget = Number(budgetMatch[1].replace(/,/g, ""));
      const matches = products.filter((product) => product.price <= budget).slice(0, 4);
      return {
        text: matches.length
          ? `Here are some finds under Rs. ${budget.toLocaleString("en-PK")}. Prices and stock are live, so you can add one straight to your bag.`
          : `I couldn’t find anything under Rs. ${budget.toLocaleString("en-PK")} right now. Try a slightly higher budget — our accessories and beauty picks start at Rs. 4,999.`,
        products: matches,
        quickReplies: matches.length ? ["Show me more", "What’s new?"] : ["Browse accessories", "Show bestsellers"],
      };
    }

    const categoryHints: Array<{ pattern: RegExp; category: Product["category"] }> = [
      { pattern: /headphone|audio|speaker|sound|music/, category: "tech" },
      { pattern: /home|lamp|chair|vase|coffee|interior|room/, category: "home" },
      { pattern: /beauty|skin|serum|perfume|fragrance|care/, category: "beauty" },
      { pattern: /bag|backpack|sunglass|weekender|carry/, category: "accessories" },
      { pattern: /shoe|sneaker|jacket|tee|shirt|wear|style|fashion/, category: "style" },
    ];

    const hinted = categoryHints.find((hint) => hint.pattern.test(text));
    if (hinted) {
      const matches = products
        .filter((product) => product.category === hinted.category)
        .slice(0, 3);
      return {
        text: `A few favourites from ${hinted.category === "tech" ? "tech & audio" : hinted.category}:`,
        products: matches,
        quickReplies: ["Compare these", "Show me something under Rs. 10,000"],
      };
    }

    const matches = searchProducts(raw).slice(0, 3);
    if (matches.length) {
      return {
        text: `I found ${matches.length === 1 ? "this" : "these"} for “${raw}”. Would you like a closer look?`,
        products: matches,
        quickReplies: ["Show me more", "What’s popular right now?"],
      };
    }

    if (/new|latest|trending|popular|bestseller/.test(text)) {
      const picks = products.filter((product) => product.isNew || product.badge === "Bestseller").slice(0, 3);
      return {
        text: "These are moving fast this week — new in and customer favourites. I can help you compare any of them.",
        products: picks,
        quickReplies: ["Find a gift", "Under Rs. 10,000"],
      };
    }

    return {
      text: "I can help with product ideas, order tracking, delivery, returns and payments. Tell me what you’re looking for — or choose one of these to get started.",
      quickReplies: initialQuickReplies,
    };
  };

  const sendMessage = (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;

    if (/^sign in$/i.test(text)) {
      setOpen(false);
      navigate("/login?redirect=/account");
      return;
    }

    const userMessage = makeMessage("user", { text });
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setTyping(true);

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const reply = makeMessage("bot", buildReply(text));
      setMessages((current) => [...current, reply]);
      setTyping(false);
    }, 680);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleProductAdd = (product: Product) => {
    const variant = product.variants.find((item) => item.stock > 0);
    if (!variant) return;
    const added = addToCart(product.id, variant.id, 1, false);
    if (added) {
      pushToast({
        title: "Added to your bag",
        description: `${product.name} · ${variant.label}`,
        tone: "success",
      });
      setMessages((current) => [
        ...current,
        makeMessage("bot", {
          text: `Done — ${product.name} (${variant.label}) is in your bag. Anything else I can help with?`,
          quickReplies: ["View my bag", "Find a gift", "Track my order"],
        }),
      ]);
    }
  };

  const onMessageClick = (text: string) => {
    if (text === "View my bag") {
      setOpen(false);
      navigate("/cart");
      return;
    }
    if (text === "Shop the offers") {
      setOpen(false);
      navigate("/shop?deals=1");
      return;
    }
    if (text === "Browse new arrivals") {
      setOpen(false);
      navigate("/shop?sort=new");
      return;
    }
    if (text === "Start a return" || text === "Contact support" || text === "I need help with this order") {
      setOpen(false);
      navigate("/contact");
      return;
    }
    if (text === "Track my order") {
      navigate("/track");
      setOpen(false);
      return;
    }
    sendMessage(text);
  };

  return (
    <>
      <button
        type="button"
        className={`chat-launcher ${open ? "is-open" : ""}`}
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? "Close Fahad Assistant" : "Open Fahad Assistant"}
        aria-expanded={open}
      >
        {open ? <X size={21} /> : <Sparkles size={21} />}
        <span>{open ? "Close" : "Ask Fahad"}</span>
        {!seen && !open && <i className="chat-launcher__dot" aria-label="New assistant available" />}
      </button>

      {open && (
        <section className="chat-panel" aria-label="Fahad Assistant chat">
          <header className="chat-panel__header">
            <div className="chat-panel__identity">
              <span className="chat-panel__avatar"><Sparkles size={18} /></span>
              <div>
                <strong>Fahad Assistant</strong>
                <span><i /> Online · here to help</span>
              </div>
            </div>
            <div className="chat-panel__header-actions">
              <button
                type="button"
                className="icon-btn icon-btn--small"
                aria-label="Clear conversation"
                title="Clear conversation"
                onClick={() =>
                  setMessages([
                    makeMessage("bot", {
                      text: "Fresh start. What can I help you find?",
                      quickReplies: initialQuickReplies,
                    }),
                  ])
                }
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn--small"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
              >
                <X size={17} />
              </button>
            </div>
          </header>

          <div className="chat-panel__messages" ref={listRef} aria-live="polite">
            <div className="chat-date">Today</div>
            {messages.map((message) => (
              <div key={message.id} className={`chat-message chat-message--${message.role}`}>
                {message.role === "bot" && (
                  <span className="chat-message__avatar"><Sparkles size={13} /></span>
                )}
                <div className="chat-message__content">
                  <div className="chat-bubble">
                    <p>{message.text}</p>
                    {message.order && (
                      <Link to={`/track?order=${message.order.number}`} className="chat-order" onClick={() => setOpen(false)}>
                        <span className="chat-order__top">
                          <Package size={15} />
                          <strong>{message.order.number}</strong>
                          <em>{message.order.status}</em>
                        </span>
                        <span className="chat-order__rows">
                          <span>{message.order.items.length} item{message.order.items.length > 1 ? "s" : ""}</span>
                          <span>{formatPrice(message.order.total)}</span>
                        </span>
                        <span className="chat-order__link">Track this order <ArrowRight size={13} /></span>
                      </Link>
                    )}
                    {message.products && message.products.length > 0 && (
                      <div className="chat-products">
                        {message.products.map((product) => {
                          const variant = product.variants.find((item) => item.stock > 0);
                          return (
                            <div className="chat-product" key={product.id}>
                              <Link
                                to={`/product/${product.slug}`}
                                onClick={() => setOpen(false)}
                                className="chat-product__image"
                              >
                                <img src={product.images[0]} alt="" />
                              </Link>
                              <div className="chat-product__copy">
                                <Link to={`/product/${product.slug}`} onClick={() => setOpen(false)}>
                                  {product.name}
                                </Link>
                                <span>{formatPrice(product.price)}</span>
                              </div>
                              {variant && (
                                <button
                                  type="button"
                                  onClick={() => handleProductAdd(product)}
                                  aria-label={`Add ${product.name} to bag`}
                                >
                                  <ShoppingBag size={14} />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {message.quickReplies && (
                    <div className="chat-quick-replies">
                      {message.quickReplies.map((reply) => (
                        <button key={reply} type="button" onClick={() => onMessageClick(reply)}>
                          {reply}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="chat-message chat-message--bot">
                <span className="chat-message__avatar"><Sparkles size={13} /></span>
                <div className="chat-bubble chat-bubble--typing" aria-label="Fahad Assistant is typing">
                  <span /><span /><span />
                </div>
              </div>
            )}
          </div>

          <form className="chat-composer" onSubmit={onSubmit}>
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about a product or order…"
              aria-label="Message Fahad Assistant"
              disabled={typing}
            />
            <button type="submit" disabled={!input.trim() || typing} aria-label="Send message">
              <Send size={16} />
            </button>
          </form>
          <div className="chat-panel__footer">
            <span><Sparkles size={11} /> AI assistant demo · grounded in our catalogue</span>
            <span><CheckCircle2 size={11} /> We never share your data</span>
          </div>
        </section>
      )}
    </>
  );
}
