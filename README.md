# Honey Store API

A RESTful backend API for a honey e-commerce platform, built with Node.js, Express, PostgreSQL, and Prisma.

## Tech Stack

- Node.js 24
- Express 5
- PostgreSQL 18
- Prisma ORM
- Docker & Docker Compose
- JWT Authentication
- Jest & Supertest
- Swagger / OpenAPI
- Multer for image uploads
- bcryptjs for password hashing

## Features

### Authentication

- User registration using Iranian mobile numbers
- User login with phone and password
- JWT-based authentication
- Customer profile endpoint
- Role-based access control (Customer / Admin)

### Products

- Public product catalog
- Product details
- Product variants (weight, price, stock quantity, SKU)
- Admin product creation, updating, and deactivation
- Multiple categories per product
- Product search by name, description, and category
- Product filtering by category slug
- Pagination

### Categories

- Public category listing and details
- Admin category creation
- Admin category updating
- Admin category deactivation
- Unique category slugs
- Product count for each category
- Dynamic category management without changing application code

### Product Images

- Product image upload and management
- Image validation (JPEG, PNG, WebP; maximum 5 MB)
- Primary product image management
- Persistent image storage using Docker volumes

### Infrastructure

- PostgreSQL database migrations
- Seed data for the initial admin account and sample products
- Interactive API documentation with Swagger UI
- Docker-based local development environment
- Automated tests with Jest and Supertest

## Requirements

Make sure the following tools are installed:

- Git
- Docker
- Docker Compose V2

