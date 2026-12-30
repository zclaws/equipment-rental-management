# Outdoor Equipment Rental Management System

A full-stack web application designed to streamline the daily operations of outdoor equipment rental businesses. The system provides a centralized platform for managing equipment inventory, individual physical assets, customers, reservations, rental transactions, payments, refunds, and staff accounts.

Built with React, ASP.NET Core, and PostgreSQL, the application emphasizes business rule enforcement, relational database design, transactional consistency, automated testing, and a responsive staff-facing interface.

## Application Screenshots

### Dashboard

| Light Mode | Dark Mode |
| --- | --- |
| ![Light mode dashboard](docs/screenshots/dashboard-overview-light.png) | ![Dark mode dashboard](docs/screenshots/dashboard-overview-dark.png) |

### Equipment Inventory

![Equipment inventory](docs/screenshots/equipment.png)

### Rental Management

![Active rental details](docs/screenshots/rental-details-active.png)

[View the complete screenshot gallery](docs/screenshots.md)

## Key Features

### Dashboard

- Operational overview of equipment inventory, customers, and active rentals.
- Equipment availability breakdown by category.
- Upcoming reservations and scheduled returns.
- Overdue equipment and missed pickup monitoring.
- Monthly payment and refund summaries, net revenue, and outstanding rental balances.

### Equipment and Inventory Management

- Equipment catalogue and category management.
- Individual equipment unit tracking with unique asset tags.
- Equipment condition, purchase information, and maintenance tracking.
- Date-based equipment availability searches.
- Equipment activation, deactivation, and unit retirement.
- Reservation and rental history for individual equipment units.

### Customer Management

- Customer profiles and contact information.
- Search, filtering, sorting, and pagination.
- Current rental information and historical rental records.
- Customer eligibility validation based on account status and rental activity.
- Customer restriction and reactivation.
- Outstanding balance and overdue equipment monitoring.

### Rental Management

- Multi-item rental creation with individual equipment unit selection.
- Reservation, checkout, return, and cancellation workflows.
- Rental extensions, reservation rescheduling, and equipment replacement.
- Equipment availability and overlapping reservation validation.
- Overdue rental and expired reservation detection.
- Equipment condition inspections during checkout and return.
- Automatic maintenance status assignment when required.
- Rental activity and extension history.

### Financial Management

- Rental cost calculation based on rental duration and daily rates.
- Late fee and extension surcharge calculations.
- Damage fee recording.
- Partial and full payment recording.
- Full and partial refunds.
- Outstanding balance and refund due calculations.
- Estimated and finalized rental costs.
- Historical payment and refund records.

Payments and refunds are recorded manually by staff. The application does not process external financial transactions.

### Authentication and Staff Management

- JWT-based authentication.
- Administrator and staff authorization roles.
- Staff account creation and management.
- Secure password hashing and password policy enforcement.
- Password changes and administrator-initiated password resets.
- Account activation and deactivation.
- Session invalidation following relevant account changes.
- Login rate limiting.

### User Interface

- Light and dark themes.
- Responsive layouts for desktop and smaller screens.
- Reusable UI components and shared styling.
- Search, filtering, sorting, and pagination.
- Confirmation dialogs and form validation.
- Loading, error, and empty states.
- Consistent status indicators and contextual actions.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, JavaScript, Vite 8, CSS |
| Client-Side Routing | React Router |
| UI Components | Radix UI, Lucide React |
| Backend | C#, ASP.NET Core Web API, .NET 10 |
| Database | PostgreSQL |
| ORM | Entity Framework Core 10, Npgsql |
| Authentication | JWT, ASP.NET Core PasswordHasher |
| API Documentation | Swagger / OpenAPI |
| Frontend Testing | Vitest, React Testing Library, jsdom |
| Backend Testing | xUnit, EF Core InMemory |
| Code Coverage | Vitest V8, Coverlet |
| Code Quality | ESLint |
| Version Control | Git, GitHub |

## System Architecture

The application follows a client-server architecture with a layered backend that separates HTTP request handling, business logic, and database access.

```mermaid
flowchart TD
    A[React Frontend]
    B[ASP.NET Core REST API]
    C[Authentication and Authorization]
    D[API Controllers]
    E[Business Logic Services]
    F[Entity Framework Core]
    G[(PostgreSQL Database)]
    A <-->|HTTP / JSON| B
    B --> C
    C --> D
    D --> E
    D --> F
    E --> F
    F <--> G
```

### Frontend

