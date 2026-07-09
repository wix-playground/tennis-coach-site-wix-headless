# Tennis Coaching

This context describes the customer-facing booking and member self-service experience for the tennis coaching site.

## Language

**Member**:
A signed-in site customer who can book and manage their own tennis sessions.
_Avoid_: User

**Booking Details**:
The contact and session-specific information needed to create a **Booking**.
_Avoid_: Profile details

**Training Location**:
The court, club, or neighborhood requested for a specific **Booking**.
_Avoid_: Address

**Booking**:
A reserved tennis session for a specific service and time.
_Avoid_: Appointment, reservation

**Single Session**:
A one-off tennis session paid for outside the site.
_Avoid_: Bundle, package, pricing plan

**Upcoming Booking**:
A non-canceled **Booking** whose start time is in the future.
_Avoid_: Future appointment

**My Account**:
The signed-in self-service area where a **Member** manages upcoming bookings.
_Avoid_: Members Area, profile portal

**Booking Flow**:
The flow where a visitor selects a service and time, then signs in as a **Member** before creating a booking.
_Avoid_: Schedule page

**Booking Confirmation**:
A reload-safe view of a newly created **Booking** for the signed-in **Member**.
_Avoid_: Session confirmation

**Cancellation**:
A confirmed request to cancel an existing **Booking**.
_Avoid_: Delete booking

**Reschedule**:
A change to the time of an existing **Booking** while preserving the booking record.
_Avoid_: Cancel and rebook

## Relationships

- A **Member** can have zero or more **Upcoming Bookings**.
- An **Upcoming Booking** belongs to exactly one **Member**.
- **My Account** shows **Upcoming Bookings** only.
- Any visitor can become a **Member** through self-signup.
- A **Booking** is for a **Single Session** in v1.
- The **Booking Flow** starts at `/schedule`; service and time discovery is public, while creating a **Booking** requires a **Member**.
- A **Booking Confirmation** references a specific **Booking** and requires a **Member**.
- **Booking Details** are requested only when required information is missing from the **Member** profile or is specific to the session.
- A **Training Location** belongs to exactly one **Booking** and is collected for every new booking.
- A **Cancellation** applies to exactly one **Booking** and requires explicit confirmation.
- A **Reschedule** applies to exactly one **Booking** and keeps the same service.

## Example Dialogue

> **Dev:** "When a **Member** reschedules an **Upcoming Booking**, should we cancel it and create another **Booking**?"
> **Domain expert:** "No. **Reschedule** means moving the existing **Booking** to a new time for the same service."

## Flagged Ambiguities

- "Manage bookings" means a **Member** can cancel or reschedule their own **Upcoming Bookings**, subject to Wix booking policy.
- "Booking management" does not include past or canceled booking history in v1.
- "Membership" was used for both authentication and paid pricing plans. Resolved: **Member** means signed-in customer; paid plans are out of scope for v1.
- "Members Area" is old language. Resolved: the customer-facing self-service page is **My Account**.
- "Bundles" and pricing plans are out of scope for v1. Resolved: all bookings are **Single Sessions** paid in person.
- "Booking contact details" are not a full editable profile form. Resolved: show only missing **Booking Details** or session-specific fields.
- "Preferred court/location" is a **Training Location**, not member profile data.
- "Confirmation" is not browser session state. Resolved: **Booking Confirmation** is tied to a persisted **Booking**.
