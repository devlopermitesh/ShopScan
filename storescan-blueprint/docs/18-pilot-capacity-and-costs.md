# 18. Pilot cost and capacity assumptions — not pricing guarantees

Pilot assumption: 24 stores × 4 channels = 96 QR codes; approx. 12,400 hits/month. Storage working estimate: 300 bytes/event including index overhead, **illustrative only**. Derived event data/month at 12.4k/124k/620k ≈ 3.7/37/186 MB. Real index, aggregate, WAL, backups and metadata are extra; do not extrapolate “20 years of storage” without tests or retention policy.

- **Vercel**: host web/API/redirect; check current commercial-use terms and limits, including functions, edge regions, and cron. Hobby is not a reliable assumption for a paying business.
- **Neon**: pooled DB for runtime; direct URL for migrations. Monitor compute hours/credit, autosuspend/wake latency, storage, and pooled connections. Avoid relying on outdated free-tier numeric limits; verify against the account dashboard and current pricing.
- **Upstash Redis**: optional cache and lightweight rate limits. Test cache hit rate and fallback behavior. Cache stale/invalidation and availability matter as much as cost.
- **Razorpay**: real payment only after KYC/legal/customer agreement, webhook replay handling and entitlement tests.
- **Cloudinary**: no need for generated QR assets; output on demand. **Railway**: not needed for MVP unless durable workers/queues demand it.

Set cost alerts and dashboards; measure p50/p95 redirect latency, redirect success, stale-cache incidents, tracking loss rate, DB active time and monthly bills. Never advertise zero cost, 100% capture or guaranteed uptime without evidence.