The React frontend is organized into page-level views, reusable components, context providers, custom hooks, API services, utility functions, and shared styles.

A centralized API client manages HTTP requests, bearer token attachment, backend validation errors, and unauthorized session handling. Authentication context and protected routes manage access to authenticated and administrator-only views.

### Backend

| Layer | Responsibility |
| --- | --- |
| Controllers | REST API endpoints, request handling, and HTTP responses |
| Services | Business logic, rental operations, availability validation, pricing, authentication, and transaction management |
| DTOs | API request and response data structures |
| Models | Domain entities and database relationships |
| Data | Entity Framework Core configuration and database access |
| Middleware | Centralized database transaction conflict handling |
| Helpers | Shared utility and validation functions |
| Settings | Strongly typed application configuration |

### Database

PostgreSQL provides persistent relational data storage. Entity Framework Core manages entity relationships, database queries, schema migrations, and transactions.

## Database Design

The database distinguishes equipment types from individual physical equipment units. This allows the application to track availability, condition, maintenance status, and rental history independently for each asset.

```mermaid
erDiagram
    CATEGORY ||--o{ EQUIPMENT : contains
    EQUIPMENT ||--o{ EQUIPMENT_UNIT : has
    CUSTOMER ||--o{ RENTAL : creates
    RENTAL ||--o{ RENTAL_ITEM : contains
    EQUIPMENT_UNIT ||--o{ RENTAL_ITEM : assigned_to
    RENTAL_ITEM ||--o{ RENTAL_ITEM_EXTENSION : records
    RENTAL ||--o{ RENTAL_PAYMENT : receives
    RENTAL_PAYMENT ||--o{ RENTAL_REFUND : has
    USER {
        int Id PK
        string Username
        string Role
        bool IsActive
        int AuthVersion
    }
```

### Database Integrity

The database schema incorporates:

- Foreign key relationships with restricted deletion to preserve referential integrity.
- Unique equipment asset tags and unit numbers within each equipment type.
- Unique normalized staff usernames and customer phone numbers.
- Case-insensitive category name and customer email uniqueness using PostgreSQL ICU collations.
- A partial unique index preventing multiple active rental records for the same customer.
- Check constraints for customer contact information, rental dates, pricing values, extension records, payments, and refunds.
- Explicit decimal precision for monetary values.
- Indexes supporting equipment availability searches, rental status filtering, overdue monitoring, and transaction history.

## Business Logic and Data Integrity

Business rules are enforced through application services, request validation, database constraints, and transactional operations.

| Business Rule | Implementation |
| --- | --- |
| Individual asset tracking | Each equipment unit has a unique asset tag, condition, and operational status. |
| Reservation availability | Date-based availability validation prevents conflicting equipment assignments. |
| Customer eligibility | Account restrictions, overdue equipment, and outstanding completed rental balances affect borrowing eligibility. |
| Active rental restriction | A customer may have at most one active rental record. |
| Rental lifecycle | Rental items follow reservation, checkout, return, and cancellation workflows. |
| Historical pricing | Rental items retain their assigned daily rates independently of subsequent catalogue price changes. |
| Late fees | Late charges are calculated using overdue dates, stored daily rates, and late fee multipliers. |
| Rental extensions | Extension records preserve previous due dates, updated due dates, and applicable surcharges. |
| Damage and maintenance | Return inspections support damage charges and maintenance status updates. |
| Financial validation | Payments and refunds are validated against outstanding balances and refundable amounts. |
| Transactional consistency | Critical operations use database transactions and centralized transaction conflict handling. |
| Business dates | Centralized America/Toronto business date calculations with UTC timestamps and daylight saving time-aware conversions. |

## Security

The application implements several authentication, authorization, and account protection measures:

- JWT authentication with HMAC-SHA256 signature, issuer, audience, and expiration validation.
- Authentication required by default for API endpoints unless explicitly exempted.
- Administrator authorization policies for restricted operations.
- Password hashing using ASP.NET Core PasswordHasher.
- Shared password validation rules.
- Login rate limiting configured for five requests per minute per IP address.
- Account status, role, and authentication version validation on authenticated requests.
- Session invalidation following relevant password, role, or account status changes.
- Server-side request validation and business rule enforcement.
- Protection against administrator self-deactivation and self-demotion.
- Protection against removing the last active administrator.
- Local development secrets stored outside committed configuration files.

The application is configured for local development and portfolio demonstration. Production deployment would require additional infrastructure and security configuration.

## Testing and Quality Assurance

