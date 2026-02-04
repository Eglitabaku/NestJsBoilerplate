# Application Workflow Documentation

This document describes the key flows and architecture patterns used in this NestJS boilerplate.

## Application Bootstrap Flow

```
1. main.ts
   ├── patchNestJsSwagger()     # Patches Swagger for Zod DTO support
   ├── NestFactory.create()     # Creates app with buffered logs
   ├── app.useLogger(pino)      # Sets up Pino structured logging
   ├── app.useGlobalInterceptors()  # Response transformation
   ├── SwaggerModule.setup()    # API documentation at /api/docs
   └── app.listen()             # Start HTTP server

2. AppModule initialization
   ├── ConfigModule             # Environment validation via Zod
   ├── LoggerModule (Pino)      # Pretty print (dev) / JSON (prod)
   ├── PrismaModule             # Database connection
   ├── Feature Modules          # Auth, Users, Posts, Attachments
   └── HealthModule             # Health check endpoints
```

## Request Lifecycle

```
Incoming Request
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  1. Pino HTTP Logger (middleware)                           │
│     - Logs request start (production only for auto-logging) │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  2. Guards (e.g., JwtAuthGuard)                             │
│     - Validates JWT token                                   │
│     - Attaches user to request                              │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  3. ZodValidationPipe (global)                              │
│     - Validates @Body(), @Query(), @Param()                 │
│     - Strips unknown fields (.strip())                      │
│     - Transforms types (coerce)                             │
│     - Throws ZodError on validation failure                 │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  4. Controller Method                                       │
│     - Receives validated DTOs                               │
│     - Calls service layer                                   │
│     - Returns response                                      │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  5. TransformInterceptor                                    │
│     - Wraps response in { data: ... }                       │
│     - Passes through paginated responses as-is              │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  6. AllExceptionsFilter (on error)                          │
│     - Handles ZodError → 400 with validation details        │
│     - Handles HttpException → appropriate status            │
│     - Handles Prisma errors → 409/404/500                   │
│     - Returns standardized error response                   │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
HTTP Response
```

## Authentication Flow

### Login Flow
```
POST /sessions
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  1. LoginDto validation (Zod)                               │
│     - email: string().email()                               │
│     - password: string().min(1)                             │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  2. AuthService.login()                                     │
│     - Find user by email                                    │
│     - Verify password with bcrypt                           │
│     - Generate JWT token                                    │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
Response: { id, email, firstName, lastName, authenticationToken }
```

### Protected Route Flow
```
GET /users (with Authorization header)
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  1. JwtAuthGuard                                            │
│     - Extracts Bearer token from header                     │
│     - Verifies JWT signature                                │
│     - Calls JwtStrategy.validate()                          │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────┐
│  2. JwtStrategy.validate()                                  │
│     - Decodes payload { sub: userId }                       │
│     - Loads user from database                              │
│     - Returns user (attached to req.user)                   │
└─────────────────────────────────────────────────────────────┘
       │
       ▼
Controller receives authenticated request
```

## Error Handling Pipeline

### Error Response Format
```json
{
  "errors": [
    {
      "code": "invalid",
      "title": "Validation Error",
      "detail": "Invalid email",
      "specific_details": { "code": "invalid_string" },
      "source": { "pointer": "/data/attributes/email" }
    }
  ]
}
```

### Error Type Mapping
| Error Type | HTTP Status | Code |
|------------|-------------|------|
| ZodError | 400 | `invalid` |
| HttpException | varies | normalized from error |
| Prisma P2002 (unique) | 409 | `taken` |
| Prisma P2025 (not found) | 404 | `not_found` |
| Unknown Error | 500 | `internal_error` |

## Response Transformation

### Single Resource
```json
{
  "data": {
    "id": "123",
    "email": "user@example.com",
    ...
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

## Logging

### Development Mode
Pretty-printed logs with colors:
```
10:30:45 INFO  Application is running on: http://localhost:3000
10:30:46 DEBUG GET /health 200 15ms
```

### Production Mode
JSON structured logs for log aggregation:
```json
{"level":30,"time":1699000000000,"msg":"Application is running","url":"http://localhost:3000"}
```

## Health Checks

| Endpoint | Purpose | Checks |
|----------|---------|--------|
| `GET /health` | Overall health | Database connectivity |
| `GET /health/liveness` | K8s liveness probe | App is running (instant) |
| `GET /health/readiness` | K8s readiness probe | Database connectivity |

## DTO Pattern with Zod

```typescript
// Schema definition
export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
}).strip();

// DTO class for NestJS integration
export class CreateUserDto extends createZodDto(createUserSchema) {}

// Type inference for TypeScript
export type CreateUser = z.infer<typeof createUserSchema>;
```

## Environment Configuration

Environment variables are validated at startup using Zod:

```typescript
// src/config/env.schema.ts
export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRATION: z.string().default("7d"),
});
```

Invalid configuration will fail fast at startup with a descriptive error message.
