# Mobile API client strategy
Future React Native app (Expo or bare RN decision later) will authenticate via Clerk's supported mobile SDK and send valid bearer credentials to `/api/v1`. Backend verifies tokens and active org for every request. Token refresh/secure storage handled via official SDK; do not persist bearer tokens in AsyncStorage manually unless documented threat model justifies it.

Re-use REST contract and Zod-derived types if feasible. Web-only cookies are not required for mobile. Browser dashboard date/channel filter state uses URL query; mobile uses navigation/global state. Mobile screens mirror onboarding 1-4, Login, Overview, Stores, Store Detail + Compare, Channels, Links & QR, Settings. No real-time sockets required: manual refresh and 30–60 second polling only if worthwhile; avoid background battery drain.

Mobile QR generation/download via same authenticated API and share sheet. QR redirect remains an unauthenticated public URL. Push notifications optional, not MVP. Do not route phone requests directly to Neon, Prisma, Upstash or Razorpay server secrets.
