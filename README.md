# Outdoor Equipment Rental Management System

A full-stack web application designed to streamline the daily operations of outdoor equipment rental businesses. The system provides a centralized platform for managing equipment inventory, individual assets, customers, reservations, rental transactions, payments and staff accounts.

Built with React, ASP.NET Core and PostgreSQL, the application emphasizes business rule enforcement, relational database design, transactional consistency and a responsive staff-facing interface.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, JavaScript, Vite 8, CSS |
| UI Components | Radix UI, Lucide React |
| Backend | C#, ASP.NET Core Web API, .NET 10 |
| Database | PostgreSQL |
| ORM | Entity Framework Core 10, Npgsql |
| Authentication | JWT, ASP.NET Core PasswordHasher |
| API Documentation | Swagger / OpenAPI |
| Version Control | Git, GitHub |

## Key Features

### Dashboard

- Operational overview of equipment inventory, customers and active rentals.
- Inventory availability breakdown by equipment category.
- Upcoming reservations, scheduled returns and overdue rental monitoring.
- Monthly payment and refund summaries, net revenue and outstanding rental balances.

### Equipment Management

- Equipment catalogue and category management.
- Individual equipment unit tracking with unique asset tags.
- Equipment condition, purchase information and maintenance tracking.
- Date-based availability checking for individual equipment units.
- Equipment retirement and activation management.
- Reservation and rental history for individual assets.

### Customer Management

- Customer profiles and contact information.
- Customer search, filtering, sorting and pagination.
- Current rental information and historical rental records.
- Customer eligibility validation based on account status and rental activity.
- Account restrictions and reactivation.
- Outstanding balance and overdue equipment monitoring.

### Rental Management

- Multi-item rental creation with individual equipment unit selection.
- Reservation, checkout, return and cancellation workflows.
- Rental extensions, reservation rescheduling and equipment replacement.
- Equipment availability and overlapping reservation validation.
- Overdue and expired reservation detection.
- Equipment condition inspections during checkout and return.
- Automatic maintenance status updates when required.
- Rental activity and extension history.

### Financial Management

- Rental cost calculation based on rental duration and daily rates.
- Automatic late fee and extension surcharge calculations.
- Damage fee recording.
- Partial and full payment recording.
- Partial and full refund management.
- Outstanding balance and refund due calculations.
- Estimated and finalized rental cost tracking.
- Payments and refunds are recorded for operational tracking; external payment processing is not integrated.

### Authentication and Staff Management

- JWT-based authentication.
- Role-based authorization for administrators and staff.
- Staff account creation and management.
- Password hashing and password policy enforcement.
- Password changes and administrator-managed password resets.
- Account activation and deactivation.
- Session invalidation following relevant account changes.
- Login rate limiting.

### User Interface

- Light and dark themes.
- Responsive page layouts.
- Reusable components and shared styling.
- Search, filtering, sorting and pagination.
- Confirmation dialogs, validation feedback and loading states.
- Consistent status indicators across management modules.

## System Architecture

The application follows a client-server architecture with a layered backend that separates API endpoints, business logic and data persistence.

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

The React frontend is organized into feature-specific pages, reusable components, API service modules, authentication context, utility functions and shared styles.

### Backend

The ASP.NET Core backend separates responsibilities across:

- **Controllers:** API endpoints, request handling and HTTP responses.
- **Services:** Business logic, rental operations, availability validation, pricing, authentication and transaction management.
- **DTOs:** Structured API requests and responses.
- **Models:** Database entities and domain relationships.
- **Data:** Entity Framework Core configuration and database access.
- **Middleware:** Centralized handling of database transaction conflicts.

### Database

PostgreSQL provides relational data persistence, while Entity Framework Core manages entity relationships, database queries, schema migrations and transactions.

## Database Design

The database distinguishes equipment types from individual physical equipment units, allowing each asset to maintain its own availability, condition, maintenance status and rental history.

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

The database uses foreign keys, unique indexes, check constraints and controlled deletion behavior to protect data integrity and preserve rental history.

## Business Logic and Data Integrity

The application implements business rules beyond standard CRUD operations.

