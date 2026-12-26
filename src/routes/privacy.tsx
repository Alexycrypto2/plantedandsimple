import { pageHead } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { LegalShell, BackLink } from "@/components/LegalShell";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => pageHead("/privacy", "Privacy Notice | PlantedAndSimple", "How Plantedandsimple collects, uses and protects personal data when you visit our website or purchase our digital products."),
});

function PrivacyPage() {
  return (
    <LegalShell title="Privacy Notice" updated="Updated December 26, 2026">
      <p>
        This Privacy Notice describes how <strong>Plantedandsimple</strong>{" "}
        ("we", "us", "our") collects, uses, shares, and protects personal data
        when you visit our website or purchase our digital products.
        Plantedandsimple is the data controller for the personal data described
        below.
      </p>

      <h2>1. Data we collect</h2>
      <ul>
        <li>
          <strong>Contact and account data</strong> — name and email address you
          provide at checkout or in support requests.
        </li>
        <li>
          <strong>Purchase data</strong> — order confirmation, product
          purchased, transaction identifier. Payment card details are collected
          and processed by Creem or Paddle, depending on the product, not by us.
        </li>
        <li>
          <strong>Usage and device data</strong> — IP address, browser type,
          device identifiers, pages viewed, referring URL, and similar
          telemetry generated when you use the site.
        </li>
        <li>
          <strong>Support communications</strong> — messages you send us and our
          replies.
        </li>
        <li>
          <strong>Email signup and account data</strong> — email address and
          signup source for the free guide or mailing list, and account
          identifiers if you sign in with email or Google.
        </li>
      </ul>

      <h2>2. Purposes and legal basis</h2>
      <ul>
        <li>
          Providing digital products, download access and any included member tools — <em>performance of a
          contract</em>.
        </li>
        <li>
          Fraud prevention, security, and abuse monitoring —{" "}
          <em>legitimate interests</em>.
        </li>
        <li>
          Sending purchase confirmations and service notices —{" "}
          <em>performance of a contract</em>.
        </li>
        <li>
          Sending optional marketing about future products — <em>consent</em>,
          which you can withdraw at any time.
        </li>
        <li>
          Complying with tax, accounting, and other legal obligations —{" "}
          <em>legal obligation</em>.
        </li>
      </ul>

      <h2>3. How we share data</h2>
      <ul>
        <li>
          <strong>Creem (Merchant of Record)</strong> — handles checkout, payment processing, invoicing, tax compliance, refunds, and download delivery for cookbook, planning kit, Meal Prep app and bundle orders sold through Creem.
        </li>
        <li>
          <strong>Paddle.com Market Ltd. (fallback Merchant of Record)</strong> — handles checkout, payment processing, invoicing, tax compliance, refunds, and related customer service for any orders sold through Paddle. See Paddle's{" "}
          <a
            href="https://www.paddle.com/legal/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Notice
          </a>
          .
        </li>
        <li><strong>Cloudflare</strong> — website hosting, content delivery and security.</li>
        <li><strong>Supabase</strong> — database, file storage and account authentication.</li>
        <li><strong>Brevo</strong> — transactional email, free-guide delivery and mailing-list management.</li>
        <li><strong>Google</strong> — Google Analytics measurement, optional Google sign-in and, if advertising is shown on the site, Google AdSense advertising.</li>
        <li><strong>Pinterest</strong> — Pinterest Tag measurement of page views, signups and purchases referred from Pinterest.</li>
        <li><strong>AI service providers</strong> — tools used to create or edit some recipes, articles, copy and images. Customer payment details are not sent to these providers.</li>
        <li>
          <strong>Professional advisers and authorities</strong> — where
          required by law or to establish, exercise, or defend legal claims.
        </li>
      </ul>
      <p>We do not sell your personal data.</p>

      <h2>4. International transfers</h2>
      <p>
        Our service providers may process data outside your country of
        residence, including the United States and the EEA. Where required, we
        rely on appropriate safeguards such as Standard Contractual Clauses.
      </p>

      <h2>5. Retention</h2>
      <p>
        We keep personal data only as long as needed for the purposes above:
        purchase and tax records for the period required by law (typically
        6–10 years), marketing contacts until you unsubscribe, and support
        correspondence for up to 3 years. When no longer needed, data is
        deleted or anonymised.
      </p>

      <h2>6. Your rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct,
        delete, restrict, or object to processing of your personal data, to
        data portability, and to withdraw consent. To exercise these rights,
        email{" "}
        <a href="mailto:support@plantedandsimple.com">
          support@plantedandsimple.com
        </a>
        . You also have the right to lodge a complaint with your local data
        protection authority.
      </p>

      <h2>7. Security</h2>
      <p>
        We use appropriate technical and organisational measures — including
        encryption in transit, access controls, and audit logging — to protect
        personal data against unauthorised access, loss, or alteration.
      </p>

      <h2>8. Cookies and advertising</h2>
      <p>
        We use necessary storage for checkout, downloads and sign-in. We also
        use Google Analytics, the Pinterest Tag and our own site analytics to
        understand page views, signups and purchases. Those tools may set
        cookies or similar identifiers.
      </p>
      <p>
        If advertising is shown on this site, third-party vendors, including
        Google, use cookies to serve ads based on your previous visits to
        this website or other websites. Google&apos;s use of advertising
        cookies enables it and its partners to serve ads to you based on
        your visit to this site and other sites on the internet. Other
        third-party vendors or ad networks may also use cookies to serve ads
        on this site.
      </p>
      <p>
        You can opt out of personalised advertising by visiting{" "}
        <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>.
        You can also opt out of some third-party vendors&apos; use of cookies
        for personalised advertising at{" "}
        <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a>.
        You can block or delete cookies in your browser, although some site
        features may then work less well.
      </p>
      <p>
        Where consent is required, including for visitors in the EEA, the UK
        and Switzerland, advertising and measurement cookies that are not
        strictly necessary will only be used after you have given consent
        through the consent choices shown on the site, and you can change
        those choices at any time.
      </p>

      <h2>9. Changes</h2>
      <p>
        We may update this notice from time to time. Material changes will be
        posted on this page with a new effective date.
      </p>

      <h2>10. Contact</h2>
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