Node.js and PostgreSQL do not need to be installed locally. They run inside Docker containers.

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Amoo-Amir/honey-store-api.git
cd honey-store-api
```

### 2. Configure environment variables

Create your local environment file:

```bash
cp .env.example .env
```

Open `.env` and configure the required values.

Important environment variables:

| Variable            | Description                                  |
| ------------------- | -------------------------------------------- |
| NODE_ENV            | Application environment                      |
| PORT                | API port (default: 3000)                     |
| DATABASE_URL        | PostgreSQL connection string used by the API |
| TEST_DATABASE_URL   | PostgreSQL connection string used by tests   |
| JWT_SECRET          | Secret used to sign JWT tokens               |
| JWT_EXPIRES_IN      | JWT expiration time                          |
| POSTGRES_USER       | PostgreSQL username                          |
| POSTGRES_PASSWORD   | PostgreSQL password                          |
| POSTGRES_DB         | PostgreSQL database name                     |
| SEED_ADMIN_PHONE    | Initial admin phone number                   |
| SEED_ADMIN_PASSWORD | Initial admin password                       |

**Important:**

- Use strong values for passwords and `JWT_SECRET`.
- The database password in `DATABASE_URL` must match `POSTGRES_PASSWORD`.
- `TEST_DATABASE_URL` must point to a separate test database.
- Do not commit your `.env` file to GitHub.
- Keep `.env.example` updated when adding new environment variables.

### 3. Build and start the containers

```bash
docker compose up -d --build
```

Check the container status:

```bash
docker compose ps
```

### 4. Run database migrations

```bash
docker compose exec api npm run db:deploy
```

This applies all pending Prisma migrations.

### 5. Seed the database

```bash
docker compose exec api npm run db:seed
```

The seed script creates:

- An initial admin account
- Sample honey products
- Product variants for the sample products

Admin credentials are read from:

- `SEED_ADMIN_PHONE`
- `SEED_ADMIN_PASSWORD`

The seed operation uses upsert for the admin account and can be executed again without creating duplicate sample records.

### 6. Access the API

Once the containers are running, the API is available at:

| Resource              | URL                                  |
| --------------------- | ------------------------------------ |
| API Base URL          | http://localhost:3000                |
| Health Check          | http://localhost:3000/api/health     |
| Product Catalog       | http://localhost:3000/api/products   |
| Category Catalog      | http://localhost:3000/api/categories |
| Swagger Documentation | http://localhost:3000/api-docs       |

## API Documentation

Interactive API documentation is available through Swagger UI:

http://localhost:3000/api-docs

Swagger documents the available endpoints, request parameters, request bodies, response schemas, and authentication requirements.

### Using protected endpoints

1. Log in using an admin account.
2. Copy the JWT token returned by the login endpoint.
3. Open Swagger UI.
4. Click the **Authorize** button.
5. Enter the token as requested by the authorization dialog.
6. Execute protected endpoints.

## Authentication

The API supports:

- User registration
- User login
- JWT authentication
- Retrieving the authenticated user's profile

Customer registration and login use Iranian mobile phone numbers and passwords.

Protected endpoints require a valid JWT access token.

Admin-only endpoints additionally require an authenticated user with the `ADMIN` role.

## Products

The product catalog is publicly accessible.

Available operations include:

- List active products
- Retrieve product details
- Create products (Admin)
- Update products (Admin)
- Deactivate products (Admin)

Products can contain multiple variants and can belong to multiple categories.

Each variant includes information such as:

- Weight in grams
- Price
- Stock quantity
- SKU (if provided)
- Active status

### Product Search and Filtering

The product listing endpoint supports text search, category filtering, and pagination.

**Search products:**

```http
GET /api/products?q=عسل
```

The search checks:

- Product names
- Product descriptions
- Category names
- Category slugs

**Filter by category:**

```http
GET /api/products?category=spring-honey
```

The category parameter accepts the category slug.

**Pagination:**

```http
GET /api/products?page=1&limit=10
```

**Combine search, filtering, and pagination:**

```http
GET /api/products?q=عسل&category=spring-honey&page=1&limit=10
```

The product listing only returns active products, active variants, and active categories.

## Categories

Categories allow administrators to organize products dynamically without modifying application code.

For example, administrators can create categories such as:

- Spring Honey
- Mountain Honey
- Autumn Honey
- Honey Syrup

A product can belong to multiple categories.

### Available operations

| Method | Endpoint               | Access |
| ------ | ---------------------- | ------ |
| GET    | `/api/categories`      | Public |
| GET    | `/api/categories/{id}` | Public |
| POST   | `/api/categories`      | Admin  |
| PATCH  | `/api/categories/{id}` | Admin  |
| DELETE | `/api/categories/{id}` | Admin  |

### Create a category

```http
POST /api/categories
```

Example request:

```json
{
  "name": "Spring Honey",
  "slug": "spring-honey",
  "description": "Natural spring harvest honey"
}
```

### Update a category

```http
PATCH /api/categories/{id}
```

Example request:

```json
{
  "name": "Premium Spring Honey",
  "description": "Updated category description"
}
```

### Deactivate a category

```http
DELETE /api/categories/{id}
```

Category deletion is implemented as a **soft deactivation**.

The category is marked inactive rather than permanently deleted. Existing product relationships are preserved.

Inactive categories are excluded from public category listings and product category results.

## Product Images

Product image management is restricted to administrators.

Available operations include:

- Upload product images
- Update image metadata
- Delete product images
- Set a primary product image

### Image restrictions

- Supported formats: JPEG, PNG, WebP
- Maximum file size: 5 MB
- Uploaded files are stored in a Docker volume.
- Uploaded images are publicly accessible through the `/uploads` path.

Example image URL:

```text
http://localhost:3000/uploads/example.jpg
```

Image URLs returned by the API are relative paths. The frontend should prepend the API base URL when displaying them.

## Running Tests

Run the test suite inside the API container:

```bash
docker compose exec api npm test
```

To run tests with coverage:

```bash
docker compose exec api npm test -- --coverage
```

Tests use the database configured through `TEST_DATABASE_URL`.

Make sure the test database exists and has all required migrations applied before running the tests.

## Useful Docker Commands

Start the application:

```bash
docker compose up -d
```

Stop the application:

```bash
docker compose down
```

Rebuild containers:

```bash
docker compose up -d --build
```

View API logs:

```bash
docker compose logs -f api
```

View PostgreSQL logs:

```bash
docker compose logs -f postgres
```

Restart the API:

```bash
docker compose restart api
```

Open a shell inside the API container:

```bash
docker compose exec api sh
```

**Note:** Running `docker compose down` does not delete named database or upload volumes.

Avoid running `docker compose down -v` unless you intentionally want to delete the database and uploaded images.

## Database Development

After modifying the Prisma schema, create a migration:

```bash
docker compose exec api npx prisma migrate dev --name migration_name
```

Apply existing migrations:

```bash
docker compose exec api npm run db:deploy
```

Regenerate Prisma Client:

```bash
docker compose exec api npx prisma generate
```

## Project Structure

```text
honey-store-api/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.js
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── repositories/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── validators/
│   ├── app.js
│   └── server.js
├── tests/
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```

## Notes for Frontend Developers

- Public product and category endpoints do not require authentication.
- Product creation, updating, and deactivation require an admin JWT.
- Category creation, updating, and deactivation require an admin JWT.
- Product image management requires an admin JWT.
- Customer profile retrieval requires a valid JWT.
- Product prices are stored as integer values. Confirm the currency unit with the project owner before displaying prices.
- Product variants contain weight, price, and stock information.
- Products can belong to multiple categories.
- Use category slugs for product filtering.
- Use Swagger UI as the API reference for request and response details.
- The local API origin is `http://localhost:3000`; change it when deploying to another environment.

## License

ISC