| Business rule | Implementation |
|---|---|
| Individual asset tracking | Each physical equipment unit has a unique asset tag and independent status. |
| Reservation conflicts | Overlapping rental periods are validated before equipment assignment. |
| Customer eligibility | Rental operations are restricted according to customer status and outstanding rental activity. |
| Active rental constraint | A customer may have at most one active rental at a time. |
| Rental lifecycle | Rental items transition through reserved, active, returned or cancelled states. |
| Historical pricing | Daily rental rates are stored with rental items to preserve transaction pricing. |
| Late fees | Overdue charges are calculated using rental dates, daily rates and late fee multipliers. |
| Rental extensions | Previous due dates and applicable surcharges are recorded. |
| Financial integrity | Payments and refunds are validated against applicable balances. |
| Transaction consistency | Serializable database transactions protect critical operations from concurrent conflicts. |
| Business dates | Rental dates and operational reporting use the America/Toronto time zone. |

## Project Structure

```text
equipment-rental-management/
│
├── client/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   ├── categories/
│   │   │   ├── common/
│   │   │   ├── customers/
│   │   │   ├── dashboard/
│   │   │   ├── equipment/
│   │   │   ├── equipmentUnits/
│   │   │   ├── layout/
│   │   │   ├── rentals/
│   │   │   └── staff/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── utils/
│   │   └── App.jsx
│   └── package.json
│
├── server/
│   ├── Controllers/
│   ├── DTOs/
│   ├── Data/
│   ├── Enums/
│   ├── Helpers/
│   ├── Middleware/
│   ├── Migrations/
│   ├── Models/
│   ├── Services/
│   ├── Settings/
│   ├── Program.cs
│   ├── appsettings.example.json
│   └── server.csproj
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- .NET 10 SDK
- Node.js 24 (recommended)
- npm
- PostgreSQL
- Git
- Entity Framework Core CLI 10

### 1. Clone the Repository

```bash
git clone https://github.com/zclaws/equipment-rental-management.git
cd equipment-rental-management
```

### 2. Configure PostgreSQL

Create a PostgreSQL database named `equipment_rental` using pgAdmin or the PostgreSQL command-line interface:

```sql
CREATE DATABASE equipment_rental;
```

### 3. Configure the Backend

Navigate to the server directory and restore the project dependencies:

```bash
cd server
dotnet restore
```

Copy `appsettings.example.json` to `appsettings.json`.

Configure the database connection string using .NET user secrets:

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=equipment_rental;Username=YOUR_USERNAME;Password=YOUR_PASSWORD"
```

Replace `YOUR_USERNAME` and `YOUR_PASSWORD` with your PostgreSQL credentials.

Preserve the remaining configuration sections from the example file.

#### Configure JWT Authentication

Generate a secure, Base64-encoded JWT signing key using PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$key = [Convert]::ToBase64String($bytes)
$rng.Dispose()

