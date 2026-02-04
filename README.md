# NestJS Boilerplate

A production-ready NestJS boilerplate with Zod validation, Prisma ORM, JWT authentication, structured logging, and health checks.

## Features

- **Zod Validation** - Type-safe request validation with automatic Swagger documentation
- **Prisma ORM** - Type-safe database access with PostgreSQL and connection pooling
- **JWT Authentication** - Secure token-based authentication with login tracking
- **Structured Logging** - Pino logger with pretty print (dev) / JSON (production)
- **Health Checks** - Kubernetes-ready liveness and readiness probes
- **Swagger Documentation** - Auto-generated API docs at `/api/docs`
- **Standardized Responses** - Consistent error and success response formats
- **File Storage** - Multi-provider storage (local filesystem or AWS S3) with presigned URLs
- **Image Variants** - Automatic image resizing with sharp (thumbnail, small, medium, large)
- **Scheduled Jobs** - Cron-based orphaned blob cleanup
- **Phone Internationalization** - Automatic phone number normalization with phonelib

## Tech Stack

- **Framework**: NestJS 11
- **Validation**: Zod + nestjs-zod
- **Database**: PostgreSQL + Prisma 7 (with PrismaPg adapter for connection pooling)
- **Authentication**: Passport + JWT
- **Logging**: Pino + nestjs-pino
- **Documentation**: Swagger (OpenAPI)
- **Storage**: Local filesystem or AWS S3 (optional)
- **Image Processing**: Sharp (optional)
- **Scheduling**: @nestjs/schedule (cron jobs)
- **Utilities**: lodash, phonelib

## Prerequisites

- Node.js >= 22
- PostgreSQL
- pnpm (recommended)

### Optional Dependencies

Install these for additional features:

```bash
# Image variant generation
pnpm add sharp

# AWS S3 storage
pnpm add @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

## Installation

```bash
# Install dependencies
pnpm install

# Generate Prisma client
pnpm exec prisma generate

# Run database migrations
pnpm exec prisma migrate dev
```

## Configuration

Create a `.env` file (or `.env.development` for dev):

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/mydb
JWT_SECRET=your-secret-key-min-32-characters-long
JWT_EXPIRATION=7d
```

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | No | `development` | Environment mode |
| `PORT` | No | `3000` | Server port |
| `DATABASE_URL` | Yes | - | PostgreSQL connection string |
| `JWT_SECRET` | Yes | - | JWT signing secret (min 32 chars) |
| `JWT_EXPIRATION` | No | `7d` | Token expiration time |
| `STORAGE_PROVIDER` | No | `local` | Storage provider (`local` or `s3`) |
| `STORAGE_LOCAL_DIR` | No | `./uploads` | Local storage directory |
| `STORAGE_LOCAL_BASE_URL` | No | `/uploads` | Base URL for local uploads |
| `STORAGE_S3_BUCKET` | If S3 | - | AWS S3 bucket name |
| `STORAGE_S3_REGION` | If S3 | - | AWS S3 region |
| `AWS_ACCESS_KEY_ID` | If S3 | - | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | If S3 | - | AWS secret key |

## Running the Application

```bash
# Development (with hot reload)
pnpm run start:dev

# Production build
pnpm run build
pnpm run start:prod

# Debug mode
pnpm run start:debug
```

## API Documentation

Once running, access the Swagger UI at:
```
http://localhost:3000/api/docs
```

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/sessions` | Login |
| GET | `/sessions/show` | Get current user (protected) |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/users` | Create user |
| GET | `/users` | List users (protected) |
| GET | `/users/:id` | Get user by ID (protected) |
| PATCH | `/users/:id` | Update user (protected) |

