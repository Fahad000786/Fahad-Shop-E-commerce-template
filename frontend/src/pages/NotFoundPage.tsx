import { Link } from "react-router-dom";
import { ArrowRight, Compass, Home, Search } from "lucide-react";

export function NotFoundPage() {
  return (
    <main className="not-found">
      <div className="shell not-found__inner">
        <span className="not-found__code">404</span>
        <span className="eyebrow">A little off the map</span>
        <h1>This page has<br /><em>wandered off.</em></h1>
        <p>The link may be old, or the page may have moved. There are plenty of good things waiting back in the shop.</p>
        <div className="not-found__actions">
          <Link to="/" className="btn btn--primary btn--lg"><Home size={16} /> Back home</Link>
          <Link to="/shop" className="btn btn--outline btn--lg"><Compass size={16} /> Explore the shop</Link>
        </div>
        <div className="not-found__links">
          <Link to="/shop?sort=new">New arrivals <ArrowRight size={13} /></Link>
          <Link to="/track">Track an order <ArrowRight size={13} /></Link>
          <Link to="/faq">Help & FAQ <ArrowRight size={13} /></Link>
        </div>
      </div>
    </main>
  );
}
