import type { Metadata } from "next";
import { Bullets, InfoPage, Section, SHOP_CONTACT } from "@/components/info/InfoPage";

export const metadata: Metadata = {
  title: "Privacy Policy · Garg Jewellers",
  description: "How Garg Jewellers collects, uses and protects your personal information.",
};

export default function PrivacyPage() {
  return (
    <InfoPage
      path="/privacy"
      eyebrow="Help & policies"
      title="Privacy policy"
      intro="Your trust matters more to us than anything. This page explains, in plain words, what information we collect when you shop with us, why, and how we keep it safe."
      updated="22 December 2026"
    >
      <Section title="Who we are">
        <p>
          This website, gargjewellersjhansi.in, is run by Garg Jewellers,{" "}
          {SHOP_CONTACT.address}. When this policy says &quot;we&quot; or &quot;us&quot;, it means
          Garg Jewellers. We handle your personal data in line with India&apos;s
          Digital Personal Data Protection Act, 2023 and the Information
          Technology Act, 2000.
        </p>
      </Section>

      <Section title="What we collect">
        <Bullets
          items={[
            <><strong>Account details:</strong> your name, email address and/or mobile number, and a securely hashed password if you choose one. If you sign in with Google, we receive your name and email address from Google.</>,
            <><strong>Order details:</strong> delivery name, address, pincode and phone number, the items you buy, and your order history.</>,
            <><strong>Messages:</strong> anything you send us through the contact form, WhatsApp or email.</>,
            <><strong>Payment status:</strong> whether a payment succeeded and its reference number. We <strong>never</strong> see or store your card number, UPI PIN or net-banking password. These are handled entirely by Razorpay.</>,
            <><strong>Basic technical data:</strong> your browser keeps your login and cart on your own device so the site works as expected.</>,
          ]}
        />
      </Section>

      <Section title="How we use it">
        <Bullets
          items={[
            "To create your account, process your orders, deliver them and handle returns or exchanges.",
            "To contact you about your order by WhatsApp, SMS, phone or email.",
            "To answer your questions and give you after-sales support.",
            "To keep the website secure and prevent fraud.",
            "To meet legal, tax and accounting requirements.",
          ]}
        />
        <p>
          We do <strong>not</strong> sell or rent your personal information to anyone,
          and we don&apos;t send you marketing messages unless you ask us to.
        </p>
      </Section>

      <Section title="Who we share it with">
        <p>Only with trusted service providers who help us run the shop, and only what they need:</p>
        <Bullets
          items={[
            <><strong>Razorpay</strong> processes payments securely.</>,
            <><strong>Courier partners</strong> receive your delivery name, address and phone number to deliver your order.</>,
            <><strong>Google (Firebase Authentication)</strong> powers &quot;Continue with Google&quot; and mobile-OTP sign-in.</>,
            <><strong>Hosting and cloud providers</strong> securely store our website, database and product images.</>,
            "Government or law-enforcement authorities, when the law requires it.",
          ]}
        />
      </Section>

      <Section title="How we protect it">
        <Bullets
          items={[
            "The whole site runs over encrypted HTTPS.",
            "Passwords are stored only as secure one-way hashes, never in plain text.",
            "Only the store owner can access order and customer details.",
            "We keep your information only as long as needed for your orders, after-sales support, and legal or tax records.",
          ]}
        />
      </Section>

      <Section title="Your choices and rights">
        <p>You can ask us at any time to:</p>
        <Bullets
          items={[
            "show you the personal information we hold about you,",
            "correct anything that's wrong or out of date,",
            "delete your account and personal data (we may need to keep order records the law requires), or",
            "withdraw any consent you've given us.",
          ]}
        />
        <p>
          Email <a href={`mailto:${SHOP_CONTACT.email}`}>{SHOP_CONTACT.email}</a> or WhatsApp{" "}
          {SHOP_CONTACT.phoneDisplay} and we&apos;ll respond within 30 days.
        </p>
      </Section>

      <Section title="Grievances">
        <p>
          If you have a concern about how your data is handled, please write to
          our grievance contact at{" "}
          <a href={`mailto:${SHOP_CONTACT.email}`}>{SHOP_CONTACT.email}</a> or by post to{" "}
          {SHOP_CONTACT.address}. We will acknowledge your complaint within 48
          hours and try to resolve it within 30 days.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          If we update this policy, we&apos;ll post the new version here with a new
          &quot;last updated&quot; date.
        </p>
      </Section>
    </InfoPage>
  );
}
