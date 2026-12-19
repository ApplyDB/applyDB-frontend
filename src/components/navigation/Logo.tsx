import { Link } from 'react-router-dom';

export const Logo = () => (
  <Link to="/" className="inline-flex items-center gap-2.5" aria-label="ApplyDB home">
    <img src="/favicon.svg" alt="" className="size-7" />
    <span className="text-lg font-semibold tracking-[-0.03em]">ApplyDB</span>
  </Link>
);
