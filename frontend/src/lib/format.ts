export const formatPrice = (amount: number) =>
  `Rs. ${Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(amount)}`;

export const formatDate = (date: string | Date) =>
  new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));

export const formatShortDate = (date: string | Date) =>
  new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
  }).format(new Date(date));

export const discountPercent = (price: number, compareAt?: number) =>
  compareAt && compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0;

export const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

export const classNames = (...values: Array<string | false | null | undefined>) =>
  values.filter(Boolean).join(" ");

export const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export const orderEstimate = (days = 4) => {
  const estimated = addDays(new Date(), days);
  return new Intl.DateTimeFormat("en-PK", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(estimated);
};
