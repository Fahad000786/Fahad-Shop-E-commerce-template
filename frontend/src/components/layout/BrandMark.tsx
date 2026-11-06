import { Link } from "react-router-dom";

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className={`brand ${light ? "brand--light" : ""}`} aria-label="Fahad Shop home">
      <span className="brand__word">fahad</span>
      <span className="brand__dot" aria-hidden="true" />
      <span className="brand__suffix">shop</span>
    </Link>
  );
}
