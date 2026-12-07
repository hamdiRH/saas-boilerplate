# Browser matrix

Run every row on **staging** (production-like HTTPS: passkeys need it).

Legend: ✅ works · ⚠️ works with a caveat (note it) · ❌ broken (issue #) · — not applicable

Date: \_\_\_\_ · Tester: \_\_\_\_ · Build/version: \_\_\_\_

| Flow | Chrome (desktop) | Firefox | Safari (macOS) | Edge | Safari iOS | Chrome Android |
| --- | --- | --- | --- | --- | --- | --- |
| Landing, pricing, about render correctly (light/dark) |  |  |  |  |  |  |
| `/fr` fully French; language switcher keeps the page |  |  |  |  |  |  |
| Sign-up + email verification link |  |  |  |  |  |  |
| Sign-in with password |  |  |  |  |  |  |
| Magic link |  |  |  |  |  |  |
| **Passkey: register** (platform authenticator) |  |  |  |  |  |  |
| **Passkey: sign in** (button) |  |  |  |  |  |  |
| **Passkey: sign in** (autofill) |  |  |  |  |  |  |
| TOTP enrolment + sign-in + backup code |  |  |  |  |  |  |
| Social sign-in (Google / GitHub) |  |  |  |  |  |  |
| Create organization, invite, accept invitation |  |  |  |  |  |  |
| Projects: create / search / edit / delete |  |  |  |  |  |  |
| Consent banner + settings dialog |  |  |  |  |  |  |
| Mobile navigation menu, forms usable with the on-screen keyboard | — | — | — | — |  |  |
| Keyboard-only navigation and focus rings |  |  |  |  |  |  |

## Notes per browser

Passkey availability depends on OS settings: Safari asks for iCloud Keychain; Firefox supports passkeys on recent versions. Record every ⚠️ here and in the relevant guide (usually the auth guide for passkeys).
