import type { Category, Product } from "../types";

export const categories: Category[] = [
  {
    id: "tech",
    name: "Tech & audio",
    shortName: "Tech",
    description: "Sound, screens and smart everyday tools.",
    image: "/images/p-headphones.webp",
  },
  {
    id: "style",
    name: "Style",
    shortName: "Style",
    description: "Wardrobe staples made to be lived in.",
    image: "/images/p-sneakers.webp",
  },
  {
    id: "home",
    name: "Home & living",
    shortName: "Home",
    description: "Small upgrades that change the feel of a room.",
    image: "/images/p-chair.webp",
  },
  {
    id: "beauty",
    name: "Beauty & care",
    shortName: "Beauty",
    description: "Considered formulas for an everyday ritual.",
    image: "/images/p-serum.webp",
  },
  {
    id: "accessories",
    name: "Bags & accessories",
    shortName: "Accessories",
    description: "Carry essentials, finished with intention.",
    image: "/images/p-backpack.webp",
  },
];

export const products: Product[] = [
  {
    id: "aurora-anc-headphones",
    slug: "aurora-anc-headphones",
    name: "Aurora ANC Headphones",
    brand: "Aurel",
    category: "tech",
    price: 18999,
    compareAt: 24999,
    rating: 4.8,
    reviewCount: 126,
    images: ["/images/p-headphones.webp", "/images/p-headphones-2.webp"],
    description:
      "A quiet place, wherever you are. Aurora pairs adaptive noise cancellation with a warm, detailed sound signature and a 40-hour battery that keeps up with long days.",
    details: [
      "Adaptive noise cancellation with transparency mode",
      "40 hours playback, 5-minute quick charge",
      "Memory-foam cups wrapped in soft vegan leather",
      "Multipoint Bluetooth 5.3 connection",
    ],
    specs: {
      Battery: "40 hours (ANC on)",
      Connectivity: "Bluetooth 5.3",
      Weight: "246 g",
      Includes: "Travel case, USB-C cable, audio cable",
    },
    variants: [
      { id: "aurora-midnight", label: "Midnight", price: 18999, stock: 14 },
      { id: "aurora-fog", label: "Fog", price: 18999, stock: 6 },
      { id: "aurora-clay", label: "Clay", price: 18999, stock: 2 },
    ],
    badge: "Bestseller",
  },
  {
    id: "orbit-s2-smartwatch",
    slug: "orbit-s2-smartwatch",
    name: "Orbit S2 Smartwatch",
    brand: "Nomad",
    category: "tech",
    price: 14500,
    compareAt: 17900,
    rating: 4.6,
    reviewCount: 84,
    images: ["/images/p-watch.webp", "/images/p-watch-2.webp"],
    description:
      "The essentials, on your wrist. Orbit tracks movement, sleep and recovery with a crisp always-on display and a battery that makes it through the week.",
    details: [
      "1.4-inch always-on AMOLED display",
      "Heart rate, sleep and SpO₂ tracking",
      "Up to 9 days battery life",
      "5 ATM water resistance",
    ],
    specs: {
      Display: "1.4\" AMOLED",
      Battery: "Up to 9 days",
      Compatibility: "iOS 15+ / Android 10+",
      WaterRating: "5 ATM",
    },
    variants: [
      { id: "orbit-graphite", label: "Graphite · 42mm", price: 14500, stock: 18 },
      { id: "orbit-sand", label: "Sand · 42mm", price: 14500, stock: 9 },
      { id: "orbit-silver", label: "Silver · 46mm", price: 15900, stock: 4 },
    ],
    badge: "Editor's pick",
  },
  {
    id: "beam-mini-speaker",
    slug: "beam-mini-speaker",
    name: "Beam Mini Speaker",
    brand: "Aurel",
    category: "tech",
    price: 6499,
    compareAt: 7999,
    rating: 4.7,
    reviewCount: 211,
    images: ["/images/p-speaker.webp", "/images/p-speaker-2.webp"],
    description:
      "A pocket-sized speaker with a surprisingly full voice. Beam is wrapped in a durable woven shell and ready for the balcony, the park or the shower.",
    details: [
      "360° sound with passive bass radiator",
      "16-hour battery life",
      "IP67 dust and water resistance",
      "Pair two speakers for stereo",
    ],
    specs: {
      Battery: "16 hours",
      Waterproof: "IP67",
      Power: "10 W",
      Weight: "310 g",
    },
    variants: [
      { id: "beam-moss", label: "Moss", price: 6499, stock: 23 },
      { id: "beam-coral", label: "Coral", price: 6499, stock: 11 },
      { id: "beam-ink", label: "Ink", price: 6499, stock: 8 },
    ],
    badge: "Bestseller",
  },
  {
    id: "tactile-75-keyboard",
    slug: "tactile-75-keyboard",
    name: "Tactile 75 Keyboard",
    brand: "Kanso",
    category: "tech",
    price: 12999,
    rating: 4.9,
    reviewCount: 63,
    images: ["/images/p-keyboard.webp", "/images/p-keyboard-2.webp"],
    description:
      "A compact 75% board tuned for the long run. Gasket-mounted, hot-swappable and softly backlit, Tactile makes every keystroke feel deliberate.",
    details: [
      "Gasket-mounted aluminium frame",
      "Hot-swappable tactile switches",
      "Bluetooth, 2.4 GHz and USB-C",
      "Mac and Windows keycaps included",
    ],
    specs: {
      Layout: "75% / 82 keys",
      Switches: "Tactile, hot-swappable",
      Connectivity: "BT 5.1, 2.4 GHz, USB-C",
      Battery: "4000 mAh",
    },
    variants: [
      { id: "tactile-warm", label: "Warm white", price: 12999, stock: 7 },
      { id: "tactile-charcoal", label: "Charcoal", price: 12999, stock: 12 },
    ],
    badge: "New",
    isNew: true,
  },
  {
    id: "glide-wireless-mouse",
    slug: "glide-wireless-mouse",
    name: "Glide Wireless Mouse",
    brand: "Kanso",
    category: "tech",
    price: 4999,
    compareAt: 6500,
    rating: 4.5,
    reviewCount: 147,
    images: ["/images/p-mouse.webp", "/images/p-mouse-2.webp"],
    description:
      "Sculpted for calm, precise work. Glide has a near-silent click, smooth magnetic scrolling and a battery that asks very little of you.",
    details: [
      "Near-silent switches",
      "Magnetic scroll wheel",
      "Connects to three devices",
      "Up to 70 days per charge",
    ],
    specs: {
      Sensor: "8000 DPI",
      Battery: "70 days",
      Connectivity: "Bluetooth / 2.4 GHz",
      Weight: "99 g",
    },
    variants: [
      { id: "glide-stone", label: "Stone", price: 4999, stock: 31 },
      { id: "glide-black", label: "Black", price: 4999, stock: 16 },
    ],
  },
  {
    id: "lumen-x100-camera",
    slug: "lumen-x100-camera",
    name: "Lumen X100 Camera",
    brand: "Lumen",
    category: "tech",
    price: 89500,
    rating: 4.9,
    reviewCount: 38,
    images: ["/images/p-camera.webp", "/images/p-camera-2.webp"],
    description:
      "A small camera for people who care how pictures feel. The X100 combines a 26MP sensor with tactile dials and colour science that needs almost no editing.",
    details: [
      "26.1 MP APS-C sensor",
      "Fixed 23mm f/2 lens",
      "6 film simulation profiles",
      "4K video at 30 fps",
    ],
    specs: {
      Sensor: "26.1 MP APS-C",
      Lens: "23mm f/2",
      Viewfinder: "Hybrid OLED",
      Weight: "521 g",
    },
    variants: [
      { id: "lumen-black", label: "Black", price: 89500, stock: 3 },
      { id: "lumen-silver", label: "Silver", price: 92500, stock: 2 },
    ],
    badge: "Limited",
  },
  {
    id: "stride-runner",
    slug: "stride-runner",
    name: "Stride Everyday Runner",
    brand: "Stride",
    category: "style",
    price: 11500,
    rating: 4.7,
    reviewCount: 173,
    images: ["/images/p-sneakers.webp", "/images/p-sneakers-2.webp"],
    description:
      "A light, springy everyday trainer built for city miles. The breathable knit upper and cushioned sole make the walk to everything a little easier.",
    details: [
      "Responsive foam midsole",
      "Breathable recycled knit upper",
      "Rubber traction zones",
      "Removable cushioned insole",
    ],
    specs: {
      Upper: "Recycled knit",
      Sole: "EVA foam + rubber",
      Fit: "True to size",
      Care: "Spot clean",
    },
    variants: [
      { id: "stride-40", label: "EU 40", price: 11500, stock: 8 },
      { id: "stride-41", label: "EU 41", price: 11500, stock: 12 },
      { id: "stride-42", label: "EU 42", price: 11500, stock: 16 },
      { id: "stride-43", label: "EU 43", price: 11500, stock: 5 },
      { id: "stride-44", label: "EU 44", price: 11500, stock: 0 },
    ],
    badge: "Bestseller",
  },
  {
    id: "slate-heavyweight-tee",
    slug: "slate-heavyweight-tee",
    name: "Slate Heavyweight Tee",
    brand: "Slate",
    category: "style",
    price: 3499,
    compareAt: 4200,
    rating: 4.6,
    reviewCount: 96,
    images: ["/images/p-tee.webp", "/images/p-tee-2.webp"],
    description:
      "A substantial everyday tee with a clean drape and a collar that keeps its shape. Cut slightly roomy through the body, easy to layer or wear alone.",
    details: [
      "260 gsm combed cotton",
      "Boxy, relaxed fit",
      "Reinforced ribbed collar",
      "Pre-shrunk and garment washed",
    ],
    specs: {
      Material: "100% cotton",
      Weight: "260 gsm",
      Fit: "Relaxed",
      Care: "Machine wash cold",
    },
    variants: [
      { id: "slate-s", label: "Bone · S", price: 3499, stock: 10 },
      { id: "slate-m", label: "Bone · M", price: 3499, stock: 19 },
      { id: "slate-l", label: "Bone · L", price: 3499, stock: 15 },
      { id: "slate-xl", label: "Bone · XL", price: 3499, stock: 4 },
    ],
    isNew: true,
  },
  {
    id: "field-utility-jacket",
    slug: "field-utility-jacket",
    name: "Field Utility Jacket",
    brand: "Northline",
    category: "style",
    price: 14999,
    compareAt: 18999,
    rating: 4.8,
    reviewCount: 71,
    images: ["/images/p-jacket.webp", "/images/p-jacket-2.webp"],
    description:
      "Built for in-between weather. A softly structured cotton shell, generous pockets and a corduroy collar that gets better with age.",
    details: [
      "Midweight cotton twill",
      "Four front pockets",
      "Corduroy collar and cuffs",
      "Relaxed layering fit",
    ],
    specs: {
      Material: "98% cotton, 2% elastane",
      Fit: "Relaxed",
      Season: "Spring / autumn",
      Care: "Cold wash, line dry",
    },
    variants: [
      { id: "field-s", label: "Olive · S", price: 14999, stock: 6 },
      { id: "field-m", label: "Olive · M", price: 14999, stock: 11 },
      { id: "field-l", label: "Olive · L", price: 14999, stock: 9 },
      { id: "field-xl", label: "Olive · XL", price: 14999, stock: 3 },
    ],
    badge: "Editor's pick",
  },
  {
    id: "canvas-weekender",
    slug: "canvas-weekender",
    name: "Canvas Weekender",
    brand: "Roam",
    category: "accessories",
    price: 8999,
    rating: 4.7,
    reviewCount: 58,
    images: ["/images/p-bag.webp", "/images/p-bag-2.webp"],
    description:
      "The bag for a night or two away. Washed canvas, leather handles and a wide zip opening that makes packing feel less like a puzzle.",
    details: [
      "Waxed cotton canvas body",
      "Full-grain leather handles",
      "Separate shoe compartment",
      "Fits under most cabin seats",
    ],
    specs: {
      Capacity: "38 L",
      Material: "Waxed canvas / leather",
      Dimensions: "52 × 28 × 26 cm",
      Includes: "Detachable shoulder strap",
    },
    variants: [
      { id: "weekender-tan", label: "Tan", price: 8999, stock: 7 },
      { id: "weekender-black", label: "Black", price: 8999, stock: 9 },
    ],
    isNew: true,
  },
  {
    id: "atlas-daypack",
    slug: "atlas-daypack",
    name: "Atlas Daypack 22L",
    brand: "Roam",
    category: "accessories",
    price: 7499,
    rating: 4.8,
    reviewCount: 142,
    images: ["/images/p-backpack.webp", "/images/p-backpack-2.webp"],
    description:
      "A considered daily carry. Atlas keeps your laptop, bottle and the small things organised without feeling over-engineered.",
    details: [
      "Padded 16-inch laptop sleeve",
      "Water-resistant recycled shell",
      "Hidden side pocket",
      "Breathable padded back panel",
    ],
    specs: {
      Capacity: "22 L",
      Laptop: "Up to 16 inch",
      Material: "Recycled polyester",
      Weight: "740 g",
    },
    variants: [
      { id: "atlas-olive", label: "Olive", price: 7499, stock: 14 },
      { id: "atlas-charcoal", label: "Charcoal", price: 7499, stock: 22 },
      { id: "atlas-sand", label: "Sand", price: 7499, stock: 3 },
    ],
    badge: "Bestseller",
  },
  {
    id: "aero-sunglasses",
    slug: "aero-sunglasses",
    name: "Aero Sunglasses",
    brand: "Sunday",
    category: "accessories",
    price: 5499,
    compareAt: 7500,
    rating: 4.5,
    reviewCount: 44,
    images: ["/images/p-sunglasses.webp", "/images/p-sunglasses-2.webp"],
    description:
      "A lighter take on a classic shape. Aero uses hand-polished acetate and glare-cutting lenses in a frame that suits almost everyone.",
    details: [
      "UV400 polarised lenses",
      "Hand-polished acetate frame",
      "Spring-hinge temples",
      "Protective case included",
    ],
    specs: {
      Lens: "Polarised UV400",
      Frame: "Acetate",
      Width: "142 mm",
      Includes: "Hard case + cloth",
    },
    variants: [
      { id: "aero-tortoise", label: "Tortoise", price: 5499, stock: 8 },
      { id: "aero-black", label: "Black", price: 5499, stock: 12 },
    ],
  },
  {
    id: "cove-lounge-chair",
    slug: "cove-lounge-chair",
    name: "Cove Lounge Chair",
    brand: "Form & Field",
    category: "home",
    price: 32999,
    rating: 4.9,
    reviewCount: 27,
    images: ["/images/p-chair.webp", "/images/p-chair-2.webp"],
    description:
      "A low, generous seat with a gently curved back. Cove is made for slow Sunday mornings and that corner of the room you keep coming back to.",
    details: [
      "Solid beech frame",
      "High-resilience foam cushions",
      "Textured woven upholstery",
      "Easy two-part assembly",
    ],
    specs: {
      Dimensions: "76 × 82 × 80 cm",
      Material: "Beech / woven fabric",
      Assembly: "10 minutes",
      Care: "Vacuum upholstery",
    },
    variants: [
      { id: "cove-oat", label: "Oat", price: 32999, stock: 4 },
      { id: "cove-charcoal", label: "Charcoal", price: 32999, stock: 2 },
    ],
    badge: "Editor's pick",
  },
  {
    id: "halo-table-lamp",
    slug: "halo-table-lamp",
    name: "Halo Table Lamp",
    brand: "Form & Field",
    category: "home",
    price: 8999,
    compareAt: 11000,
    rating: 4.7,
    reviewCount: 69,
    images: ["/images/p-lamp.webp", "/images/p-lamp-2.webp"],
    description:
      "Warm, diffused light in a quiet silhouette. Halo has three brightness levels and a touch dimmer that makes winding down a little easier.",
    details: [
      "Warm 2700K LED light",
      "Three-step touch dimmer",
      "Powder-coated steel shade",
      "USB-C rechargeable",
    ],
    specs: {
      Height: "38 cm",
      Light: "2700K warm white",
      Battery: "12 hours",
      Material: "Powder-coated steel",
    },
    variants: [
      { id: "halo-ivory", label: "Ivory", price: 8999, stock: 11 },
      { id: "halo-forest", label: "Forest", price: 8999, stock: 6 },
    ],
    isNew: true,
  },
  {
    id: "terra-ceramic-vase",
    slug: "terra-ceramic-vase",
    name: "Terra Ceramic Vase",
    brand: "Clay Co.",
    category: "home",
    price: 4299,
    rating: 4.6,
    reviewCount: 33,
    images: ["/images/p-vase.webp"],
    description:
      "Hand-thrown and softly speckled, Terra looks just as good holding stems as it does standing on its own. Every piece has its own small variations.",
    details: [
      "Hand-thrown stoneware",
      "Reactive matte glaze",
      "Water-tight interior",
      "Made in small batches",
    ],
    specs: {
      Height: "26 cm",
      Material: "Stoneware",
      Finish: "Matte reactive glaze",
      Care: "Hand wash",
    },
    variants: [
      { id: "terra-chalk", label: "Chalk", price: 4299, stock: 13 },
      { id: "terra-clay", label: "Terracotta", price: 4299, stock: 7 },
    ],
    isNew: true,
  },
  {
    id: "brew-pour-over-set",
    slug: "brew-pour-over-set",
    name: "Brew Pour-over Set",
    brand: "Still",
    category: "home",
    price: 6999,
    rating: 4.8,
    reviewCount: 52,
    images: ["/images/p-coffee.webp"],
    description:
      "A simple, beautiful way to start the day. The Brew set includes a glass carafe, ceramic dripper and reusable stainless filter — no paper needed.",
    details: [
      "Borosilicate glass carafe",
      "Glazed ceramic dripper",
      "Reusable stainless steel filter",
      "Brews up to 600 ml",
    ],
    specs: {
      Capacity: "600 ml",
      Material: "Glass / ceramic / steel",
      Includes: "Carafe, dripper, filter",
      Care: "Dishwasher safe",
    },
    variants: [
      { id: "brew-white", label: "Chalk", price: 6999, stock: 17 },
      { id: "brew-sand", label: "Sand", price: 6999, stock: 8 },
    ],
  },
  {
    id: "no-08-eau-de-parfum",
    slug: "no-08-eau-de-parfum",
    name: "No. 08 Eau de Parfum",
    brand: "Atelier No. 8",
    category: "beauty",
    price: 15999,
    rating: 4.9,
    reviewCount: 88,
    images: ["/images/p-perfume.webp", "/images/p-perfume-2.webp"],
    description:
      "A warm, skin-close scent built around cedar, iris and a trace of amber. Quiet at first, memorable by the end of the day.",
    details: [
      "Notes: iris, cedar, amber",
      "Eau de parfum concentration",
      "Vegan and cruelty-free",
      "Recyclable glass bottle",
    ],
    specs: {
      Volume: "50 ml / 100 ml",
      Concentration: "Eau de parfum",
      Family: "Woody floral",
      Longevity: "8–10 hours",
    },
    variants: [
      { id: "no8-50", label: "50 ml", price: 15999, stock: 9 },
      { id: "no8-100", label: "100 ml", price: 24999, stock: 5 },
    ],
    badge: "Bestseller",
  },
  {
    id: "radiance-face-serum",
    slug: "radiance-face-serum",
    name: "Radiance Face Serum",
    brand: "Loam",
    category: "beauty",
    price: 4999,
    compareAt: 6200,
    rating: 4.7,
    reviewCount: 195,
    images: ["/images/p-serum.webp", "/images/p-serum-2.webp"],
    description:
      "A lightweight everyday serum with niacinamide and squalane to soften, brighten and keep skin comfortable without any heaviness.",
    details: [
      "5% niacinamide + 2% squalane",
      "Fragrance-free and non-comedogenic",
      "Suitable for all skin types",
      "Dermatologist tested",
    ],
    specs: {
      Volume: "30 ml",
      SkinType: "All skin types",
      Use: "Morning and evening",
      KeyIngredients: "Niacinamide, squalane",
    },
    variants: [
      { id: "radiance-30", label: "30 ml", price: 4999, stock: 26 },
      { id: "radiance-50", label: "50 ml", price: 7499, stock: 13 },
    ],
    badge: "Bestseller",
  },
];

export const getProduct = (productId: string) =>
  products.find((product) => product.id === productId);

export const getProductBySlug = (slug: string) =>
  products.find((product) => product.slug === slug);

export const getVariant = (product: Product, variantId: string) =>
  product.variants.find((variant) => variant.id === variantId) ?? product.variants[0];

export const categoryName = (categoryId: string) =>
  categories.find((category) => category.id === categoryId)?.name ?? "All products";

export const searchProducts = (query: string) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  return products.filter((product) =>
    [product.name, product.brand, categoryName(product.category), product.description]
      .join(" ")
      .toLowerCase()
      .includes(normalized),
  );
};
