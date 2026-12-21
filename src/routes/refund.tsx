import { pageHead } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { LegalShell, BackLink } from "@/components/LegalShell";

export const Route = createFileRoute("/refund")({
  component: RefundPage,
  head: () => pageHead("/refund", "Refund Policy & 60-Day Guarantee | PlantedAndSimple", "Read the 60-day money-back guarantee for PlantedAndSimple digital products and learn how to request a refund through Creem or Paddle."),
});

function RefundPage() {
  return (
    <LegalShell title="Refund Policy" updated="Updated December 21, 2026">
      <p>
        <strong>Plantedandsimple</strong> stands behind the digital products we sell.
        If it isn't the right fit for you, we offer a straightforward
        money-back guarantee.
      </p>

      <h2>1. 60-day money-back guarantee</h2>
      <p>
        You may request a full refund of your purchase within{" "}
        <strong>60 days</strong> of your order date, for any reason. This
        applies to our digital cookbook, meal-prep system, weekly planning kit, bundles and included bonuses.
      </p>

      <h2>2. How to request a refund</h2>
      <p>
        Refunds are processed by the Merchant of Record for your order:
        <strong> Creem</strong> for standalone cookbook and planning-kit PDF
        orders, and <strong>Paddle</strong> for Meal Prep app and bundle
        orders. To request a refund:
      </p>
      <ul>
        <li>
          For a Creem PDF order, use the receipt or customer-portal link Creem
          emailed you, or email us and we will process the request through Creem.
        </li>
        <li>
          For a Paddle app or bundle order, visit{" "}
          <a
            href="https://paddle.net"
            target="_blank"
            rel="noopener noreferrer"
          >
            paddle.net
          </a>{" "}
          and enter the email address you used at checkout. Paddle will send
          you a secure link to view your order and request a refund.
        </li>
        <li>
          Or email us at{" "}
          <a href="mailto:support@plantedandsimple.com">
            support@plantedandsimple.com
          </a>{" "}
          with your order email and transaction reference, and we will forward
          your request to Creem or Paddle, as applicable.
        </li>
      </ul>
      <p>
        Please include your purchase email so we can locate your order.
        Refunds are typically processed back to your original payment method
        within 5–10 business days, depending on your bank or card issuer.
      </p>

      <h2>3. After a refund</h2>
      <p>
        Once a refund is issued, your license to the refunded product ends and any
        download links associated with your order will be deactivated. Please
        delete downloaded copies from your devices.
      </p>

      <h2>4. Chargebacks</h2>
      <p>
        If you believe there's an issue with a charge, contact us first — we
        will help resolve it quickly. Chargebacks filed without contacting us
        may result in access being suspended pending review.
      </p>

      <h2>5. Contact</h2>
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