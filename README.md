# MediFind

MediFind is a full-stack pharmacy discovery and medicine
request application built as a technical case project.

It connects users looking for medication with participating
pharmacies. Users can search medicines, request availability,
review pharmacy responses, reserve available products, and
manage their medication routines.

Pharmacies can respond to requests, suggest equivalent
medicines, manage reservations, and track fulfillment metrics.

> **Disclaimer:** MediFind is a demonstration application,
> not a medical service. Pharmacy names, addresses, duty
> schedules and seeded medicine data are fictional. No
> availability information should be relied upon for
> real-world medical decisions.

## 1. Technology Stack

### Backend
- Java 21
- Spring Boot
- Spring Web MVC and Spring Security
- Spring Data JPA
- PostgreSQL 17
- Flyway database migrations
- JWT-based authentication
- Maven

### Mobile and Web
- React Native
- Expo SDK 58
- TypeScript
- Expo Location
- Expo Notifications
- React Native Web

### Infrastructure
- Docker Compose for PostgreSQL
- REST API communication between backend and client

## 2. Architecture

The application follows a client-server architecture.

    Expo / React Native Client
                |
                | HTTP / JSON
                v
       Spring Boot REST API
                |
       Service / Business Logic
                |
       Spring Data JPA
                |
                v
          PostgreSQL 17

Backend responsibilities include authentication,
authorization, medicine requests, pharmacy responses,
reservations, medication plans and business rules.

The mobile client handles user interactions, local
notification scheduling, optional location access and
presentation of API results.

Database changes are versioned using Flyway migrations
in:

    backend/src/main/resources/db/migration/

## 3. Main Features

### User

- Register and sign in using a user account.
- Search the demo medicine catalog.
- Browse participating pharmacies.
- Filter pharmacies by current on-duty status.
- Search pharmacies by name, district or address.
- Optionally grant location access to see approximate
  distances and location-based ordering.
- Open Google Maps for directions.
- Submit medicine availability requests.
- View replies from pharmacies.
- Reserve an available medicine or an offered equivalent.
- View and cancel eligible reservations.
- Create medication plans and track medication intake.
- Monitor remaining medicine stock.
- Receive locally scheduled medication reminders
  on supported devices.

### Pharmacy

- Sign in with a pharmacy account.
- View incoming requests within the supported area.
- Respond with:
  - AVAILABLE
  - UNAVAILABLE
  - EQUIVALENT
- Suggest an alternative catalog medicine where applicable.
- View reservations associated with the pharmacy.
- Mark collected reservations as fulfilled.
- View fulfillment and performance indicators.

## 4. Request and Reservation Workflow

1. A user submits a request for a medicine.
2. Eligible pharmacies review the request.
3. A pharmacy responds with availability information.
4. If an equivalent is offered, the user can review the
   suggested alternative.
5. The user can reserve an available offer.
6. The request is closed after a successful reservation.
7. The reservation becomes ACTIVE for 60 minutes.
8. A reservation may be fulfilled, cancelled or expired
   according to its state and business rules.

The backend enforces request and reservation transitions.
The application also prevents the same pharmacy from
responding more than once to the same request.

Reservation expiration is managed on the backend rather
than relying solely on the client interface.

## 5. Local Setup

### Prerequisites

Install the following:

- Java 21
- Docker Desktop with Docker Compose
- Node.js and npm
- A mobile device with Expo Go, or a supported simulator
- Git

### Step 1: Clone the repository

    git clone <YOUR_REPOSITORY_URL>
    cd MediFindCase

Replace the placeholder with the actual GitHub repository
URL after the project has been published.

### Step 2: Start PostgreSQL

From the project root:

    docker compose up -d

The Docker Compose configuration creates a PostgreSQL 17
database for local development.

The database is exposed on localhost port 5432.

The included database credentials are for LOCAL DEMO
DEVELOPMENT ONLY. They must not be reused in production.

**Do not run `docker compose down -v` unless you intend to
remove the local database volume and its contents.**

