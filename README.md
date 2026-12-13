# Festo - Event Booking Platform

Festo is a full-stack web application for discovering upcoming events and booking tickets. Visitors can search events and view availability. Registered users can book and manage their own bookings, while administrators can create, edit, delete, and add seats to events.

## What you can do

- Browse upcoming events and search by event name, venue, category, dates, and ticket price.
- Register, sign in, and use role-based access for user and administrator features.
- Book tickets and see remaining seat availability.
- View and cancel eligible bookings.
- Manage events as an administrator.
- Add seats to an existing event.
- Prevent overselling by reserving seats with an atomic database update.

## Screenshots

### Homepage

![Festo homepage](docs/screenshots/homepage.png)

### Event search and listings

![Festo event search and listings](docs/screenshots/events.png)

### Sign-in page

![Festo sign-in page](docs/screenshots/login.png)

## Technology

| Area | Tools |
| --- | --- |
| Frontend | React, Vite, React Router, Tailwind CSS, Axios |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| Backend tests | Jest, Supertest |

## Project layout

```text
backend/
  src/
    config/         Database and environment configuration
    controllers/    Authentication, event, and booking logic
    middleware/     Authentication, admin checks, and error handling
    models/         User, event, and booking schemas
    routes/         REST API routes
    seeder/         Development user seeder
  tests/            Backend test suites
frontend/
  src/
    components/     Shared and admin UI components
    context/        Authentication state
    pages/          Application pages
    services/       API client
  vite.config.js    Development server and API proxy
docs/
  screenshots/      Application screenshots
prompts/
  project-prompt-history.md  Curated summary of project prompts
```

## Run locally

### Requirements

- Node.js 18 or newer and npm.
- MongoDB running locally, or a MongoDB connection string.

### 1. Configure and run the backend

Open a terminal in the project folder:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

If you use Bash instead of PowerShell, use `cp .env.example .env` for the copy step.

Edit `backend/.env` and set at least:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/event_booking
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRATION=1d
```

Start the API:

```powershell
npm run dev
```

The API runs at `http://localhost:5000`. Visit `http://localhost:5000/` to check that the server responds.

### 2. Run the frontend

Open a second terminal in the project folder:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173`. Vite forwards `/api` requests to the backend at `http://localhost:5000`.

For a production frontend build:

```powershell
npm run build
npm run preview
```

Run these commands from `frontend/`.

## Environment variables

| Variable | Example/default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Backend port. |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/event_booking` | MongoDB connection used by the backend. |
| `JWT_SECRET` | No production-safe value; set your own | Secret used to sign authentication tokens. |
| `JWT_EXPIRATION` | `1d` | Token lifetime. |
| `CORS_ORIGIN` | `http://localhost:5173` | Included in the environment template. The current CORS middleware uses a hard-coded allowlist in `backend/src/app.js`, so changing this value alone does not change the allowed origin. |
| `MONGO_TEST_URI` | `mongodb://127.0.0.1:27017/event_booking_test` | Test database example included in the template. The current test suite does not reference this variable. |
| `VITE_API_URL` | `/api` | Optional frontend API base URL. Leave unset for the Vite development proxy. |

Do not use a default or example JWT secret in a deployed environment. Use a long, unique secret and keep `.env` files out of source control.

## Seed development users

The seeder creates user accounts; it does not create events. Run it from `backend/` after setting `MONGO_URI`:

```powershell
npm run seed
```

Development accounts:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@test.com` | `admin1234` |
| User | `john@test.com` | `john1234` |
| User | `alice@test.com` | `alice1234` |

These are local development credentials only. Do not use them in production. The `admin2@test.com` account is assigned a random password the first time it is created; the seeder keeps that password on later runs.

## API overview

Protected routes accept a JWT in the `Authorization: Bearer <token>` header. The API also supports the authentication cookie set at sign-in.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create an account with `name`, `email`, and `password`. |
| `POST` | `/api/auth/login` | Public | Sign in with `email` and `password`. |
| `GET` | `/api/events` | Public | List upcoming events. |
| `GET` | `/api/events/search` | Public | Search upcoming events. |
| `POST` | `/api/events/:id/book` | Signed-in user | Book tickets using `{ "tickets": 2 }`. |
| `GET` | `/api/bookings/me` | Signed-in user | List the current user's bookings. |
| `POST` | `/api/bookings/:id/cancel` | Booking owner | Cancel a booking before its event starts. |
| `POST` | `/api/events` | Admin | Create an event. |
| `PUT` | `/api/events/:id` | Admin | Update an event. |
| `DELETE` | `/api/events/:id` | Admin | Delete an event. |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats using `{ "seats": 10 }`. |

Event search accepts these optional query parameters:

```text
name, venue, category, startDate, endDate, minPrice, maxPrice
```

Supported categories are `concert`, `conference`, `sports`, and `theatre`. Event creation requires `eventCode`, `name`, `artist`, `venue`, `category`, `dateTime`, `ticketPrice`, and `totalSeats`. Use an ISO 8601 date-time value for `dateTime`; it must be in the future.

## Tests and verification

Run the backend test suite from `backend/`:

```powershell
npm test
```

### Test report

Run on 2026-12-13:

| Result | Count |
| --- | ---: |
| Test suites passed | 4 of 5 |
| Tests passed | 63 of 65 |
| Tests failed | 2 |

`app.test.js`, `auth.test.js`, `booking.test.js`, and `event.test.js` passed. `models.test.js` had two failures:

1. The password-hashing test exceeded Jest's 5-second timeout.
2. The duplicate-event-code test expects `res.body.error`, but the current error handler returns the message in `res.body.message`.

The frontend production build also completed successfully with `npm run build` from `frontend/`.

## My AI Usage

### AI tool used

I used **GitHub Copilot in Visual Studio Code** (the Copilot SDK assistant) while building and documenting Festo. I did not use ChatGPT, Gemini, or other AI tools for the work described here.

### How I used it

I used Copilot as a coding and documentation assistant to:

- Investigate login errors and review authentication-related code.
- Plan and implement safer seat reservation logic for concurrent event bookings.
- Improve the event, login, registration, and admin user interfaces, including the Festo visual theme and homepage hero.
- Review frontend performance and suggest focused checks for the booking and event flows.
- Clarify local setup instructions, summarize test results, and draft this README.

Example prompts included asking why a login request returned HTTP 400, how to prevent concurrent bookings from overselling seats, and how to make the interface feel more polished without using blue.

### Reflection

Copilot helped me move faster when exploring unfamiliar code, comparing implementation options, and improving the interface. It was most useful as an interactive assistant: I could provide project context, inspect the suggested changes, and refine them to fit the existing app. Its suggestions still needed careful review; they were not always fully accurate or ready to use. I checked changes against the source, visually reviewed the frontend, and ran the available build and backend tests. The test report above records the failures found during that run rather than treating AI-generated suggestions as verified.
