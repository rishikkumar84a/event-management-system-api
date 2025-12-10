# Event Management System API

A complete backend API for an Event Management System built with Node.js, Express.js, and MongoDB. This system allows users to create and manage events, register for events, and includes an admin approval workflow.

## Author

**Rishik Kumar Chaurasiya**

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **express-validator** - Input validation
- **helmet** - Security headers
- **cors** - Cross-origin resource sharing

## Features

### User Features
- User registration and authentication
- Create events (requires admin approval)
- View approved events with filtering and pagination
- Register for approved events
- Cancel event registrations
- View personal registrations

### Admin Features
- View all events regardless of status
- Approve or reject pending events
- Manage events with advanced filtering

### Event Management
- Events require admin approval before users can register
- Capacity management - prevents overbooking
- Date-based filtering and location search
- Availability filtering (only show events with remaining capacity)

## Project Structure

```
event-management-system-api/
├── src/
│   ├── config/
│   │   └── db.js                    # MongoDB connection
│   ├── models/
│   │   ├── User.js                  # User model
│   │   ├── Event.js                 # Event model
│   │   └── Registration.js          # Registration model
│   ├── controllers/
│   │   ├── authController.js        # Authentication logic
│   │   ├── eventController.js       # Event CRUD operations
│   │   ├── adminController.js       # Admin operations
│   │   └── registrationController.js # Registration logic
│   ├── routes/
│   │   ├── authRoutes.js            # Auth endpoints
│   │   ├── eventRoutes.js           # Event endpoints
│   │   ├── adminRoutes.js           # Admin endpoints
│   │   └── registrationRoutes.js    # Registration endpoints
│   ├── middleware/
│   │   ├── authMiddleware.js        # JWT verification
│   │   ├── roleMiddleware.js        # Role-based access
│   │   └── errorMiddleware.js       # Error handling
│   ├── utils/
│   │   ├── generateToken.js         # JWT generation
│   │   ├── ApiError.js              # Custom error class
│   │   └── ApiResponse.js           # Response helper
│   └── server.js                    # Application entry point
├── .env                             # Environment variables
├── .gitignore                       # Git ignore file
└── package.json                     # Dependencies and scripts
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### Steps

1. **Clone the repository** (or navigate to the project folder)
   ```bash
   cd event-management-system-api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Create a `.env` file in the root directory with the following variables:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/event-management-system
   JWT_SECRET=your_jwt_secret_key_here_change_in_production
   JWT_EXPIRES_IN=7d
   NODE_ENV=development
   ```

   **Important:** Change `JWT_SECRET` to a strong, random string in production.

4. **Start MongoDB**
   
   Make sure MongoDB is running on your system:
   ```bash
   # If using local MongoDB
   mongod
   
   # Or use MongoDB Atlas connection string in MONGO_URI
   ```

5. **Run the application**

   Development mode (with auto-reload):
   ```bash
   npm run dev
   ```

   Production mode:
   ```bash
   npm start
   ```

6. **Verify the server is running**
   
   Open your browser or API client and navigate to:
   ```
   http://localhost:5000
   ```
   
   You should see:
   ```json
   {
     "success": true,
     "message": "Event Management System API",
     "version": "1.0.0"
   }
   ```

## API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication

All authenticated routes require a JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## API Endpoints

### Authentication Routes

#### 1. Register User
**POST** `/api/auth/register`

**Access:** Public

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "64abc123...",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### 2. Login User
**POST** `/api/auth/login`

**Access:** Public

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Logged in successfully",
  "data": {
    "user": {
      "id": "64abc123...",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### 3. Get Current User
**GET** `/api/auth/me`

**Access:** Private

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "64abc123...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Event Routes

#### 4. Create Event
**POST** `/api/events`

**Access:** Private

**Request Body:**
```json
{
  "title": "Tech Conference 2024",
  "description": "Annual technology conference featuring latest innovations",
  "date": "2024-12-25",
  "time": "09:00 AM",
  "location": "Convention Center, New York",
  "capacity": 500
}
```

**Response:**
```json
{
  "success": true,
  "message": "Event created successfully and pending approval",
  "data": {
    "_id": "64def456...",
    "title": "Tech Conference 2024",
    "description": "Annual technology conference featuring latest innovations",
    "date": "2024-12-25T00:00:00.000Z",
    "time": "09:00 AM",
    "location": "Convention Center, New York",
    "capacity": 500,
    "status": "pending",
    "createdBy": "64abc123...",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

#### 5. Get All Events
**GET** `/api/events`

**Access:** Public

**Query Parameters:**
- `date` - Filter by exact date (YYYY-MM-DD)
- `startDate` - Filter by date range start
- `endDate` - Filter by date range end
- `location` - Filter by location (partial match)
- `availableOnly` - Show only events with available capacity (true/false)
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)

**Example:**
```
GET /api/events?location=New York&availableOnly=true&page=1&limit=10
```

**Response:**
```json
{
  "success": true,
  "data": {
    "events": [
      {
        "_id": "64def456...",
        "title": "Tech Conference 2024",
        "description": "Annual technology conference",
        "date": "2024-12-25T00:00:00.000Z",
        "time": "09:00 AM",
        "location": "Convention Center, New York",
        "capacity": 500,
        "status": "approved",
        "createdBy": {
          "_id": "64abc123...",
          "name": "John Doe",
          "email": "john@example.com"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 50,
      "totalPages": 5
    }
  }
}
```

#### 6. Get Event by ID
**GET** `/api/events/:id`

**Access:** Public

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "64def456...",
    "title": "Tech Conference 2024",
    "description": "Annual technology conference",
    "date": "2024-12-25T00:00:00.000Z",
    "time": "09:00 AM",
    "location": "Convention Center, New York",
    "capacity": 500,
    "status": "approved",
    "createdBy": {
      "_id": "64abc123...",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "registrationCount": 150,
    "remainingCapacity": 350
  }
}
```

#### 7. Update Event
**PUT** `/api/events/:id`

**Access:** Private (Creator or Admin)

**Request Body:**
```json
{
  "title": "Updated Tech Conference 2024",
  "description": "Updated description",
  "date": "2024-12-26",
  "time": "10:00 AM",
  "location": "New Convention Center, New York",
  "capacity": 600
}
```

**Response:**
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": { /* updated event object */ }
}
```

