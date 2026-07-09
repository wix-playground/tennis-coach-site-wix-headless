# Tennis Coach Wix Headless Showcase

This is a public showcase for building an agent-generated customer UI on top of Wix Headless.
It uses Astro with the Wix managed headless integration and Wix Bookings to power a private
tennis coaching experience.

## What it demonstrates

- Wix Headless managed Astro project structure
- Public service discovery from Wix Bookings
- Date and time-slot selection from Wix availability
- Member login before booking creation
- Member self-service for upcoming bookings
- Reload-safe booking confirmation pages
- Loading, empty, and error states around Wix service calls

## Tech stack

- [Astro](https://astro.build/)
- [Wix Headless](https://dev.wix.com/docs/go-headless)
- [Wix SDK](https://dev.wix.com/docs/sdk)
- [Wix Bookings](https://dev.wix.com/docs/sdk/backend-modules/bookings)
- Tailwind CSS

## Getting started

Install dependencies:

```bash
yarn install
```

Connect to Wix and pull local environment values:

```bash
yarn wix login
yarn env pull
```

Start the Wix development server:

```bash
yarn dev
```

Build the project:

```bash
yarn build
```

Preview a built project:

```bash
yarn preview
```

## Wix setup

This repository is intended to be connected to a Wix managed headless site with Bookings enabled.
The app expects bookable Wix Booking services to exist in the connected site.

Wix-managed credentials are created and pulled by the Wix CLI. Keep local environment files out
of source control; use `.env.example` only as a reminder that real `.env*` files are private.

## Project structure

- `src/pages` contains the homepage, booking flow, confirmation, and account pages.
- `src/components` contains the UI pieces used by the booking flow.
- `src/utils/booking-service.ts` centralizes Wix Bookings calls and mapping.
- `src/utils/auth.ts` reads the Wix member session cookie for protected pages.
- `docs/adr` and `docs/plans` capture the product and architecture decisions behind the showcase.

## Need help?

For Wix documentation and support, check out:

- [Wix Headless Documentation](https://dev.wix.com/docs/go-headless)
- [Wix SDK Documentation](https://dev.wix.com/docs/sdk)
- [Community on Discord](https://discord.gg/n6TBrSnYTp)
