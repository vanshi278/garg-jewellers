import type { Metadata } from "next";
import Link from "next/link";
import { Bullets, InfoPage, Section, SHOP_CONTACT } from "@/components/info/InfoPage";

export const metadata: Metadata = {
  title: "Terms & Conditions · Garg Jewellers",
  description: "The terms that apply when you browse and shop at gargjewellersjhansi.in.",
};

export default function TermsPage() {
  return (
    <InfoPage
      path="/terms"
      eyebrow="Help & policies"
      title="Terms & conditions"
      intro="These terms apply when you browse or buy from gargjewellersjhansi.in. By placing an order, you agree to them. We've kept them as short and clear as we can."
      updated="22 December 2026"
    >
      <Section title="About us">
        <p>
          This website is operated by Garg Jewellers, {SHOP_CONTACT.address}.
          You can reach us at <a href={`mailto:${SHOP_CONTACT.email}`}>{SHOP_CONTACT.email}</a> or{" "}
          {SHOP_CONTACT.phoneDisplay}.
        </p>
      </Section>

      <Section title="Our products">
        <Bullets
          items={[
            "Our jewellery is made of 925 sterling silver unless the product page says otherwise. Plated, oxidised or stone-set finishes are described on each product.",
            "Many pieces are handcrafted, so small variations in weight, size, finish or stone shade are natural and not defects.",
            "We take care to show products accurately, but colours can look slightly different on different screens. Some lifestyle and on-model pictures are styled images made to show how a piece looks when worn. The product itself is exactly as described.",
            "Silver naturally tarnishes over time. This is normal and can be polished away.",
          ]}
        />
      </Section>

      <Section title="Prices & payment">
        <Bullets
          items={[
            "All prices are in Indian Rupees (₹). The final amount, including any delivery charge, is shown at checkout before you pay.",
            "Silver prices change with the market, so product prices can change without notice. The price you pay is the one shown when you place your order.",
            "Payments are processed securely by Razorpay (UPI, cards, net banking and wallets). We never store your card or bank details.",
            "If a product is listed at an obviously wrong price because of an error, we may cancel the order and refund you in full.",
          ]}
        />
      </Section>

      <Section title="Orders">
        <Bullets
          items={[
            "Your order is confirmed once payment succeeds and you receive an order number.",
            "We may cancel an order if a piece is out of stock, a payment looks fraudulent, or the delivery address can't be served. In that case we refund you in full.",
            "Please make sure your name, phone number and delivery address are correct.",
          ]}
        />
      </Section>

      <Section title="Shipping, returns & refunds">
        <p>
          Delivery is covered by our <Link href="/shipping">shipping &amp; delivery policy</Link>, and returns,
          exchanges, cancellations and refunds by our{" "}
          <Link href="/returns">returns &amp; exchange policy</Link>. Both form part of these terms.
        </p>
      </Section>

      <Section title="Your account">
        <p>
          You&apos;re responsible for keeping your login secure. Please tell us straight
          away if you think someone else has used your account. We may suspend
          accounts that are misused.
        </p>
      </Section>

      <Section title="Website content">
        <p>
          The photos, text, designs and logo on this website belong to Garg
          Jewellers and may not be copied or used commercially without our
          written permission.
        </p>
      </Section>

      <Section title="Liability">
        <p>
          We do our best to keep the website accurate and available, but we
          can&apos;t guarantee it will always be error-free or uninterrupted. To the
          extent the law allows, our liability for any order is limited to the
          amount you paid for it.
        </p>
      </Section>

      <Section title="Governing law">
        <p>
          These terms are governed by the laws of India. Any dispute will be
          subject to the courts at Jhansi, Uttar Pradesh. We&apos;d always rather
          sort things out together first, so please <Link href="/contact">contact us</Link>.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          We may update these terms from time to time. The version on this page
          at the time you place your order is the one that applies.
        </p>
      </Section>
    </InfoPage>
  );
}