dotnet user-secrets set "Jwt:Key" "$key"
```

The project uses .NET user secrets to store sensitive authentication settings outside the repository.

#### Configure the Initial Administrator

Configure the initial administrator account:

```bash
dotnet user-secrets set "AdminSeed:Username" "admin"
dotnet user-secrets set "AdminSeed:FirstName" "System"
dotnet user-secrets set "AdminSeed:LastName" "Administrator"
dotnet user-secrets set "AdminSeed:Password" "YOUR_STRONG_PASSWORD"
```

Replace `YOUR_STRONG_PASSWORD` with a password that satisfies the application's password policy:

- Between 12 and 128 characters.
- At least one uppercase letter.
- At least one lowercase letter.
- At least one number.
- At least one special character.

The initial administrator account is automatically created when the backend starts if no user accounts exist.

### 4. Apply Database Migrations

Install the Entity Framework Core CLI tools if they are not already installed:

```bash
dotnet tool install --global dotnet-ef --version "10.*"
```

Apply the existing database migrations from the `server` directory:

```bash
dotnet ef database update
```

This creates the required database tables, relationships, indexes and constraints.

### 5. Start the Backend

From the `server` directory, run:

```bash
dotnet run --launch-profile http
```

The backend will be available at:

| Service | URL |
|---|---|
| REST API | http://localhost:5065/api |
| Swagger UI | http://localhost:5065/swagger/index.html |

Keep the backend running while using the application.

### 6. Start the Frontend

Open a separate terminal from the project root:

```bash
cd client
npm ci
npm run dev
```

The frontend will be available at:

http://localhost:5173

Log in using the administrator credentials configured during backend setup.

### 7. Frontend API Configuration (Optional)

By default, the frontend connects to:

```text
http://localhost:5065/api
```

To use a different backend address, create a `.env.local` file inside the `client` directory:

```env
VITE_API_BASE_URL=http://localhost:5065/api
```

Replace the URL with the desired backend API address and restart the frontend development server.

If the frontend origin changes, update the backend CORS configuration accordingly.

### Configuration Notes

- Keep database credentials, JWT signing keys and administrator passwords out of version control.
- Use `appsettings.example.json` as the configuration template.
- Use .NET user secrets for sensitive backend settings.
- The default local development environment uses port `5065` for the backend and port `5173` for the frontend.
- The application uses the `America/Toronto` time zone for rental dates and operational reporting.
- The application is configured for local development and is not intended to be deployed to production without additional security and infrastructure configuration.

## Demonstration Environment

The project includes a dedicated demonstration data seeder for evaluating the application with realistic, fictional rental records.

The demonstration dataset includes:

| Entity | Records |
|---|---:|
| Equipment categories | 5 |
| Equipment types | 16 |
| Individual equipment units | 59 |
| Customers | 20 |
| Rentals | 24 |
| Rental items | 34 |
| Rental extensions | 1 |
| Payments | 21 |
| Refunds | 2 |

The dataset demonstrates upcoming reservations, active rentals, overdue equipment, completed rentals, cancellations, maintenance, rental extensions, damage fees and refunds.

### Demo Setup

Create a separate PostgreSQL database:

```sql
CREATE DATABASE equipment_rental_demo;
```

Configure the backend connection string to use this database. The following example uses PowerShell from the `server` directory:

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Development"

$env:ConnectionStrings__DefaultConnection = "Host=localhost;Port=5432;Database=equipment_rental_demo;Username=YOUR_USERNAME;Password=YOUR_PASSWORD"
```

Ensure the JWT and initial administrator settings are configured as described in the backend setup instructions.

Apply the database migrations:

```powershell
dotnet ef database update --connection "$env:ConnectionStrings__DefaultConnection"
```

Generate the demonstration data:

```powershell
dotnet run --no-launch-profile -- --seed-demo
```

Start the backend using the same terminal:

```powershell
dotnet run --no-launch-profile -- --urls http://localhost:5065
```

Start the frontend normally in a separate terminal.

The demo seeder is restricted to the Development environment and the dedicated `equipment_rental_demo` database. It refuses to populate a database containing existing operational records, preventing accidental duplication or modification of regular application data.

## Security

The application implements several security measures:

- JWT-based authentication and protected API endpoints.
- Administrator-only staff management operations.
- Secure password hashing using ASP.NET Core Identity's password hashing implementation.
- Password complexity and length requirements.
- Login rate limiting.
- Authentication version validation for session invalidation.
- Server-side request and business rule validation.
- Environment-specific configuration and local secret management.
- Restrictions against deactivating or demoting the currently authenticated administrator.
- Protection against removing the last active administrator.

Database credentials, JWT signing keys and administrator passwords should not be committed to version control.

## Project Status

The core application is implemented and has been manually verified using a dedicated demonstration database.

Development verification includes:

- Backend and frontend build checks.
- API and application workflow testing.
- Authentication and authorization checks.
- Demonstration database record and status verification.
- Database consistency checks for equipment assignments, overlapping reservations, finalized rental costs and refunds.

The application is currently intended for local development and portfolio demonstration.

## Future Improvements

- Comprehensive automated unit and integration testing.
- End-to-end testing of critical rental workflows.
- Docker-based containerization.
- Continuous integration and deployment pipelines.
- Production deployment and configuration.
- Enhanced reporting and financial analytics.
- Further performance optimization for larger datasets.
