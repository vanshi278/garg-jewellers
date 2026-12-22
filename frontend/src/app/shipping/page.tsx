import type { Metadata } from "next";
import Link from "next/link";
import PincodeCheck from "@/components/PincodeCheck";
import {
  Bullets,
  Faq,
  Highlights,
  InfoPage,
  Section,
  SHOP_CONTACT,
  waLink,
} from "@/components/info/InfoPage";

export const metadata: Metadata = {
  title: "Shipping & Delivery · Garg Jewellers",
  description:
    "Free delivery across India on orders of ₹1,999 and above. Delivered in 7–8 days, with express delivery available. Securely packed from our Jhansi showroom.",
};

export default function ShippingPage() {
  const wa = waLink("Hi Garg Jewellers, I'd like express delivery for my order. Order number / pincode: ");
  return (
    <InfoPage
      path="/shipping"
      eyebrow="Help & policies"
      title="Shipping & delivery"
      intro={
        <>
          Every order is checked, packed and shipped from our showroom in Jhansi
          to your doorstep anywhere in India, with{" "}
          <strong className="text-ink">free delivery on orders of ₹1,999 and above</strong>.
        </>
      }
      updated="22 December 2026"
    >
      <Highlights
        items={[
          { big: "₹1,999+", small: "free delivery across India" },
          { big: "7–8 days", small: "standard delivery time" },
          { big: "Express", small: "faster delivery available" },
          { big: "Tracked", small: "tracking shared once shipped" },
        ]}
      />

      <PincodeCheck />

      <Section title="Delivery charges">
        <div className="overflow-hidden rounded-[--radius-card] border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-alt text-ink">
              <tr>
                <th className="px-4 py-3 font-medium">Order value</th>
                <th className="px-4 py-3 font-medium">Standard delivery</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="px-4 py-3">₹1,999 and above</td>
                <td className="px-4 py-3 font-medium text-good">Free</td>
              </tr>
              <tr>
                <td className="px-4 py-3">Below ₹1,999</td>
                <td className="px-4 py-3">₹79 flat</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm">The delivery charge, if any, is shown clearly at checkout before you pay.</p>
      </Section>

      <Section title="How long delivery takes">
        <Bullets
          items={[
            <>Most orders reach you in <strong>7–8 days</strong>, depending on your location.</>,
            "Metro cities and towns near Jhansi are often quicker. Remote areas, the North-East, Jammu & Kashmir, Ladakh and the islands can take a few extra days.",
            "Delivery times are counted from the day your order is confirmed. Sundays and public holidays may add a day.",
          ]}
        />
      </Section>

      <Section title="Express delivery">
        <p>
          Need it for a birthday, anniversary or festival? Express delivery is
          available for many pincodes. <a href={wa} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>{" "}
          with your pincode (before or right after ordering). We&apos;ll confirm the
          fastest option and its charge for your location before we ship.
        </p>
      </Section>

      <Section title="Packing & tracking">
        <Bullets
          items={[
            "Each piece is quality-checked and securely packed at our Jhansi showroom.",
            "Once your order ships, we share the courier name and tracking details with you.",
            "Please record an unboxing video when your parcel arrives. You'll need it for any return, exchange or damage claim.",
          ]}
        />
        <p className="text-sm">
          See our <Link href="/returns">returns &amp; exchange policy</Link> for details.
        </p>
      </Section>

      <Section title="Where we deliver">
        <p>
          We currently deliver within India only. International shipping isn&apos;t
          available yet. If you&apos;re abroad and want to send a gift to India, we&apos;re
          happy to help.
        </p>
      </Section>

      <Section title="Questions">
        <Faq
          items={[
            {
              q: "Can I change my delivery address after ordering?",
              a: "Yes, as long as the order hasn't shipped. Message us with your order number and the new address as soon as possible.",
            },
            {
              q: "What if I'm not home when the courier comes?",
              a: "Couriers usually try again or call you. Please keep your phone handy. If a parcel comes back to us after failed attempts, we'll contact you to re-ship it.",
            },
            {
              q: "The parcel looks opened or damaged. What should I do?",
              a: (
                <>
                  Don&apos;t accept a visibly tampered parcel if you can avoid it. If
                  you&apos;ve already received it, record the unboxing and message us
                  within 48 hours on WhatsApp ({SHOP_CONTACT.phoneDisplay}).
                </>
              ),
            },
            {
              q: "My order is late. Who do I contact?",
              a: (
                <>
                  Message us on <a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a> or email{" "}
                  <a href={`mailto:${SHOP_CONTACT.email}`}>{SHOP_CONTACT.email}</a>. We&apos;ll check with the
                  courier for you.
                </>
              ),
            },
          ]}
        />
      </Section>
    </InfoPage>
  );
}
