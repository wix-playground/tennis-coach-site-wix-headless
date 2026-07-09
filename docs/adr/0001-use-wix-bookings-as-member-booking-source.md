# Use Wix Bookings as the member booking source

The Members Area will render and manage upcoming bookings from Wix Bookings, using the signed-in member identity and the Bookings extended reader APIs, instead of maintaining a custom booking registry. We considered storing booking references in a Wix Data collection, but that would duplicate ownership of booking state and risk drift; Wix Bookings already owns booking status, revision, cancellation, rescheduling, and allowed customer actions.

## Considered Options

- Query Wix Bookings directly for the signed-in member's upcoming bookings.
- Store a custom member booking registry and use it to drive the Members Area.

## Consequences

- The Members Area depends on Wix Bookings reader/writer APIs for listing, canceling, and rescheduling.
- Booking state is not duplicated in app-owned storage.
- Existing booking policy and allowed-action logic come from Wix Bookings.
