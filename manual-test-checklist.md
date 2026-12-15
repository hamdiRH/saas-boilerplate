# Manual test checklist

A complete walk through the app for a human tester. Automated tests (`pnpm test`, `pnpm e2e`) cover much of this; this list is for the things that need eyes, a real browser and real devices.

## Before you start

1. `pnpm db:reset` is optional; `pnpm db:migrate` is enough on a fresh database.
2. `pnpm db:seed:full` loads every account and edge case below. It refuses to run on a non-local database. It is safe to run again.
3. `pnpm dev`, then open <http://localhost:3000>.
4. Emails are printed in the terminal when `EMAIL_TRANSPORT=console`. Copy verification, reset and magic links from there.
5. Sign-in is rate limited. If you see "Too many requests", wait a minute or delete the rows of the `rate_limit` table.

Every seeded account uses the password `Demo-Password-123`.

| Account | What it is for |
| --- | --- |
| `admin@example.com` | Platform admin: `/admin`, ban, role change, impersonation |
| `demo@example.com` | Owner of **Demo workspace** (25 projects, invitations, 3 sessions, 3 push devices) and **Twin Owners Ltd** |
| `teammate@example.com` | Plain member of Demo workspace and Acme Corp, second owner of Twin Owners Ltd |
| `manager@example.com` | Organization admin of Demo workspace and Acme Corp, owner of Empty Co |
| `multi@example.com` | Owner of Acme Corp, member of Demo, admin of Other Co, member of Globex (organization switcher) |
| `other@example.com` | Owner of Other Co and Globex (tenant isolation) |
| `noorg@example.com` | No organization, with one pending invitation to Acme Corp |
| `unverified@example.com` | Email not verified |
| `banned@example.com` | Permanently banned |
| `tempban@example.com` | Banned until tomorrow |
| `expiredban@example.com` | Ban already expired, can sign in |
| `unicode@example.com` | Name with accents, Chinese characters and an emoji |
| `user01@example.com` to `user45@example.com` | Bulk users for admin pagination and search |

Organizations: `demo`, `other-co`, `acme-corp`, `empty-co`, `twin-owners`, `globex`.

Tick a box only when you saw the expected result. Note the browser and device next to any failure.

## 1. Marketing site

- [ ] Home `/` loads, no console errors, images and fonts load
- [ ] Pricing, About, Contact, Terms, Privacy and Cookies pages load from the header and footer links
- [ ] Contact form: empty submit shows field errors; valid submit shows success; the message goes through the email transport (terminal log with `EMAIL_TRANSPORT=console`)
- [ ] Contact form rejects an invalid email and an overlong message
- [ ] Unknown URL such as `/does-not-exist` shows the 404 page with a way back home
- [ ] `/sitemap.xml`, `/robots.txt` and `/api/health` respond
- [ ] Sharing a page shows the Open Graph and Twitter image

## 2. Language, theme and layout

- [ ] Language switcher changes English to French and back, and the choice survives a reload
- [ ] French pages have no missing or raw translation keys (look for text such as `auth.signIn.title`)
- [ ] Dates and numbers follow the language
- [ ] Theme switch: light, dark, system. The choice survives a reload and there is no flash of the wrong theme
- [ ] Layout is usable at 360, 768 and 1280 px wide, with no horizontal scroll
- [ ] Keyboard only: Tab reaches every control in a sensible order, focus is always visible, Escape closes dialogs
- [ ] Zoom to 200%: nothing is cut off

## 3. Cookie consent and analytics

- [ ] On first visit the banner appears. Nothing non-essential loads before a choice (Network tab: no PostHog calls)
- [ ] Reject all keeps analytics off after reload
- [ ] Accept all turns analytics on
- [ ] "Cookie settings" in the footer reopens the dialog and lets you change the choice
- [ ] The banner does not return after a choice

## 4. Sign up

- [ ] Weak password shows the strength meter and is rejected
- [ ] Mismatched or empty fields show errors in the right language
- [ ] A valid sign up asks you to check your email (link in the terminal)
- [ ] Signing in before verifying is refused with "Email not verified"
- [ ] The verification link verifies the account and lands you in the app
- [ ] A personal workspace is created automatically on first sign in
- [ ] Sign up with an email that already exists does not reveal that the account exists
- [ ] Resend verification email works and is rate limited

