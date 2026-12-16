import FullPageLoader from "@/components/Loader";

// Shown automatically during route navigation / server data fetches
// (Next.js App Router Suspense fallback) — no more blank screen.
export default function Loading() {
  return <FullPageLoader />;
}
