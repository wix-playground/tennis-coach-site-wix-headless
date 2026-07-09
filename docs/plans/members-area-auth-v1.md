# Members Area Auth v1 Plan

## Scope

Add required member authentication and a Members Area for managing upcoming single-session bookings.

## Decisions

- Homepage remains public.
- `/schedule`, `/confirmation`, and `/members` require a signed-in Member.
- Authentication uses Wix hosted auth with open self-signup.
- `/schedule` is the single booking auth boundary.
- Bundles, paid memberships, pricing plans, and online checkout are out of scope for v1.
- All v1 bookings are Single Sessions paid in person.
- Booking contact UI shows only missing member fields, plus always shows Training Location and optional notes.
- Confirmation is reload-safe: `/confirmation?bookingId=...`.
- Members Area shows Upcoming Bookings only.
- Members can cancel with confirmation and reschedule same-service bookings when Wix Bookings allows the action.
- Wix Bookings remains the source of truth for booking state.

## Implementation Steps

1. Remove pricing-plan and bundle UI.
   - Remove Membership training sections from homepage.
   - Remove membership plan selector from schedule flow.
   - Remove Pricing Plans checkout code paths and unused imports.

2. Add member auth plumbing.
   - Configure Wix hosted auth for the Astro app.
   - Add login, signup, logout, and auth callback routes as needed by the Wix auth flow.
   - Add route guards for `/schedule`, `/confirmation`, and `/members`.
   - Preserve the originally requested URL through login.

3. Update navigation.
   - Signed-out visitors see Login / Sign up actions.
   - Signed-in Members see Members Area and Logout.
   - Existing Book CTAs continue to link to `/schedule`.

4. Update booking creation.
   - Require a signed-in Member before rendering the booking flow.
   - Use member profile data to hide known contact fields.
   - Collect missing required contact fields, Training Location, and optional notes.
   - Create a single-session Wix Booking immediately.
   - Redirect to `/confirmation?bookingId=...`.

5. Replace transient confirmation state.
   - Stop relying on `sessionStorage` for booking confirmation.
   - Load the booking by `bookingId`.
   - Verify the booking belongs to the signed-in Member.
   - If missing or unauthorized, redirect to `/members`.

6. Build Members Area.
   - Query Wix Bookings extended reader APIs for the signed-in Member's Upcoming Bookings.
   - Filter out past and canceled bookings.
   - Render empty state when there are no Upcoming Bookings.
   - Show Cancel and Reschedule only when `allowedActions` permits.

7. Add cancellation flow.
   - Require an explicit confirmation step.
   - Show booking date, time, service, and available policy/fee information.
   - Call Wix Bookings cancel API with the current booking revision.
   - Return to `/members` and refresh the list.

8. Add reschedule flow.
   - Keep the same service.
   - Let the Member choose a new date/time from service availability.
   - Call Wix Bookings reschedule API with the booking ID, new slot, and current revision.
   - Return to `/members` and show the updated booking.

9. Validate.
   - Run TypeScript/build validation.
   - Verify pricing-plan dependencies are removed only if no remaining code imports them.
   - Manually check protected-route redirects, booking creation, confirmation reload, members list, cancel confirmation, and reschedule flow.

## Out of Scope

- Booking history.
- Paid training plans.
- Online checkout.
- Admin dashboard changes.
- Custom booking registry.