The project includes automated frontend and backend tests covering business logic, validation, utility functions, selected UI components, and route protection.

### Automated Test Results

| Test Suite | Test Files | Passing Tests |
| --- | ---: | ---: |
| Frontend | 13 | 972 |
| Backend | 7 | 314 |
| **Total** | **20** | **1,286** |

Both test suites passed during the final automated testing phase. Frontend linting, frontend production builds, and backend Release builds also completed successfully.

### Frontend Testing

Frontend tests use Vitest, React Testing Library, and jsdom.

Test coverage includes:

- Date, currency, and phone number formatting.
- Rental cost calculations and financial estimates.
- Rental action availability and eligibility rules.
- Password validation.
- Access token storage.
- Public, protected, and administrator route behaviour.
- Confirmation dialogs.
- Monetary input validation and component behaviour.

### Backend Testing

Backend tests use xUnit and EF Core InMemory.

Test coverage includes:

- Rental pricing calculations.
- Rental item cost finalization.
- Rental financial summaries.
- Equipment availability and reservation validation.
- Customer rental eligibility.
- Password validation.

### Code Coverage

The following results were recorded during the final automated testing phase.

#### Frontend Coverage

| Metric | Coverage |
| --- | ---: |
| Statements | 98.52% |
| Branches | 97.75% |
| Functions | 100% |
| Lines | 98.48% |

These results represent the frontend files included in the coverage report rather than the entire frontend application.

#### Targeted Backend Service Coverage

| Service | Line Coverage |
| --- | ---: |
| PasswordValidator | 100% |
| RentalPricingService | 93.96% |
| RentalAvailabilityService | 73.56% |
| RentalEligibilityService | 99.74% |
| **Combined Targeted Coverage** | **87.48%** |

Overall backend coverage was 11.38% for lines and 14.38% for branches, including migrations and application layers outside the targeted service tests.

The targeted coverage results reflect the project's emphasis on testing core business rules rather than comprehensive coverage of every backend component.

### Running Frontend Tests

From the repository root:

```bash
cd client
npm ci
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate coverage reports:

```bash
npm run test:coverage
```

The HTML coverage report is generated in:

```text
client/coverage/index.html
```

Run linting and create a production build:

```bash
npm run lint
npm run build
```

### Running Backend Tests

From the repository root:

```bash
dotnet test server.Tests/server.Tests.csproj
```

Generate backend coverage:

```bash
dotnet test server.Tests/server.Tests.csproj --collect:"XPlat Code Coverage"
```

Coverage results are generated under:

```text
server.Tests/TestResults/
```

Build the backend in Release configuration:

```bash
dotnet build server/server.csproj --configuration Release
```

### Manual Verification

Manual testing was performed using the dedicated demonstration environment, including:

- Core equipment, customer, and rental workflows.
- Reservation, checkout, return, and cancellation operations.
- Payment and refund workflows.
- Form validation and error handling.
- Authentication and staff management workflows.
- Responsive layouts and theme consistency.

The automated tests do not replace full API integration testing, PostgreSQL integration testing, or browser-based end-to-end testing. EF Core InMemory tests do not reproduce all PostgreSQL-specific constraints and transaction behaviour.

## Getting Started

### Prerequisites

- .NET 10 SDK
- Node.js 24 recommended
- npm
- PostgreSQL with ICU collation support
- Git
- Entity Framework Core CLI tools compatible with EF Core 10

The following setup instructions use PowerShell.

### 1. Clone the Repository

```powershell
git clone https://github.com/zclaws/equipment-rental-management.git
cd equipment-rental-management
```

### 2. Create the PostgreSQL Database

Create a PostgreSQL database using pgAdmin or the PostgreSQL command-line interface:

```sql
CREATE DATABASE equipment_rental;
```

### 3. Configure the Backend

Navigate to the server directory and restore dependencies:

```powershell
cd server
dotnet restore
```

Create the local application configuration file:

```powershell
Copy-Item appsettings.example.json appsettings.json
```

Configure the database connection using .NET user secrets:

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=equipment_rental;Username=YOUR_USERNAME;Password=YOUR_PASSWORD"
```

Replace `YOUR_USERNAME` and `YOUR_PASSWORD` with your PostgreSQL credentials.

### 4. Configure JWT Authentication

Generate a cryptographically secure Base64-encoded signing key:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$key = [Convert]::ToBase64String($bytes)
$rng.Dispose()

