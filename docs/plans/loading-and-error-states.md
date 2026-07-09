# Loading and Error States Plan

## Scope

Add consistent loading, error, retry, and disabled-control behavior across the customer-facing Booking Flow, homepage service pricing, Booking Confirmation, Members Area, Cancellation, and Reschedule flows.

## Decisions

- Empty states and error states are always separate.
- Recoverable API failures stay in place with a retry action.
- Missing, invalid, or unauthorized Booking state redirects to the Members Area.
- Preserve valid upstream progress and clear stale downstream choices.
- Reads block only the affected panel or content area.
- Mutations lock the whole affected flow or form area.
- Mutation requests disable every control that could change the target Booking or selected slot.
- Use shared UI pieces and local async state, not a global state or fetch abstraction.
- Keep protected reads server-rendered and add page-level server-rendered error states.
- Homepage service pricing failures degrade only the services/pricing section.
- User-facing error copy is operation-specific and hides technical details.
- Guard the Booking Flow against stale async responses.
- Add an event-based Booking Flow submitting state so separate components can disable while a Booking request is in flight.

## Error Copy

- Services: "Services could not be loaded. Try again."
- Availability: "Available times could not be loaded. Try again."
- Create Booking: "We could not request this session. Please try again."
- Members Area: "Upcoming bookings could not be loaded. Try again."
- Cancel: "This booking could not be canceled. Please try again."
- Reschedule: "This booking could not be rescheduled. Please try again."
- Booking Confirmation: "Booking details could not be loaded. Try again."
- Homepage services/pricing: "Services and pricing could not be loaded. Please try again later."

Technical exception details should be logged, not shown in the UI.

## Implementation Steps

1. Preserve error semantics in the booking service layer.
   - Change `getAvailableSlots()` so API failures throw instead of returning an empty array.
   - Keep empty arrays only for successful calls with no returned slots.
   - Keep logging for diagnostics where useful.

2. Add small shared UI helpers.
   - Reuse `Panel.astro`, `EmptyState.astro`, `ErrorMessage.astro`, and `LoadingSpinner.astro`.
   - Add lightweight client-side DOM helper functions only if repeated inline error or retry blocks become noisy.
   - Avoid adding React, a global store, or a generic fetch wrapper.

3. Add Booking Flow submitting coordination.
   - Extend `event-utils.ts` with a Booking Flow submitting event.
   - `BookingForm.astro` dispatches submitting `true` before `createBooking()`.
   - `BookingForm.astro` dispatches submitting `false` only on failure, because success redirects.
   - `SessionType.astro`, `DatePicker.astro`, and `TimeSlots.astro` listen and disable controls while submitting.

4. Harden the schedule Booking Flow.
   - `SessionType.astro` shows loading, empty, and error states separately.
   - `SessionType.astro` offers retry when services fail.
   - `TimeSlots.astro` shows loading, empty, and error states separately.
   - `TimeSlots.astro` offers retry when availability fails.
   - `TimeSlots.astro` uses request sequencing so stale availability responses cannot overwrite the latest service/date selection.
   - Changing service or date clears the selected time and dependent Booking Details summary.
   - `BookingForm.astro` replaces `alert()` with inline error UI.
   - `BookingForm.astro` keeps typed Booking Details after create failure.
   - `BookingForm.astro` disables its full form while create Booking is in flight.

5. Harden server-rendered protected pages.
   - `account.astro` catches Upcoming Bookings load failures and renders a page-level retry state.
   - `confirmation.astro` catches Booking lookup failures and renders a page-level retry state.
   - `cancel.astro` catches Booking lookup and Cancellation failures.
   - `reschedule.astro` catches Booking lookup, availability lookup, and Reschedule failures.
   - Missing, invalid, or unauthorized Booking state continues to redirect to the Members Area.

6. Add mutation double-submit protection.
   - Disable Cancellation action buttons while cancel is submitting.
   - Disable Reschedule date/time controls and submit while reschedule is submitting.
   - Prefer small inline scripts for form disabling on server-rendered forms.

7. Degrade the homepage service section only.
   - Wrap homepage `getBookableServices()` in `try/catch`.
   - Render the homepage shell and static content even when services fail.
   - Render a services/pricing section error instead of failing the whole page.

8. Validate.
   - Run TypeScript/build validation.
   - Manually verify service load failure, availability failure, stale availability response behavior, create Booking failure, Members Area load failure, Cancellation failure, Reschedule failure, and homepage service failure.
   - Verify disabled controls prevent duplicate mutations and prevent changing selected service/date/time during create Booking.

## Out of Scope

- Moving protected page reads to client-side fetching only to show spinners.
- Adding a global state library.
- Adding a custom booking registry.
- Exposing raw Wix/API errors to Members.
- Changing domain language in `CONTEXT.md`.
- Adding an ADR for this interaction policy.
