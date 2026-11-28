# Week 6 — Role-Based Access

> JWT authentication with user/admin roles, protected client admin route, server-side authorization middleware and ownership-aware post management.

**Submission:** SDM Technology Internship · Intern ID `SDM/C/13`

This ZIP is a complete, independently runnable PostPilot project. The implementation includes the assigned Week 6 feature and the supporting authentication, post management, UI, configuration, and documentation needed to evaluate it.

# PostPilot — Week 6 Full-Stack Publishing Platform

> A polished, responsive blog platform built to demonstrate three practical backend engineering capabilities: **server-side discovery**, **validated image uploads**, and **role-based access control**.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-111827?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb)
![Cloudinary](https://img.shields.io/badge/Media-Cloudinary-3448C5?logo=cloudinary)
![License](https://img.shields.io/badge/License-Educational-blue)

## 1. Project overview

PostPilot is a full-stack publishing workspace where readers can discover posts and authenticated users can publish content. The project keeps the user interface intentionally lightweight while placing important responsibilities on the server: query filtering, pagination, media validation, authentication, and authorization.

This repository is organized as a complete runnable project rather than a collection of isolated snippets.

### Week 6 deliverables

| Task | Implementation |
|---|---|
| Search, pagination & filters | MongoDB-backed server-side search, category filter, sorting, bounded page size, total count and pagination metadata |
| File upload | Cloudinary image storage, MIME allow-list, upload-size limit, ownership checks and image replacement cleanup |
| Role-based access | JWT authentication, `user` / `admin` roles, server-side authorization middleware and protected write operations |

## 2. Features

- Responsive editorial-style frontend with mobile layout.
- Server-side search across title, excerpt, content and tags.
- Category filtering and newest / oldest / alphabetical sorting.
- Bounded pagination with `totalPages`, `hasNextPage` and `hasPreviousPage`.
- User registration and login with bcrypt password hashing.
- JWT-protected endpoints.
- Cloudinary image uploads with file type and size validation.
- Users can manage their own posts; administrators can manage any post.
- Admin-only overview endpoint.
- Request logging, Helmet security headers, compression and API rate limiting.
- Centralized error handling and input constraints at the data-model layer.

## 3. Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript | Responsive UI and API integration |
| Backend | Node.js, Express | REST API and middleware |
| Database | MongoDB, Mongoose | Persistent users and posts |
| Authentication | JSON Web Token, bcryptjs | Signed sessions and password hashing |
| Media | Cloudinary, Multer | Image processing and storage |
| Hardening | Helmet, express-rate-limit, compression | Security headers, throttling and response compression |

## 4. Architecture

```text
Browser
  │
  ├── public/index.html, styles.css, app.js
  │
  ▼
Express application
  ├── /api/auth       Registration, login, current user
  ├── /api/posts      Search, filters, pagination, CRUD
  ├── Auth middleware JWT verification
  ├── Role middleware user/admin authorization
  └── Upload middleware MIME + size validation
         │                    │
         ▼                    ▼
      MongoDB              Cloudinary
   Users + Posts          Post images
```

## 5. Project structure

```text
PostPilot/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── scripts/
│   └── seed-admin.js
├── src/
│   ├── config/cloudinary.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   └── upload.middleware.js
│   ├── models/
│   │   ├── Post.js
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── post.routes.js
│   └── utils/asyncHandler.js
├── Output/
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## 6. Requirements

- Node.js 18.18 or later
- npm 9 or later
- MongoDB local instance or MongoDB Atlas database
- Cloudinary account for image upload functionality
- Git (optional, for version control)

## 7. Installation and setup

### Step 1 — Install dependencies

```bash
npm install
```

### Step 2 — Configure environment

Copy `.env.example` to `.env` and fill in the values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/postpilot
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5000
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=UseAUniquePassword123!
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
MAX_UPLOAD_MB=5
```

**Never commit `.env`.** The example file contains placeholders only. Use a unique JWT secret and strong admin password.

### Step 3 — Start MongoDB

Start your local MongoDB service, or use a MongoDB Atlas connection string in `MONGODB_URI`.

### Step 4 — Create the administrator account

```bash
npm run seed:admin
```

The script creates or updates the account identified by `ADMIN_EMAIL` and assigns the `admin` role. Keep the credentials private.

### Step 5 — Run the application

```bash
npm run dev
```

Open **http://localhost:5000**.

For a production-style start:

```bash
npm start
```

## 8. API reference

All responses are JSON unless otherwise stated.

### Health

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Service health check |

### Authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create a standard user account |
| POST | `/api/auth/login` | Public | Authenticate and receive JWT |
| GET | `/api/auth/me` | Authenticated | Return the current user |

Registration example:

```json
{
  "name": "Alex Morgan",
  "email": "alex@example.com",
  "password": "A-Strong-Password-123"
}
```

Login example:

```json
{
  "email": "alex@example.com",
  "password": "A-Strong-Password-123"
}
```

### Posts

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/posts` | Public | Search, filter, sort and paginate |
| GET | `/api/posts/:id` | Public | Read a single post |
| POST | `/api/posts` | Authenticated | Create a post |
| POST | `/api/posts/:id/image` | Author or admin | Upload / replace post image |
| PATCH | `/api/posts/:id` | Author or admin | Update post |
| DELETE | `/api/posts/:id` | Author or admin | Delete post |
| GET | `/api/posts/admin/overview` | Admin | Read platform counts |

### Search and pagination example

```http
GET /api/posts?page=2&limit=6&search=javascript&category=Engineering&sort=newest
```

Example response shape:

```json
{
  "data": [],
  "pagination": {
    "page": 2,
    "limit": 6,
    "total": 14,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPreviousPage": true
  },
  "filters": {
    "search": "javascript",
    "category": "Engineering",
    "sort": "newest"
  }
}
```

The server clamps `page` to a positive integer and `limit` to the range 1–24. Search input is length-limited and escaped before being used in a regular expression. Database filtering, sorting, counting, skipping and limiting happen on the server.

### Create post example

Send a JSON body with a valid Bearer token:

```json
{
  "title": "Building better API contracts",
  "excerpt": "A practical look at predictable REST interfaces.",
  "content": "A useful API contract makes client and server responsibilities explicit...",
  "category": "Engineering",
  "tags": ["api", "backend"]
}
```

### Upload an image

Send `multipart/form-data` to `/api/posts/:id/image` with a field named `image`. Include:

```http
Authorization: Bearer YOUR_JWT
```

Allowed formats: JPEG, PNG, WEBP and GIF. Maximum size is controlled by `MAX_UPLOAD_MB` (5 MB by default). Cloudinary credentials are required for this endpoint.

## 9. Authorization model

| Action | Guest | User | Admin |
|---|---:|---:|---:|
| Read posts | ✓ | ✓ | ✓ |
| Search / filter / paginate | ✓ | ✓ | ✓ |
| Create a post | — | ✓ | ✓ |
| Edit own post | — | ✓ | ✓ |
| Edit another user's post | — | — | ✓ |
| Delete own post | — | ✓ | ✓ |
| Delete another user's post | — | — | ✓ |
| Admin overview | — | — | ✓ |

The client may adapt its interface to the current role, but the server is the security boundary. Every protected route verifies the JWT and checks permissions independently. A hidden button is not treated as authorization.

## 10. Validation and error handling

- Required post fields are enforced by Mongoose schema validation.
- Passwords must contain at least eight characters and are hashed with bcrypt.
- Duplicate email registration returns HTTP 409.
- Missing / invalid credentials return HTTP 401.
- Insufficient permissions return HTTP 403.
- Invalid identifiers return HTTP 400.
- Missing resources return HTTP 404.
- Unsupported upload formats and oversized files are rejected.
- Upload endpoint returns HTTP 503 when Cloudinary is not configured.

## 11. Testing checklist

Before submission, run through these checks with MongoDB and Cloudinary configured:

- [ ] Health endpoint returns `status: ok`.
- [ ] A visitor can register and log in.
- [ ] A signed-in user can create a post.
- [ ] Search returns matching records across supported fields.
- [ ] Category and sort controls change the server response.
- [ ] Page navigation returns different result windows and correct metadata.
- [ ] A valid image uploads and appears on its post.
- [ ] An unsupported file type is rejected.
- [ ] A file exceeding the configured limit is rejected.
- [ ] A user cannot edit or delete another user's post.
- [ ] An admin can manage posts across users.
- [ ] The admin overview endpoint rejects non-admin users.

## 12. Output evidence

The `Output/` directory contains representative interface preview images for the submission package. They illustrate the intended desktop and mobile presentation. Capture fresh screenshots from your own running instance after configuring the database and services, and replace or supplement these previews before claiming runtime verification.

## 13. Deployment

The application can be deployed to a Node.js host such as Render, Railway or a VPS.

1. Provision MongoDB Atlas and Cloudinary.
2. Push the repository to GitHub.
3. Configure the environment variables in the hosting dashboard.
4. Set the start command to `npm start`.
5. Run the admin seed script once using the deployment environment.
6. Configure `CLIENT_ORIGIN` to the deployed origin.
7. Verify `/api/health`, authentication, post listing and image upload.

Do not place credentials in frontend code or commit secrets to GitHub.

## 14. Known scope and production considerations

This is an internship-grade reference implementation, not a fully audited production service. For a public production launch, add automated integration tests, refresh-token rotation or secure cookie sessions, CSRF protection if cookie auth is adopted, stricter schema-level sanitization, observability, backups, and a dedicated admin-management workflow. The browser demo stores its JWT in local storage for simplicity; assess the XSS implications before using that approach in a real deployment.

---

**Project:** PostPilot  
**Track:** Full Stack Development — Week 6  
**Focus:** Search & Pagination · File Upload · Role-Based Access Control