dotnet user-secrets set "Jwt:Key" "$key"
```

The application requires a Base64-encoded signing key containing at least 32 bytes (256 bits).

The JWT issuer, audience, and expiration settings are provided in `appsettings.example.json`.

### 5. Configure the Initial Administrator

Set the initial administrator credentials using .NET user secrets:

```powershell
dotnet user-secrets set "AdminSeed:Username" "admin"
dotnet user-secrets set "AdminSeed:FirstName" "System"
dotnet user-secrets set "AdminSeed:LastName" "Administrator"
dotnet user-secrets set "AdminSeed:Password" "YOUR_STRONG_PASSWORD"
```

Replace `YOUR_STRONG_PASSWORD` with a password satisfying the application password policy:

- Between 12 and 128 characters.
- At least one uppercase letter.
- At least one lowercase letter.
- At least one number.
- At least one special character.

The initial administrator account is automatically created during backend startup when the Users table is empty.

Existing user accounts are not overwritten by the administrator seeder. Changing the administrator seed configuration does not modify an existing account or reset its password.

### 6. Apply Database Migrations

Install the Entity Framework Core CLI tools if they are not already installed:

```powershell
dotnet tool install --global dotnet-ef --version "10.*"
```

Apply the database migrations from the `server` directory:

```powershell
dotnet ef database update
```

Database migrations must be applied before starting the backend.

### 7. Start the Backend

From the `server` directory:

```powershell
dotnet run --launch-profile http
```

The backend is available at:

- API: http://localhost:5065/api
- Swagger: http://localhost:5065/swagger/index.html

### 8. Start the Frontend

Open a separate terminal from the repository root:

```powershell
cd client
npm ci
npm run dev
```

The frontend is available at:

http://localhost:5173

### 9. Log In

Open the frontend in your browser and log in using the administrator username and password configured in Step 5.

### Optional Frontend Configuration

The frontend uses the following default API base URL:

```text
http://localhost:5065/api
```

To override this value, create a `client/.env.local` file:

```env
VITE_API_BASE_URL=http://localhost:5065/api
```

Restart the frontend development server after changing environment variables.

The backend CORS policy allows `http://localhost:5173`. If the frontend uses a different origin, update the CORS configuration in `server/Program.cs`.

Vite may select another port if port 5173 is already occupied. Ensure the frontend origin matches the configured backend CORS policy.

Variables prefixed with `VITE_` are exposed to the frontend and must not contain secrets.

### Previewing the Production Build

From the `client` directory:

```powershell
npm run build
npm run preview -- --port 5173 --strictPort
```

Stop the development server first to ensure port 5173 is available.

### Configuration Notes

- Keep database credentials, JWT signing keys, and administrator passwords outside committed configuration files.
- The application uses America/Toronto for business date calculations.
- The default configuration is intended for local development.
- Production deployment requires additional security, HTTPS, CORS, infrastructure, and secret management configuration.

## Demonstration Environment

The application includes a dedicated demonstration data seeder that generates fictional equipment, customers, rental transactions, payments, refunds, and staff accounts.

The demonstration dataset is designed to showcase operational workflows without requiring users to manually create records.

### Demonstration Dataset

A successful initial seed on a fresh demonstration database creates the following records:

| Entity | Records |
| --- | ---: |
| Equipment categories | 5 |
| Equipment types | 16 |
| Individual equipment units | 59 |
| Customers | 20 |
| Rentals | 27 |
| Rental items | 36 |
| Rental extensions | 1 |
| Payments | 24 |
| Refunds | 2 |
| Administrator accounts | 1 |
| Staff accounts | 2 |

### Demonstration Scenarios

The dataset includes:

- Upcoming reservations and same-day pickups.
- Currently borrowed equipment and scheduled returns.
- Overdue equipment and missed pickups.
- Completed and cancelled rentals.
- Historical rental transactions.
- Equipment damage and maintenance requirements.
- Rental extensions and historical late surcharges.
- Partial and full payments.
- Outstanding rental balances.
- Full and partial refunds.

Rental dates are generated relative to the current business date. Financial records reuse the application's rental pricing logic to produce consistent demonstration scenarios.

### 1. Create the Demonstration Database

Create a separate PostgreSQL database:

```sql
CREATE DATABASE equipment_rental_demo;
```

### 2. Configure the Demonstration Environment

Complete the backend configuration, JWT configuration, and initial administrator configuration described in Getting Started.

From the `server` directory, configure the demonstration environment:

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Development"

