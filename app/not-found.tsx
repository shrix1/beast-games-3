import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-[60dvh] max-w-lg place-content-center justify-items-center px-4 text-center">
      <p className="big text-7xl text-name">404</p>
      <h1 className="mt-5 text-2xl font-semibold">This page has been eliminated.</h1>
      <p className="mt-2 text-mute">It moved, or it never made it past the first game.</p>
      <Link href="/" className="btn btn-pink mt-7">
        Back to the players
      </Link>
    </div>
  );
}