#### 8. Delete Event
**DELETE** `/api/events/:id`

**Access:** Private (Creator or Admin)

**Response:**
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": {}
}
```

---

### Registration Routes

#### 9. Register for Event
**POST** `/api/events/:id/register`

**Access:** Private (User role only)

**Response:**
```json
{
  "success": true,
  "message": "Successfully registered for event",
  "data": {
    "_id": "64ghi789...",
    "user": {
      "_id": "64abc123...",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "event": {
      "_id": "64def456...",
      "title": "Tech Conference 2024",
      "date": "2024-12-25T00:00:00.000Z",
      "time": "09:00 AM",
      "location": "Convention Center, New York"
    },
    "registeredAt": "2024-01-01T00:00:00.000Z"
  }
}
```

#### 10. Cancel Registration
**DELETE** `/api/events/:id/cancel`

**Access:** Private (User role only)

**Response:**
```json
{
  "success": true,
  "message": "Registration cancelled successfully",
  "data": {}
}
```

#### 11. Get My Registrations
**GET** `/api/registrations/me`

**Access:** Private

**Response:**
```json
{
  "success": true,
  "data": {
    "registrations": [
      {
        "_id": "64ghi789...",
        "event": {
          "_id": "64def456...",
          "title": "Tech Conference 2024",
          "description": "Annual technology conference",
          "date": "2024-12-25T00:00:00.000Z",
          "time": "09:00 AM",
          "location": "Convention Center, New York",
          "capacity": 500,
          "status": "approved"
        },
        "registeredAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "count": 1
  }
}
```

---

### Admin Routes

All admin routes require authentication with admin role.

#### 12. Get All Events (Admin)
**GET** `/api/admin/events`

**Access:** Private/Admin

**Query Parameters:**
- `status` - Filter by status (pending/approved/rejected)
- `date` - Filter by date
- `location` - Filter by location
- `page` - Page number
- `limit` - Items per page

**Example:**
```
GET /api/admin/events?status=pending&page=1&limit=10
```

**Response:**
```json
{
  "success": true,
  "data": {
    "events": [ /* array of events with all statuses */ ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "totalPages": 3
    }
  }
}
```

#### 13. Approve Event
**POST** `/api/admin/events/:id/approve`

**Access:** Private/Admin

**Response:**
```json
{
  "success": true,
  "message": "Event approved successfully",
  "data": {
    "_id": "64def456...",
    "title": "Tech Conference 2024",
    "status": "approved",
    /* other event fields */
  }
}
```

#### 14. Reject Event
**POST** `/api/admin/events/:id/reject`

**Access:** Private/Admin

**Response:**
```json
{
  "success": true,
  "message": "Event rejected successfully",
  "data": {
    "_id": "64def456...",
    "title": "Tech Conference 2024",
    "status": "rejected",
    /* other event fields */
  }
}
```

---

## Usage Examples

### 1. Complete User Flow

**Step 1: Register a new user**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

**Step 2: Login**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```
Save the token from the response.

**Step 3: Create an event**
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "title": "Tech Meetup",
    "description": "Monthly tech meetup for developers",
    "date": "2024-12-20",
    "time": "06:00 PM",
    "location": "Tech Hub, Downtown",
    "capacity": 50
  }'
```

### 2. Admin Flow

**Step 1: Create admin user** (manually set role to 'admin' in database)
```javascript
// In MongoDB shell or Compass
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```

**Step 2: Login as admin** (same as user login)

**Step 3: View pending events**
```bash
curl -X GET 'http://localhost:5000/api/admin/events?status=pending' \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE"
```

**Step 4: Approve an event**
```bash
curl -X POST http://localhost:5000/api/admin/events/EVENT_ID/approve \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE"
```

### 3. Registration Flow

**Step 1: View approved events**
```bash
curl -X GET 'http://localhost:5000/api/events?availableOnly=true'
```

**Step 2: Register for an event**
```bash
curl -X POST http://localhost:5000/api/events/EVENT_ID/register \
  -H "Authorization: Bearer USER_TOKEN_HERE"
```

**Step 3: View my registrations**
```bash
curl -X GET http://localhost:5000/api/registrations/me \
  -H "Authorization: Bearer USER_TOKEN_HERE"
```

**Step 4: Cancel registration**
```bash
curl -X DELETE http://localhost:5000/api/events/EVENT_ID/cancel \
  -H "Authorization: Bearer USER_TOKEN_HERE"
```

---

## Error Handling

All errors follow this format:

```json
{
  "success": false,
  "message": "Error description"
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request / Validation Error
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

---

## Validation Rules

### User Registration
- Name: minimum 2 characters
- Email: valid email format
- Password: minimum 6 characters

### Event Creation
- Title: minimum 3 characters
- Description: minimum 10 characters
- Date: valid ISO 8601 date
- Time: required
- Location: required
- Capacity: minimum 1

---

## Security Features

- Password hashing with bcrypt
- JWT-based authentication
- Role-based access control (RBAC)
- Helmet.js for security headers
- CORS enabled
- Input validation and sanitization
- MongoDB injection prevention

---

## Development

### Project Dependencies

**Production:**
- `express` - Web framework
- `mongoose` - MongoDB ODM
- `dotenv` - Environment variables
- `jsonwebtoken` - JWT implementation
- `bcryptjs` - Password hashing
- `express-validator` - Input validation
- `helmet` - Security headers
- `cors` - CORS middleware

**Development:**
- `nodemon` - Auto-reload during development

### Scripts

```bash
npm start       # Start production server
npm run dev     # Start development server with nodemon
```

---

## License

ISC

---

## Contact

**Rishik Kumar Chaurasiya**
- Email: rishikkumarchaurasiya@gmail.com
- LinkedIn: [https://www.linkedin.com/in/rishikkumar84ya/](https://www.linkedin.com/in/rishikkumar84ya/)
- GitHub: [https://github.com/rishikkumar84a](https://github.com/rishikkumar84a)

---

## Future Enhancements

- Email notifications for event approvals and registrations
- Event categories and tags
- Search functionality
- Image upload for events
- Event reviews and ratings
- Waiting list for full events
- Export registrations to CSV
- Analytics dashboard for admins
