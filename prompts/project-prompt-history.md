# Festo Project Prompt History

> This is a curated summary of the project prompts available in the conversation context, not a verbatim transcript. Some earlier turns were omitted or summarized, so this list may not be exhaustive.

## Backend and core functionality

- Investigate why login requests return HTTP 400, using the authentication controller and user model.
- Prevent concurrent bookings from overselling event seats with an atomic conditional update, and return clear errors when an event is unavailable.
- Build the core app flows: authentication, protected routes, event discovery and filtering, bookings, and admin event management.
- Troubleshoot admin event create, update, delete, and add-seat actions.
- Explain how to sign in as a seeded administrator and why the second seeded admin account may not have a known password.
- Add a CORS origin and investigate frontend API proxy connection errors.
- Consider whether event and booking state should use contexts alongside authentication state.

## Frontend, UI, and branding

- Improve the admin event form and the login, registration, and events pages for a better user experience.
- Open event editing directly from the admin action and use plus/minus controls for ticket quantity.
- Review frontend performance and check that existing behavior works correctly.
- Rebrand the application as Festo and use the tagline "Every celebration, one destination."
- Explore a gold-and-black theme, then remove blue and try lighter pink-and-purple shades.
- Refine the homepage hero using the supplied Festo design reference, including its navigation, event preview card, warm stage lighting, and decorative sparkle.

## Documentation and workflow

- Provide detailed, professional commit messages.
- Create a comprehensive README with local setup steps, application screenshots, an AI-usage section, and test results.
- Add a project prompt history to this folder.
