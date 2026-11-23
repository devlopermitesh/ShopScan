# Legal/privacy launch checklist (not legal advice or final policy)
## Public pages needed
Privacy Policy, Terms of Service, Refund & Cancellation Policy, Contact, About, Pricing; Cookie Notice/Policy if cookies/trackers require it; later Security and DPA where relevant. Include legal entity, contact address, verified email, effective date, grievance handling, jurisdiction, provider and actual retention practices.

## Data map
- Clerk: user identity, authentication and membership in Clerk; terms and subprocessors review.
- Application: company/store info, QR destination URLs, logs, aggregates, invoices/subscription metadata.
- Scan visitor: QR slug, timestamp, broad device category, bot flag, optional coarse location ONLY when actually used and justified; no default raw IP logging or fingerprinting.
- Razorpay: payment provider handles sensitive payment credentials; app stores only necessary IDs and status, not card details.
- Vercel/Neon/Upstash: infrastructure logs and processing; check cross-border transfer and provider retention.

## Mandatory operational decisions before policies
Choose scan raw-data retention and aggregate retention, deletion/anonymization timeline, whether bot mitigation needs temporary IP processing, user access/deletion workflow, backup retention, lawful basis/notice/consent where required, cross-border transfer assessment and incident response. Do not promise that no IP is processed anywhere merely because app DB doesn't store it (hosting providers may log it).

## India
Review applicable Indian IT/security and Digital Personal Data Protection law/rules and their **actual effective dates** at launch; obligations may be phased. Get local legal review rather than guessing commencement. Clarify GST and invoicing with CA; no blanket claim that every invoice must include GST regardless of registration/status.

## Policy template fields (not completed legal copy)
`[Legal business name]`, `[Registered address]`, `[Support email]`, `[Privacy contact]`, `[Grievance contact]`, `[Effective date]`, `[Data retention]`, `[Subprocessors]`, `[Refund terms]`, `[Governing law]`.

## Security minimum
TLS, Clerk session validation, webhook HMAC verification, robust URL validation, rate limits, permissions, backups, least-privilege env secrets, log minimization, restore testing, vulnerability process. Conduct privacy assessment before precise geolocation, attribution pixels, unique-visitor tracking or 3rd-party ads integrations.
