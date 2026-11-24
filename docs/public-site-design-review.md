# Public site design review

## Sources reviewed

- Figma file `jVe8Kcaym22HLDAgQTQDpB`, public frames:
  - Home `2:10485`
  - Pricing `2:3836`
  - Contact `2:4349`
  - Privacy `2:4588`
  - 404 `2:9808`
  - Inactive QR `2:9889`
  - 500 `2:9987`
- The user document _StoreScan Web Dashboard: Pages and Legal Plan_ (22 Nov 2026).
- Current public routes and shared components in `src/app` and `src/components`.

## What the Figma design contributes

The Figma frames establish a consistent visual language:

- Inter typography, warm off-white page, white cards, thin borders and orange accent.
- Pill eyebrows, small status chips, 10 px controls and softly shadowed cards.
- Home: hero with a dashboard preview, a proof strip, a leaderboard card, a value card, a
  three-step flow, four QR channel cards, a physical standee section and a final CTA.
- Pricing: centered hero, billing switcher, three plan cards, comparison table, FAQ accordion and
  final CTA.
- Contact: centered page header, two-column contact details/form layout and a quick-answers band.
- System pages: a simple, branded status treatment for inactive QR links and 404.

## What was deliberately not copied

The Figma copy contains claims that cannot be published from the current build. The following were
not carried into code:

- Customer counts, outlet counts, scan totals, response times, uptime, latency and conversion
  figures.
- A testimonial and named customer/company.
- Prices, discounts, trial length, plan limits, SLA and billing-cycle claims.
- Support phone numbers, WhatsApp numbers, street addresses, legal entity names and response
  promises.
- Any statement that a real service, payment flow or deployment is live.

Where the Figma layout needs numbers, the code uses `—`, `To confirm`, `Illustrative` or clearly
labelled sample data.

## What the current site already did correctly

- Public launch pages exist: Home, Pricing and Contact.
- Legal pages exist as explicit draft templates: Privacy, Terms and Refunds.
- Pricing intentionally contains no prices, limits, trials or availability claims.
- Contact values come only from `SUPPORT_EMAIL` and `PRIVACY_CONTACT_EMAIL`.
- QR redirect status pages are dependency-free and do not embed tenant or scanner data.
- 404 already links back home and explains that inactive QR links use their own page.

## One cohesive treatment applied

The implementation keeps the honest current content and applies the Figma structure to it:

1. **Shared tokens** in `src/app/globals.css`: light/dark variables, 10 px controls, 44 px buttons
   and inputs, pill chips, card styling and a secondary button.
2. **Brand lockup** built from the supplied `public/assets/logo.png` plus a locally generated
   wordmark. No separate name image was present in `public/assets`.
3. **Custom placeholder image**: `public/assets/standee-preview.svg` is an explicitly labelled
   mockup. It contains no scannable code or customer identity.
4. **Header/footer**: brand lockup, theme toggle, consistent navigation and an explicit
   foundation-build notice in the footer.
5. **Theme toggle**: light/dark choice is stored in `localStorage` under `storescan-theme` and
   applied before paint by a small inline script.
6. **Page intros**: shared centered eyebrow pill, heading and description used across public and
   legal pages.
7. **Home**: Figma-style sections rebuilt with honest copy and clearly labelled sample data.
8. **Pricing**: Figma-style plan cards, comparison table, FAQ and CTA, but every commercial field is
   `Not published` or `To confirm`.
9. **Contact**: two-column layout with environment-driven contact cards and a mailto-based form.
   The form does not pretend to submit to a backend.
10. **System pages**: 404 restyled with the shared treatment; inactive QR status pages now include a
    short scan-privacy line and a link to the privacy draft.

## Route checklist against the user document

| Purpose                 | Route              | Current state                                                                                    |
| ----------------------- | ------------------ | ------------------------------------------------------------------------------------------------ |
| Home                    | `/`                | Rebuilt with one cohesive treatment                                                              |
| Pricing                 | `/pricing`         | Rebuilt; no commercial claims                                                                    |
| Contact                 | `/contact`         | Rebuilt; environment-driven details and mailto form                                              |
| Features                | `/features`        | Existing content now uses the shared intro treatment                                             |
| About                   | `/about`           | Existing content now uses the shared intro treatment; must be reviewed before Razorpay live mode |
| Privacy                 | `/privacy`         | Draft notice retained; shared intro treatment                                                    |
| Terms                   | `/terms`           | Draft notice retained; shared intro treatment                                                    |
| Refund and Cancellation | `/refunds`         | Draft notice retained; shared intro treatment                                                    |
| 404                     | any bad URL        | Restyled                                                                                         |
| Inactive QR             | `/r/[slug]` status | Minimal page with privacy line                                                                   |

## Before real launch

- Add or verify a real name/wordmark asset if one exists; the current wordmark is a placeholder.
- Replace the standee mockup with reviewed production print artwork.
- Verify plan boundaries, prices, trial terms, currency, GST and Razorpay capabilities before
  publishing any pricing.
- Complete and legally review Privacy, Terms and Refund/Cancellation drafts.
- Set `SUPPORT_EMAIL` and `PRIVACY_CONTACT_EMAIL` in the deployment environment.
- Rotate credentials that were previously exposed in Git history before deployment.