## 5. Sign in and sign out

- [ ] `demo@example.com` signs in and lands on the dashboard
- [ ] Wrong password shows a generic error
- [ ] `unverified@example.com` is refused and offered a resend link
- [ ] `banned@example.com` and `tempban@example.com` are refused with the ban message
- [ ] `expiredban@example.com` signs in normally
- [ ] `unicode@example.com` shows the full name correctly in the header, profile and members list
- [ ] Six quick wrong attempts trigger the rate limit message
- [ ] Sign out returns to the public site and `/dashboard` redirects to sign in
- [ ] After signing in from a deep link such as `/dashboard/demo/projects`, you return to that page
- [ ] Magic link sign in works (link in the terminal) if enabled
- [ ] Social buttons appear only for configured providers and complete the round trip
- [ ] Passkey sign in works on a device with a platform authenticator

## 6. Forgot and reset password

- [ ] Forgot password with a known and an unknown email shows the same message
- [ ] The reset link opens the reset form; an expired or reused link shows a clear error
- [ ] After reset the old password fails and the new one works
- [ ] Other sessions are signed out after a reset

## 7. Dashboard and organizations

- [ ] `demo@example.com` lands on Demo workspace with the correct name and role
- [ ] Organization switcher lists the right organizations for `multi@example.com` (4) and switching changes the URL and data
- [ ] `noorg@example.com` sees the empty onboarding and can create an organization
- [ ] The pending invitation for `noorg@example.com` can be accepted (`/accept-invitation`) and the organization then appears
- [ ] Create organization: name and slug validation, reserved slugs such as `admin` are rejected, duplicate slug is rejected
- [ ] `empty-co` (sign in as `manager@example.com`) shows the empty state with a create project call to action
- [ ] Opening `/dashboard/other-co` as `demo@example.com` shows a 404, not the data (repeat for `globex`, `empty-co`)

## 8. Projects

Use `demo@example.com` on `demo`.

- [ ] List shows 10 per page and 3 pages, pagination links work and the page number stays in the URL
- [ ] Search finds a project by name and shows a no results message when nothing matches
- [ ] Archived projects are labelled and the very long name does not break the layout
- [ ] The project named `<script>alert("xss")</script>` is shown as text and no alert appears
- [ ] The emoji and CJK project name renders correctly
- [ ] Create project: empty name rejected, valid project appears at the top
- [ ] Edit name and description, archive and restore
- [ ] Delete asks for confirmation and removes the project
- [ ] As `teammate@example.com` (member): can create and edit, cannot delete
- [ ] Project URLs from another organization return 404 (try a Globex project id while signed in as `demo@example.com`)

## 9. Members and invitations

Use `demo@example.com` on `demo`, then `manager@example.com` and `teammate@example.com`.

- [ ] Members table shows owner, admin (`manager`), members and their roles
- [ ] Pending invitations show `invitee.pending`, `invitee.admin`; the expired one is marked or hidden; rejected and canceled ones are not pending
- [ ] Invite a new email as member: appears as pending, email appears in the terminal
- [ ] Inviting an email that is already a member or already invited shows an error
- [ ] Cancel and resend an invitation
- [ ] Accept an invitation in a fresh browser profile via the emailed link, including with a different signed in account (expect a clear error)
- [ ] Change a member's role between member and admin
- [ ] Remove a member and check they lose access immediately
- [ ] Admin (`manager`) cannot change or remove the owner or other admins
- [ ] Owners cannot be assigned through invitations or role change
- [ ] The last owner cannot leave or be demoted
- [ ] Member (`teammate`) sees the members list without management controls

## 10. Organization settings

- [ ] Rename the organization; the header and switcher update
- [ ] Admin (`manager`) can edit settings but does not see delete
- [ ] Member does not see edit controls and the direct URL is refused for write actions
- [ ] Transfer ownership on `twin-owners` as `demo@example.com`: confirmation required, new owner is shown, audit entry is written
- [ ] Delete organization asks you to type the name, removes it and its projects, and redirects to a remaining organization

