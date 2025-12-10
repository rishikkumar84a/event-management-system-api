# API Workflow & Request Flow

## Authentication Flow

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       │ POST /api/auth/register
       ▼
┌─────────────────────────┐
│  Auth Controller        │
│  - Validate input       │
│  - Check existing user  │
│  - Hash password        │
│  - Create user          │
│  - Generate JWT token   │
└──────┬──────────────────┘
       │
       ▼
┌─────────────┐
│   MongoDB   │
│  (Users)    │
└─────────────┘

Return: { user, token }
```

## Event Creation & Approval Flow

```
┌─────────────┐                          ┌─────────────┐
│    User     │                          │    Admin    │
└──────┬──────┘                          └──────┬──────┘
       │                                        │
       │ POST /api/events                       │
       │ (with JWT token)                       │
       ▼                                        │
┌─────────────────────────┐                    │
│  Auth Middleware        │                    │
│  - Verify JWT           │                    │
│  - Attach user to req   │                    │
└──────┬──────────────────┘                    │
       │                                        │
       ▼                                        │
┌─────────────────────────┐                    │
│  Event Controller       │                    │
│  - Validate input       │                    │
│  - Set status=pending   │                    │
│  - Set createdBy        │                    │
│  - Save event           │                    │
└──────┬──────────────────┘                    │
       │                                        │
       ▼                                        │
┌─────────────┐                                │
│   MongoDB   │                                │
│  (Events)   │◄───────────────────────────────┤
└─────────────┘                                │
       │                                        │
       │                    GET /api/admin/events?status=pending
       │                    (with admin JWT token)
       │                                        │
       │                                        ▼
       │                          ┌─────────────────────────┐
       │                          │  Auth + Role Middleware │
       │                          │  - Verify JWT           │
       │                          │  - Check role=admin     │
       │                          └──────┬──────────────────┘
       │                                 │
       │                                 ▼
       │                          ┌─────────────────────────┐
       │                          │  Admin Controller       │
       │                          │  - Fetch pending events │
       │                          └─────────────────────────┘
       │                                 │
       │                POST /api/admin/events/:id/approve
       │                                 │
       │                                 ▼
       │                          ┌─────────────────────────┐
       │                          │  Admin Controller       │
       │                          │  - Set status=approved  │
       │                          │  - Save event           │
       └─────────────────────────►└─────────────────────────┘

Event now available for registration!
```

## Event Registration Flow

```
┌─────────────┐
│    User     │
└──────┬──────┘
       │
       │ GET /api/events?availableOnly=true
       ▼
┌─────────────────────────┐
│  Event Controller       │
│  - Fetch approved events│
│  - Filter by capacity   │
│  - Calculate remaining  │
└──────┬──────────────────┘
       │
       │ Returns: List of available events
       │
       │ POST /api/events/:id/register
       │ (with JWT token)
       ▼
┌─────────────────────────┐
│  Auth Middleware        │
│  - Verify JWT           │
│  - Check role=user      │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│  Registration Controller│
│  - Check event approved │
│  - Check date valid     │
│  - Check capacity       │
│  - Check duplicate      │
│  - Create registration  │
└──────┬──────────────────┘
       │
       ▼
┌─────────────┐
│   MongoDB   │
│(Registrations)
└─────────────┘

Success: User registered for event!
```

## Data Relationships

```
┌────────────┐
│    User    │
│            │
│ - name     │
│ - email    │
│ - password │
│ - role     │
└─────┬──────┘
      │
      │ createdBy
      │
      ▼
┌────────────┐          ┌────────────────┐
│   Event    │◄─────────│  Registration  │
│            │   event  │                │
│ - title    │          │ - user         │
│ - date     │          │ - event        │
│ - capacity │          │ - registeredAt │
│ - status   │          └────────┬───────┘
└────────────┘                   │
                                 │ user
                                 │
                           ┌─────▼──────┐
                           │    User    │
                           └────────────┘
```

## Middleware Chain Example

```
Request: POST /api/events/:id/register
│
├─► helmet() - Add security headers
├─► cors() - Handle CORS
├─► express.json() - Parse JSON body
├─► protect() - Verify JWT, attach user
├─► registerForEvent() - Handle registration logic
└─► errorHandler() - Catch any errors
```

## Response Flow

```
Controller
    │
    ▼
┌─────────────────────────┐
│  Success               │
│                        │
│  res.status(201).json({│
│    success: true,      │
│    message: "...",     │
│    data: {...}         │
│  })                    │
└────────────────────────┘
    │
    ▼
   Client

OR

Controller throws error
    │
    ▼
┌─────────────────────────┐
│  Error Handler          │
│  Middleware             │
│                         │
│  - Format error         │
│  - Set status code      │
│  - Return JSON          │
└────────────────────────┘
    │
    ▼
res.status(error.code).json({
  success: false,
  message: "..."
})
    │
    ▼
   Client
```

## Status Transitions

```
Event Lifecycle:

  Create Event
       │
       ▼
  ┌─────────┐
  │ PENDING │
  └────┬────┘
       │
       ├──► Admin Approve ──┐
       │                    │
       └──► Admin Reject    │
                            │
                            ▼
                     ┌──────────┐
                     │ APPROVED │ ◄── Users can register
                     └──────────┘
                            │
                            ▼
                    Users register/cancel
```

## Complete Request Example

```
1. User Registration
   POST /api/auth/register
   Body: { name, email, password }
   → Response: { user, token }

2. Create Event (as user)
   POST /api/events
   Headers: Authorization: Bearer <token>
   Body: { title, description, date, time, location, capacity }
   → Response: { event with status: "pending" }

3. Admin Login
   POST /api/auth/login
   Body: { email (admin), password }
   → Response: { user (admin), token }

4. Approve Event (as admin)
   POST /api/admin/events/:id/approve
   Headers: Authorization: Bearer <admin-token>
   → Response: { event with status: "approved" }

5. View Events (as user)
   GET /api/events?availableOnly=true
   → Response: { events: [...], pagination: {...} }

6. Register for Event (as user)
   POST /api/events/:id/register
   Headers: Authorization: Bearer <user-token>
   → Response: { registration with user and event details }

7. View Registrations
   GET /api/registrations/me
   Headers: Authorization: Bearer <user-token>
   → Response: { registrations: [...] }
```
