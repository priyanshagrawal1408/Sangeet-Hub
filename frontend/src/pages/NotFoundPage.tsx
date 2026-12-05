import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return <main className="min-h-screen grid place-items-center text-center px-6"><div><div className="text-7xl font-black text-[#d51f36]">404</div><h1 className="text-3xl font-bold mt-3">This scene is missing</h1><p className="text-white/50 mt-3">The page you requested could not be found.</p><Link to="/" className="inline-block mt-7 rounded-md bg-white text-black px-6 py-3 font-bold">Return Home</Link></div></main>;
}