## 11. Account

Use `demo@example.com`.

- [ ] Profile: change the name and see it everywhere
- [ ] Change email sends a confirmation and keeps the old email until confirmed
- [ ] Change password: wrong current password rejected, success signs out other sessions if offered
- [ ] Security score reflects the enabled protections
- [ ] Sessions list shows the 3 seeded sessions plus the current one, marks the current one, and revoking another session removes it
- [ ] Two factor: set up with an authenticator app, confirm with a code, then sign out and sign in with a code
- [ ] Backup codes are shown once, can be regenerated, and one signs you in once
- [ ] Wrong two factor code is refused and repeated failures lock the attempt
- [ ] Add and remove a passkey
- [ ] Connected accounts list and unlink work (social providers if configured)
- [ ] Re-authentication notice appears before sensitive changes when the session is old
- [ ] Delete account asks for confirmation and password, signs out and the account can no longer sign in

## 12. Notifications and PWA

- [ ] Notifications page lists the 3 seeded push devices; removing one works
- [ ] Enable push in the browser: permission prompt, device appears, test notification arrives
- [ ] Disable push removes the device
- [ ] PWA page shows install status; the install prompt appears on a supported browser and the installed app opens standalone
- [ ] Go offline (DevTools): the offline banner appears and a cached page still loads
- [ ] Back online: banner disappears
- [ ] After deploying a new build, the update toast appears and reloading applies it

## 13. Platform admin

Use `admin@example.com`.

- [ ] `/admin` loads for the admin and is refused (404 or redirect) for `demo@example.com`
- [ ] Users list: 20 per page, about 3 pages, search by name and by email works
- [ ] Banned and unverified users are labelled
- [ ] User detail shows the user's sessions and status
- [ ] Ban with a reason, then unban; the banned user is refused at sign in and signed out immediately
- [ ] Temporary ban shows its expiry
- [ ] Change a user's platform role and back
- [ ] Revoke all sessions of `demo@example.com`; that user is signed out on the next request
- [ ] Impersonate `demo@example.com`: banner is visible on every page, you see their data, "Stop impersonating" returns you to admin
- [ ] An admin cannot ban themselves or another platform admin, and cannot impersonate themselves
- [ ] Each of these actions is written to the audit log (the seed also includes 9 sample entries)

## 14. Security checks

- [ ] Signed out, every `/dashboard/...` and `/admin/...` URL redirects to sign in
- [ ] A member cannot call owner or admin actions by editing the request (try deleting a project as `teammate@example.com`)
- [ ] Response headers contain CSP, `X-Content-Type-Options`, frame protection and HSTS in production mode
- [ ] No CSP violations in the console while using each page above
- [ ] Cookies are `HttpOnly` and `SameSite`, and `Secure` in production
- [ ] Error pages never show stack traces or secrets

## 15. Errors and resilience

- [ ] Stop the database while the app runs: pages show the friendly error view and `/api/health` reports a problem; after restart everything recovers
- [ ] Submit a form twice quickly: only one record is created
- [ ] Slow network (DevTools Slow 3G): loading skeletons appear and nothing is clickable twice
- [ ] Browser back and forward behave normally after creating and deleting items

## 16. Cross browser and device

Repeat sections 4, 5, 7, 8 and 12 on:

- [ ] Latest Chrome or Edge on desktop
- [ ] Latest Firefox on desktop
- [ ] Safari on macOS or iOS
- [ ] Android Chrome (also install the PWA)

## Resetting between rounds

```bash
pnpm db:reset
pnpm db:seed:full
```

`pnpm db:reset` already runs the small `pnpm db:seed`; running `pnpm db:seed:full` afterwards adds the rest. Both are safe to repeat.

## Sign off

| Area                             | Tester | Date | Result |
| -------------------------------- | ------ | ---- | ------ |
| Public site and i18n             |        |      |        |
| Auth                             |        |      |        |
| Organizations, members, projects |        |      |        |
| Account, security and PWA        |        |      |        |
| Platform admin                   |        |      |        |
| Cross browser                    |        |      |        |
