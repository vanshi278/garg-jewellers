import type { Metadata } from "next";
import Link from "next/link";
import {
  Bullets,
  Callout,
  Faq,
  Highlights,
  InfoPage,
  Section,
  SHOP_CONTACT,
  Steps,
  waLink,
} from "@/components/info/InfoPage";

export const metadata: Metadata = {
  title: "Returns & Exchange · Garg Jewellers",
  description:
    "Easy 7-day returns and exchanges on Garg Jewellers 925 silver jewellery. Record an unboxing video, message us, and we take care of the rest.",
};

export default function ReturnsPage() {
  const wa = waLink(
    "Hi Garg Jewellers, I'd like to return / exchange an item. My order number is: ",
  );
  return (
    <InfoPage
      path="/returns"
      eyebrow="Help & policies"
      title="Returns & exchange"
      intro={
        <>
          We want you to love every piece. If something isn&apos;t right, you can
          return or exchange it within <strong className="text-ink">7 days of delivery</strong>.
          All we ask is an unboxing video, which protects you and us.
        </>
      }
      updated="22 December 2026"
    >
      <Highlights
        items={[
          { big: "7 days", small: "to request a return or exchange" },
          { big: "Video", small: "uncut unboxing video required" },
          { big: "5–7 days", small: "refund after quality check" },
          { big: "Original", small: "refund to your original payment method" },
        ]}
      />

      <Section title="Record your unboxing video">
        <p>
          Every parcel is checked and sealed at our Jhansi showroom before it
          leaves. To make any return, exchange or &quot;damaged / wrong item&quot;
          claim, please record a video as you open the parcel:
        </p>
        <Bullets
          items={[
            <>Start recording <strong>before</strong> you open the parcel, with the sealed package and shipping label clearly visible.</>,
            <>Keep it <strong>one continuous video</strong>, with no cuts, pauses or edits, until the jewellery is out and shown on all sides.</>,
            <>Show the product, the price tag and anything else in the box (invoice, pouch or box, any free gift).</>,
            <>Keep the video until your return or exchange is complete.</>,
          ]}
        />
        <Callout>
          Without a complete unboxing video we can&apos;t accept a return, exchange,
          or a claim for a missing, damaged or wrong item. Couriers and our quality
          team need it to verify the parcel.
        </Callout>
      </Section>

      <Section title="How to return or exchange">
        <Steps
          steps={[
            {
              title: "Message us within 7 days",
              body: (
                <>
                  WhatsApp <a href={wa} target="_blank" rel="noopener noreferrer">{SHOP_CONTACT.phoneDisplay}</a>{" "}
                  or email <a href={`mailto:${SHOP_CONTACT.email}`}>{SHOP_CONTACT.email}</a> with your order number,
                  the reason, and your unboxing video.
                </>
              ),
            },
            {
              title: "We confirm within 48 hours",
              body: "We review your request and tell you how to send the piece back, by courier pickup where available or by shipping it to our showroom.",
            },
            {
              title: "Pack it safely",
              body: "Return the piece unused, in its original packaging with the tag, invoice and any free gift that came with it.",
            },
            {
              title: "Quality check, then refund or exchange",
              body: "Once it reaches Jhansi and passes our check, we send your exchange or start your refund. We'll keep you updated at every step.",
            },
          ]}
        />
      </Section>

      <Section title="What can be returned">
        <Bullets
          items={[
            "Pieces that are unused, unworn and undamaged, with original tags and packaging.",
            "Requests raised within 7 days of the delivery date.",
            "Exchanges for a different size or design (subject to availability; any price difference is settled before we ship).",
          ]}
        />
        <p className="pt-2 font-medium text-ink">These can&apos;t be returned:</p>
        <Bullets
          items={[
            "Custom-made, engraved, personalised or resized pieces.",
            "Earrings and nose pins, for hygiene reasons, unless they arrived damaged or were the wrong item.",
            "Pieces that show wear, scratches, bending, or damage after delivery.",
            "Orders without a complete unboxing video.",
          ]}
        />
      </Section>

      <Section title="Damaged, missing or wrong item">
        <p>
          If your parcel arrives tampered, or the piece is damaged or not what you
          ordered, tell us <strong>within 48 hours of delivery</strong> with your
          unboxing video. We&apos;ll arrange a replacement or a full refund,
          including any shipping charge you paid.
        </p>
      </Section>

      <Section title="Refunds">
        <Bullets
          items={[
            "Refunds go back to your original payment method (UPI, card or net banking) through our payment partner Razorpay.",
            "We start the refund within 2 working days of the piece passing our quality check. Your bank usually credits it within 5–7 working days.",
            "Shipping charges are refunded only if the item was damaged, defective or wrong.",
          ]}
        />
      </Section>

      <Section title="Cancelling an order">
        <p>
          You can cancel any time <strong>before your order is shipped</strong> for a
          full refund. Just message us with your order number. Once it has
          shipped, it can no longer be cancelled, but you can return it under this
          policy after delivery.
        </p>
      </Section>

      <Section title="Questions">
        <Faq
          items={[
            {
              q: "My silver has darkened a little. Is that a defect?",
              a: "No. Real 925 sterling silver naturally tarnishes over time with air, sweat and perfume. It isn't a defect, and it polishes back easily with a soft silver cloth. Store pieces in an airtight pouch to slow it down.",
            },
            {
              q: "I forgot to record the unboxing video. What now?",
              a: "Message us anyway and we'll see what we can do, but we can't promise a return or exchange without it. Please record one for every order.",
            },
            {
              q: "Can I exchange at the Jhansi showroom instead?",
              a: (
                <>
                  Please message us first on WhatsApp so we can check your order
                  and the piece you want. You can find us at {SHOP_CONTACT.address}.
                </>
              ),
            },
            {
              q: "How do I know my return has reached you?",
              a: "We'll confirm on WhatsApp or email when your piece arrives and again when the refund or exchange is processed.",
            },
          ]}
        />
        <p className="text-sm">
          Still unsure? <Link href="/contact">Contact us</Link>. We&apos;re happy to help.
        </p>
      </Section>
    </InfoPage>
  );
}