### Posts
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/posts` | Create post (protected) |
| GET | `/posts` | List posts |
| GET | `/posts/:id` | Get post by ID |
| PUT | `/posts/:id` | Update post (protected) |
| DELETE | `/posts/:id` | Delete post (protected) |

### Attachments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/attachments/presigned_url` | Get presigned upload URL (protected) |
| GET | `/attachments/blobs/:blobId/variants` | Get all variant URLs (protected) |
| POST | `/attachments/blobs/:blobId/variants` | Generate all variants (protected) |
| GET | `/attachments/blobs/:blobId/variants/:variantName` | Get/create specific variant (protected) |
| DELETE | `/attachments/:id` | Delete attachment (protected) |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Overall health check |
| GET | `/health/liveness` | Liveness probe |
| GET | `/health/readiness` | Readiness probe |

## Project Structure

```
src/
├── config/
│   └── env.schema.ts          # Environment validation with Zod
├── common/
│   ├── decorators/
│   │   └── api-paginated-query.decorator.ts
│   ├── dto/
│   │   └── pagination-query.dto.ts
│   ├── filters/
│   │   └── all-exceptions.filter.ts
│   ├── interceptors/
│   │   └── transform.interceptor.ts
│   ├── schemas/
│   │   └── response.schema.ts  # Response wrappers
│   └── utils/
│       ├── pagination.util.ts
│       └── phone.helper.ts
├── modules/
│   ├── auth/
│   │   ├── dto/
│   │   ├── guards/
│   │   ├── strategies/
│   │   ├── auth.controller.ts
│   │   ├── auth.module.ts
│   │   └── auth.service.ts
│   ├── users/
│   │   ├── dto/
│   │   ├── users.controller.ts
│   │   ├── users.module.ts
│   │   └── users.service.ts
│   ├── posts/
│   │   ├── dto/
│   │   ├── posts.controller.ts
│   │   ├── posts.module.ts
│   │   └── posts.service.ts
│   ├── attachments/
│   │   ├── dto/
│   │   ├── enums/
│   │   │   └── record-type.enum.ts
│   │   ├── storage/
│   │   │   ├── local-storage.provider.ts
│   │   │   ├── s3-storage.provider.ts
│   │   │   ├── storage.interface.ts
│   │   │   └── storage.service.ts
│   │   ├── variants/
│   │   │   ├── variant.interface.ts
│   │   │   └── variants.service.ts
│   │   ├── attachments.controller.ts
│   │   ├── attachments.module.ts
│   │   ├── attachments.service.ts
│   │   └── blob-cleanup.service.ts
│   └── health/
│       ├── health.controller.ts
│       ├── health.module.ts
│       └── prisma.health.ts
├── prisma/
│   ├── prisma.module.ts
│   └── prisma.service.ts
├── app.module.ts
└── main.ts
```

## Authentication

JWT-based authentication with Passport.

### Configuration
- Algorithm: HS256
- Secret: `JWT_SECRET` environment variable (minimum 32 characters)
- Default expiration: 30 days

### Login Flow
1. POST `/sessions` with email and password
2. Receive JWT token in response
3. Include token in `Authorization: Bearer <token>` header

### Login Tracking
Each login updates:
- `signInCount` - Total login count
- `currentSignInAt` / `lastSignInAt` - Timestamps
- `currentSignInIp` - Client IP address

### Password Reset & Email Confirmation
The User model includes fields for:
- Email confirmation (`confirmationToken`, `confirmedAt`)
- Password reset (`resetPasswordToken`, `resetPasswordSentAt`)

These are schema-ready for implementing email verification flows.

## Validation with Zod

DTOs use Zod schemas for validation:

```typescript
import { z } from "zod";
import { createZodDto } from "nestjs-zod";

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1).max(20),
}).strip();

export class CreateUserDto extends createZodDto(createUserSchema) {}

// Type inference for TypeScript
export type CreateUser = z.infer<typeof createUserSchema>;
```

### Validation Features
- Type coercion for query parameters (`z.coerce.number()`)
- Unknown fields are stripped (`.strip()`)
- Automatic Swagger schema generation

### Custom Decorators

**@ApiPaginatedQuery()**
- Adds pagination query parameters to Swagger docs
- Supports additional filter parameters

