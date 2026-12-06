# Accessibility (WCAG 2.2 AA)

## Automated checks

- `e2e/a11y.spec.ts` runs axe on public routes in English and French in light and dark themes, plus signed-in organization, account, and admin pages in both themes. Serious and critical violations fail; lower-impact findings are attached to the test as advisories.
- `src/styles/contrast.test.ts` checks text contrast at 4.5:1 and focus-ring contrast at 3:1 against the CSS theme tokens.
- When Storybook is configured, use its accessibility panel when reviewing component stories.

## Manual release checklist

Keyboard only:

- [ ] Tab order is logical on home, sign-up, sign-in, passkey autofill, 2FA, organization switcher, invitations, members, and project forms.
- [ ] Focus is always visible; dialogs trap focus and return it when closed.
- [ ] Escape closes dialogs, menus, and consent settings.
- [ ] Every interactive control is a button or link.

Screen reader (NVDA on Windows or VoiceOver on macOS):

- [ ] Page title and one `<h1>` per page; headings descend without gaps.
- [ ] Landmarks include banner, navigation, main, and contentinfo.
- [ ] Form errors are announced and associated with their fields; required fields are identified.
- [ ] Toasts and loading states are announced politely without stealing focus.
- [ ] Icon-only buttons have accessible names; decorative icons are hidden.

Visual:

- [ ] At 200% zoom and 320 px width, content reflows without horizontal scrolling or clipping.
- [ ] Reduced motion is respected; meaning is not conveyed by colour alone.

## Known issues

- The manual NVDA/VoiceOver release checklist has not yet been completed; automated checks do not replace it.

## Rules for new UI

Use semantic `<button>` and `<a>` elements, label every control, never remove focus outlines without a replacement, and keep theme tokens in the shared stylesheets so the contrast test can verify them.
