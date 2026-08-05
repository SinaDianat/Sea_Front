# Implementation Plan

## Task 1 — Fix Header Hamburger Menu Responsive Issue
- [x] 1.1 Root cause identified: `backdrop-filter` make `<header>` a containing block for `position: fixed` descendants
- [x] 1.2 Portal mobile menu overlay + panel to `document.body`
- [x] 1.3 Raise z-index above header (z-50) and AuthModal (z-[60])
- [x] 1.4 Use `h-dvh` viewport height + internal `overflow-y-auto overscroll-contain`
- [x] 1.5 Add body scroll-lock, ESC-to-close, auto-close on route change, auto-close on resize to desktop
- [x] 1.6 Verify desktop header markup unchanged

## Task 2 — Fix Login OTP Persistence Issue
- [x] 2.1 Create `src/lib/otpSession.ts` (sessionStorage utility, TTL configurable)
- [x] 2.2 Restore active OTP session on mount in UserAccountView
- [x] 2.3 Clear expired session and require new OTP
- [x] 2.4 Countdown derived from `expiresAt` timestamp
- [x] 2.5 Prevent duplicate OTP requests
- [x] 2.6 Clear session on verify / change phone / logout
- [x] 2.7 Persian-digit normalization for phone + code

## Final Verification
- [x] 3.1 Run `npx tsc --noEmit`
- [x] 3.2 Run `npm run build`
