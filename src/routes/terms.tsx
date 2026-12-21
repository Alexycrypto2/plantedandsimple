import { pageHead } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { LegalShell, BackLink } from "@/components/LegalShell";

export const Route = createFileRoute("/terms")({
  component: TermsPage,
  head: () => pageHead("/terms", "Terms & Conditions | PlantedAndSimple", "Terms for using PlantedAndSimple and purchasing our digital products, including product licensing, payments and the refund policy."),
});

function TermsPage() {
  return (
    <LegalShell title="Terms & Conditions" updated="Updated December 21, 2026">
      <h2>1. Who we are</h2>
      <p>
        These Terms & Conditions ("Terms") are a binding agreement between you
        and <strong>Plantedandsimple</strong> ("we", "us", "our"), the operator
        of this website and seller of the digital products and related content available at this website
        (the "Service"). By accessing or using the Service, or purchasing our
        products, you agree to these Terms. If you do not agree, do not use
        the Service.
      </p>

      <h2>2. The product</h2>
      <p>
        The Service provides free recipes and articles and paid digital
        products, including <em>30 High-Protein Plant-Based Meals</em>, the
        Meal Prep &amp; Kitchen System, the Weekly Meal Planning Kit, bundles
        and bonus guides. Paid access is delivered electronically, normally as
        PDF downloads and, where included, online member tools, after a
        successful purchase.
      </p>

      <h2>3. Eligibility and accounts</h2>
      <p>
        You must be of legal age to enter into a binding contract in your
        jurisdiction. You are responsible for providing accurate purchase
        information and for keeping any download links or credentials
        confidential.
      </p>

      <h2>4. Payments — Creem and Paddle as Merchants of Record</h2>
      <p>
        Standalone PDF products — <em>30 High-Protein Plant-Based Meals</em> and
        the Weekly Meal Planning Kit — are sold through <strong>Creem</strong>,
        which is the Merchant of Record for those orders and handles checkout,
        payment processing, tax, invoicing, download delivery and refunds.
      </p>
      <p>
        The Meal Prep &amp; Kitchen System and bundles that include it are sold
        through <strong>Paddle.com</strong>, which is the Merchant of Record
        for those orders. Payment, billing, tax, cancellation, and refund
        mechanics for Paddle orders are governed by Paddle's{" "}
        <a
          href="https://www.paddle.com/legal/checkout-buyer-terms"
          target="_blank"
          rel="noopener noreferrer"
        >
          Buyer Terms
        </a>
        . Prices shown at checkout may include applicable taxes based on your
        location.
      </p>

      <h2>5. License to use digital products</h2>
      <p>
        On successful payment, we grant you a limited, non-exclusive,
        non-transferable, revocable license to download and use the purchased digital product
        for your personal, non-commercial use. You may print copies for your
        personal kitchen use. You may not resell, redistribute, sublicense,
        publicly post, or share the file, and you may not remove any
        copyright or attribution notices.
      </p>

      <h2>6. Intellectual property</h2>
      <p>
        All content, recipes, images, text, design, and branding remain
        the property of Plantedandsimple or its licensors and are protected
        by copyright and other intellectual property laws.
      </p>

      <h2>7. Acceptable use</h2>
      <ul>
        <li>No unlawful, fraudulent, or abusive use of the Service.</li>
        <li>
          No probing, scanning, scraping, or attempting to compromise the
          security of the Service.
        </li>
        <li>No infringement of intellectual property or privacy rights.</li>
        <li>No use of automated systems to abuse download endpoints.</li>
      </ul>

      <h2>8. Refunds</h2>
      <p>
        We offer a 60-day money-back guarantee on our paid digital products and bundles. See our{" "}
        <a href="/refund">Refund Policy</a> for how to request a refund.
      </p>

      <h2>9. Disclaimers</h2>
      <p>
        Recipes and guides are provided for general informational purposes
        only and are not medical, nutritional, or dietary advice. Some
        content and food images are AI-assisted or illustrative and may not
        show the exact finished dish. Nutrition and macro values are
        estimates and vary with ingredients, brands, substitutions and
        portions. Consult a qualified
        professional before making significant changes to your diet. The
        Service is provided "as is" without warranties of any kind, express or
        implied, to the fullest extent permitted by law.
      </p>

      <h2>10. Limitation of liability</h2>
      <p>
        To the fullest extent permitted by law, our total aggregate liability
        arising out of or in connection with the Service or these Terms shall
        not exceed the amount you paid us for the product in the twelve
        months preceding the claim. We are not liable for indirect,
        incidental, special, consequential, or exemplary damages, including
        loss of profits, data, or goodwill.
      </p>

      <h2>11. Suspension and termination</h2>
      <p>
        We may suspend or terminate your access to the Service — including
        revoking download links — for material breach of these Terms,
        non-payment or chargeback, suspected fraud or security risk, or
        repeated or serious policy violations. On termination, the license in
        Section 5 ends immediately.
      </p>

      <h2>12. Changes to these Terms</h2>
      <p>
        We may update these Terms from time to time. Material changes take
        effect when posted on this page with a new effective date. Your
        continued use of the Service after changes take effect constitutes
        acceptance.
      </p>

      <h2>13. Governing law</h2>
      <p>
        Nothing in these Terms limits mandatory consumer rights available to
        you under the law where you live.
      </p>

      <h2>14. Contact</h2>
      <p>
        Plantedandsimple —{" "}
        <a href="mailto:support@plantedandsimple.com">
          support@plantedandsimple.com
        </a>
      </p>

      <BackLink />
    </LegalShell>
  );
}