$env:ConnectionStrings__DefaultConnection = "Host=localhost;Port=5432;Database=equipment_rental_demo;Username=YOUR_USERNAME;Password=YOUR_PASSWORD"
```

Replace the PostgreSQL credentials with your own values.

These environment variables apply to the current PowerShell session.

### 3. Apply Database Migrations

```powershell
dotnet ef database update --connection "$env:ConnectionStrings__DefaultConnection"
```

### 4. Seed the Demonstration Data

```powershell
dotnet run --no-launch-profile -- --seed-demo
```

The seeding operation creates the initial administrator when necessary, generates demonstration records, and exits without starting the web server.

Initial demonstration seeding requires empty operational tables.

### 5. Start the Demonstration Backend

Using the same PowerShell session:

```powershell
dotnet run --no-launch-profile -- --urls http://localhost:5065
```

Start the frontend normally from a separate terminal:

```powershell
cd client
npm run dev
```

### Demonstration Staff Accounts

The demonstration seeder creates two additional staff accounts:

| Username | Role |
| --- | --- |
| sarah.mitchell | Staff |
| daniel.brooks | Staff |

These accounts receive randomly generated passwords that are securely hashed and are not displayed or logged.

Log in using the configured administrator account. To demonstrate staff-level access, use the staff management interface to reset the password of a demonstration staff account.

### Refreshing Demonstration Data

The demonstration rental dataset can be regenerated to keep rental scenarios relevant to the current business date.

Stop the running backend and ensure the Development environment and demonstration database connection are configured.

From the `server` directory:

```powershell
dotnet run --no-launch-profile -- --refresh-demo
```

The refresh operation:

- Removes existing rentals, rental items, extensions, payments, and refunds.
- Restores rented equipment units to available status before regenerating rental records.
- Regenerates date-relative demonstration rental transactions.
- Preserves existing equipment and customer records, although related timestamps and equipment states may be updated during regeneration.
- Creates missing demonstration staff accounts without overwriting existing accounts.
- Executes within a serializable database transaction.

Restart the demonstration backend after refreshing the data.

> **Warning:** Refreshing demonstration data permanently replaces existing rental and financial records in the demonstration database. Manually created rental transactions will be removed.

Refresh is designed for the original demonstration inventory and customer dataset. Changes to required equipment names, unit availability, or active customer records may prevent successful regeneration.

Refresh does not restore the entire demonstration database to its original state.

### Demonstration Safety Restrictions

Both demonstration operations:

- Require the Development environment.
- Require a database named exactly `equipment_rental_demo`.
- Cannot be executed simultaneously.
- Exit after completing the requested operation.

### Returning to the Regular Database

Stop the demonstration backend and remove the connection string environment variable:

```powershell
Remove-Item Env:ConnectionStrings__DefaultConnection
```

The application will use the database connection configured through user secrets or local application configuration when restarted.

## Project Structure

```text
equipment-rental-management/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   ├── tests/
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── Controllers/
│   ├── Data/
│   ├── DTOs/
│   ├── Enums/
│   ├── Helpers/
│   ├── Middleware/
│   ├── Migrations/
│   ├── Models/
│   ├── Properties/
│   ├── Services/
│   ├── Settings/
│   ├── Program.cs
│   ├── appsettings.example.json
│   └── server.csproj
│
├── server.Tests/
│   ├── Helpers/
│   ├── Services/
│   └── server.Tests.csproj
│
├── docs/
│   ├── screenshots/
│   └── screenshots.md
│
├── EquipmentRentalManagement.slnx
├── .gitattributes
├── .gitignore
└── README.md
```

## Project Status

The core application functionality has been implemented, including equipment inventory management, customer management, rental workflows, financial management, authentication, and staff administration.

The project has completed:

- Core frontend and backend implementation.
- Database schema development and migration management.
- Business rule and validation implementation.
- Responsive interface refinement and theme support.
- Dedicated demonstration data generation and refresh functionality.
- Manual functional and responsive testing.
- Frontend and backend automated testing.
- Successful frontend linting and production builds.
- Successful backend Release builds.
- Application documentation and screenshot collection.

The application is intended as a functional local portfolio project demonstrating full-stack development, relational database design, business logic implementation, and software quality assurance.

## Future Improvements

- PostgreSQL integration testing for database constraints and transaction behaviour.
- Expanded API integration and authorization testing.
- Automated browser-based end-to-end testing.
- Docker-based development and deployment environments.
- Continuous integration and automated quality checks.
- Production deployment and infrastructure configuration.
- Expanded reporting and operational analytics.
- Performance benchmarking using larger datasets.