## File Storage System

The boilerplate includes a flexible file storage system inspired by Rails Active Storage.

### Storage Providers

**Local Storage** (default)
- Files stored in `./uploads` directory
- URLs served from `/uploads/{key}`

**S3 Storage**
- Requires `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`
- Configure via environment variables

### Upload Flow

1. Request a presigned URL:
```bash
POST /attachments/presigned_url
{ "filename": "photo.jpg", "content_type": "image/jpeg" }
```

2. Upload file directly to the returned URL

3. Attach blob to a record (e.g., user avatar, post attachment)

### Image Variants

Requires `sharp` package (optional). Available variants:

| Name | Size | Fit | Format | Quality |
|------|------|-----|--------|---------|
| `thumbnail` | 150x150 | cover | webp | 80 |
| `small` | 320x320 | inside | webp | 80 |
| `medium` | 640x640 | inside | webp | 85 |
| `large` | 1280x1280 | inside | webp | 85 |

Variants are generated on-demand and cached.

## Response Formats

### Success Response
```json
{
  "data": {
    "id": "123",
    "email": "user@example.com"
  }
}
```

### Paginated Response
```json
{
  "records": [...],
  "meta": {
    "currentPage": 1,
    "perPage": 20,
    "totalPages": 5,
    "totalCount": 100
  }
}
```

### Error Response
```json
{
  "errors": [
    {
      "code": "invalid",
      "title": "Validation Error",
      "detail": "Invalid email",
      "specific_details": {},
      "source": { "pointer": "/data/attributes/email" }
    }
  ]
}
```

### Error Handling

The global exception filter handles:

| Error Type | HTTP Status | Description |
|------------|-------------|-------------|
| ZodError | 400 | Validation errors with field details |
| HttpException | Various | NestJS HTTP exceptions |
| Prisma P2002 | 409 | Unique constraint violation |
| Prisma P2025 | 404 | Record not found |
| Other Prisma | 500 | Database errors |
| Generic | 500 | Unexpected errors (logged) |

## Testing

```bash
# Unit tests
pnpm test

# Watch mode
pnpm test:watch

# Coverage
pnpm test:cov

# E2E tests
pnpm test:e2e
```

## Logging

### Development
Pretty-printed colored logs:
```
10:30:45 INFO  Application is running on: http://localhost:3000
```

### Production
JSON structured logs for log aggregation:
```json
{"level":30,"time":1699000000000,"msg":"Application is running"}
```

## Database

```bash
# Generate Prisma Client
pnpm exec prisma generate

# Run Migrations
pnpm exec prisma migrate dev

# Open Prisma Studio
pnpm exec prisma studio
```

### Database Models

**User**
- Email/password authentication
- Profile fields (firstName, lastName, address, phone)
- Avatar attachment support
- Email confirmation tokens
- Password reset tokens
- Login tracking (sign-in count, timestamps, IP)

**Post**
- Title and content
- Belongs to author (User)
- Multiple attachments support

**Attachment** (Active Storage pattern)
- Links blobs to records (User or Post)
- Named attachments (e.g., "avatar", "document")

**Blob**
- File metadata (filename, content type, size, checksum)
- Storage service name (local or s3)
- Unique key for storage

**VariantRecord**
- Tracks generated image variants
- SHA256 digest of transformation parameters

## Scheduled Jobs

The application includes automated background jobs using `@nestjs/schedule`:

**Blob Cleanup** (Daily at 3 AM)
- Removes orphaned blobs (created but never attached)
- Only removes blobs older than 24 hours
- Processes in batches of 100
- Deletes from storage and database

## Linting & Formatting

```bash
# Lint
pnpm lint

# Format
pnpm format
```

## Documentation

See [WORKFLOW.md](./WORKFLOW.md) for detailed documentation on:
- Application bootstrap flow
- Request lifecycle
- Authentication flow
- Error handling pipeline
- Response transformation

## License

UNLICENSED
