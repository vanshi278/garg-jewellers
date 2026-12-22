import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in · Garg Jewellers",
  robots: { index: false, follow: false },
};

export default function OwnerSignInLayout({ children }: { children: React.ReactNode }) {
  return children;
}