### Step 3: Run the backend

Open a terminal:

    cd backend
    export JWT_SECRET="$(openssl rand -hex 32)"
    ./mvnw spring-boot:run

The JWT secret must be supplied as an environment variable
before starting the backend.

The backend normally runs at:

    http://localhost:8080

Flyway applies pending migrations during application
startup.

A new terminal does not automatically inherit an earlier
terminal's JWT_SECRET value. Set it again when needed.

Changing JWT_SECRET invalidates tokens signed with an older
value, so users may need to sign in again.

### Step 4: Configure the mobile app

Open another terminal:

    cd mobile
    npm install

Create a file named `mobile/.env` containing:

    EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_IP:8080

Replace YOUR_COMPUTER_IP with the computer's local-network
IPv4 address when using a physical phone.

For web development on the same computer, localhost may
be used when supported by the environment.

EXPO_PUBLIC_API_URL is a public client configuration value,
not a secret. Never put passwords, JWT signing keys or
private API credentials into Expo public variables.

### Step 5: Start Expo

From the mobile directory:

    npx expo start --clear

Open the web version or scan the Expo QR code using a
supported device.

For physical phone testing, ensure the phone and development
computer are on the same network and that the phone can
reach the backend.

## 6. Demo Data

Flyway migrations provide a fictional catalog and
participating pharmacies for demonstration.

The demo dataset includes:

- 30 seeded medicines
- 20 fictional Istanbul pharmacies
- Districts including Kadikoy, Besiktas, Sisli,
  Uskudar and Bakirkoy
- Rotating fictional on-duty schedules

The duty schedule is generated for demonstration and does
not represent official pharmacy duty information.

A sample user account can be used in the local development
environment if it has already been registered.

For a fresh database, create a user through the app.

Demo pharmacy accounts in the seed data may require
separate local activation or configuration before login.

No real patient information is required to demonstrate
the application.

## 7. Location and Maps

Location is optional.

When the user selects "Use My Location", the app requests
foreground location permission.

If permission is granted, approximate distances between
the device and pharmacy coordinates are calculated using
the Haversine formula.

These values represent straight-line distances, not
driving or walking distances.

The app can open Google Maps to obtain directions.

If location permission is rejected, pharmacy browsing
remains available.

The fictional pharmacy coordinates are intended only
for product demonstration.

## 8. Medication Reminders

Users can configure medication schedules and record
intake events.

The client uses Expo Notifications to schedule local
reminders on supported devices.

Notification permissions and platform behavior may differ
between web browsers, iOS and Android.

Reminders are a demonstration convenience feature and
must not be used as the sole mechanism for managing
critical medication treatment.

## 9. Proposed AI Prescription Recognition

**Status: Proposed design — not implemented.**

The technical case requests a design for extracting
medication information from a prescription photo.
A working AI integration is not required, so this
repository documents a proposed safe architecture
instead of claiming to provide production-ready
prescription recognition.

### Proposed processing pipeline

1. **Image capture**
   - The user selects or captures a prescription image.
   - The interface displays a privacy notice and obtains
     explicit consent before any server upload.

2. **Image preprocessing**
   - Check image quality.
   - Apply orientation correction, cropping and contrast
     adjustments when appropriate.
   - Reject unreadable or excessively blurred images.

3. **OCR extraction**
   - Use a suitable OCR engine to extract raw text
     and, if available, text regions with confidence
     scores.
   - Preserve the original OCR result for verification.

4. **Structured information extraction**
   - Identify possible medicine name, strength,
     dosage form, quantity and instructions.
   - Use constrained structured outputs rather than
     allowing unrestricted free-text recommendations.
   - Treat all extracted fields as unverified candidates.

5. **Catalog matching**
   - Match candidate medicine names to entries in the
     verified MediFind medicine catalog.
   - Consider spelling variations and active ingredients.
   - Present ambiguous matches as multiple options.
   - Never silently substitute a different medication.

6. **Human verification**
   - Show the original prescription image alongside
     the proposed extracted fields.
   - Require the user to review and explicitly confirm
     the medicine before creating a request.
   - Uncertain or unmatched entries must be handled
     manually rather than automatically approved.

### Validation approach

The proposed system would be evaluated using a
representative, appropriately consented and
de-identified prescription dataset.

Evaluation should cover:

- Medicine-name precision and recall
- Exact-match accuracy for medication strength
- Dosage-form and quantity accuracy
- Performance on handwritten versus printed text
- Blurred, low-light and rotated images
- Similar medication names
- Missing or ambiguous fields
- False matches and rejected images

High-impact errors, including incorrect drug names or
strengths, must receive stricter review than simple
formatting errors.

### Managing incorrect recognition

OCR and AI-generated outputs are not guaranteed to be
correct.

To reduce risk, the proposed workflow would:

- Avoid automatically issuing medication requests based
  solely on AI output.
- Require user review and explicit confirmation.
- Flag low-confidence or ambiguous extraction results.
- Use a controlled medication catalog.
- Avoid generating medical advice or dosage adjustments.
- Ask the user to enter details manually if recognition
  is unreliable.
- Direct clinically sensitive questions to a qualified
  healthcare professional.

The AI component would assist with data entry, not
diagnosis or prescribing.

### Privacy and security

A future implementation should minimize retention of
prescription images and associated personal data.

It should use encrypted transport, access controls,
explicit upload consent and defined retention policies.

Sensitive prescription images should not be sent to
third-party AI services without an appropriate privacy,
security and legal assessment.

## 10. Security and Data Integrity

- JWT-based authentication
- USER and PHARMACY role separation
- Backend authorization for protected actions
- Backend validation of request and reservation rules
- Password hashes rather than plaintext password storage
- Flyway-managed database schema
- Environment-based JWT signing key

The project is a development case study, not a
production-hardened healthcare platform.

Before production use, further work would be necessary
on secrets management, monitoring, privacy compliance,
security auditing, deployment and testing.

## 11. Testing

Backend:

    cd backend
    export JWT_SECRET="$(openssl rand -hex 32)"
    ./mvnw clean test

Mobile TypeScript:

    cd mobile
    npx tsc --noEmit

Manual end-to-end scenarios exercised during development:

- User authentication
- Medicine search and request creation
- Pharmacy AVAILABLE and UNAVAILABLE responses
- EQUIVALENT medicine suggestion and reservation
- Reservation fulfillment and performance updates
- Medication planning and local reminders
- On-duty pharmacy filtering
- Location-based pharmacy ordering
- Google Maps directions

The existing automated test suite is limited.
Manual end-to-end testing does not replace a complete
automated integration and security test suite.

## 12. Current Limitations

- Seeded pharmacy locations and schedules are fictional.
- The app does not integrate with official pharmacy
  duty registries.
- Medicine availability depends on demo pharmacy replies;
  it is not connected to a real pharmacy inventory system.
- The AI prescription-recognition feature is a design
  proposal and is not currently implemented.
- Local notifications are platform-dependent.
- The backend and database must be running for API
  features to work.
- The local development setup is not a production
  deployment.
- More automated unit, integration and concurrency
  testing would be required before production use.

## 13. Repository Structure

    MediFindCase/
    |-- backend/
    |   |-- src/main/java/
    |   |-- src/main/resources/
    |   |   `-- db/migration/
    |   |-- src/test/
    |   `-- pom.xml
    |-- mobile/
    |   |-- src/screens/
    |   |-- src/services/
    |   `-- package.json
    |-- docker-compose.yml
    |-- .gitignore
    `-- README.md

The earlier Vite frontend prototype is intentionally
excluded from the final repository. The Expo application
provides the current client interface.

## 14. Project Scope

MediFind demonstrates the design and implementation of
a role-based medicine request and pharmacy response
workflow, including reservations and user-facing
medication management features.

It is intended for technical evaluation and learning.

**No real prescriptions, pharmacy inventory or clinical
recommendations should be inferred from demo content.**
