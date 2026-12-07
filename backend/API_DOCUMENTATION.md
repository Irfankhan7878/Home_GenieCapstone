# Cooperative Workforce & Service Marketplace — API Documentation

> **Base URL (Local)**: `http://localhost:8787`  
> **Production Base URL**: `https://<your-worker-subdomain>.workers.dev`  
> **API Version**: `v1`  
> **Protocol**: HTTP/1.1 or HTTP/2 over HTTPS (JSON format)

All API responses follow the standard response envelope:
```json
{
  "success": true,
  "message": "Optional descriptive status message",
  "data": { ... },
  "error": null
}
```

---

## 📑 Table of Contents

1. [System & Health](#1-system--health)
   - [`GET /`](#get-)
   - [`GET /api/v1/health`](#get-apiv1health)
2. [Authentication Module](#2-authentication-module)
   - [`POST /api/v1/auth/signup`](#post-apiv1authsignup)
   - [`POST /api/v1/auth/login`](#post-apiv1authlogin)
   - [`GET /api/v1/auth/me`](#get-apiv1authme)
3. [User Onboarding Module](#3-user-onboarding-module)
   - [`GET /api/v1/onboarding/status`](#get-apiv1onboardingstatus)
   - [`GET /api/v1/onboarding`](#get-apiv1onboarding)
   - [`POST /api/v1/onboarding` (Normal User)](#post-apiv1onboarding-normal-user)
   - [`POST /api/v1/onboarding` (Worker)](#post-apiv1onboarding-worker)
   - [`POST /api/v1/onboarding` (Company)](#post-apiv1onboarding-company)
4. [User Role-Based Dashboard Module](#4-user-role-based-dashboard-module)
   - [Profile Management (`GET / PUT /api/v1/user/profile`)](#41-profile-management)
   - [Browse Services (`GET /api/v1/user/services`)](#42-browse-services)
   - [Search Workers (`GET /api/v1/user/workers/search`)](#43-search-workers)
   - [Worker Details (`GET /api/v1/user/workers/:id`)](#44-worker-public-profile)
   - [Book Services & My Bookings (`POST / GET / PATCH /api/v1/user/bookings`)](#45-book-services--my-bookings)
   - [Saved Workers (`GET / POST / DELETE /api/v1/user/saved-workers`)](#46-saved-workers-favorites)
   - [In-App Messages (`GET / POST /api/v1/user/messages`)](#47-in-app-messaging)
   - [Payments & Billing (`GET / POST /api/v1/user/payments`)](#48-payments--billing)
   - [Reviews & Ratings (`POST / GET /api/v1/user/reviews`)](#49-reviews--ratings)
   - [Settings & Preferences (`GET / PATCH /api/v1/user/settings`)](#410-user-settings)
   - [Help & Support (`GET / POST /api/v1/user/support`)](#411-help--support)
   - [Notifications (`GET / PATCH /api/v1/user/notifications`)](#412-in-app-notifications)
5. [Worker Role-Based Dashboard Module](#5-worker-role-based-dashboard-module)
   - [5.1 Dashboard (`GET /api/v1/worker/dashboard`)](#51-dashboard)
   - [5.2 Profile (`GET /api/v1/worker/profile`)](#52-worker-profile)
   - [5.3 Edit Profile (`PUT /api/v1/worker/profile` & `/edit`)](#53-edit-worker-profile)
   - [5.4 Services Offered (`GET / POST /api/v1/worker/services`)](#54-services-offered)
   - [5.5 Service Details (`GET / PUT / DELETE /api/v1/worker/services/:id`)](#55-service-details)
   - [5.6 Available Jobs & Accept (`GET / POST /api/v1/worker/jobs`)](#56-available-jobs--accept-job)
   - [5.7 My Assigned Jobs (`GET /api/v1/worker/my-jobs`)](#57-my-assigned-jobs)
   - [5.8 Job Details & Status (`GET / PATCH /api/v1/worker/jobs/:id`)](#58-job-details--status-updates)
   - [5.9 Availability & Shift Rules (`GET / PUT /api/v1/worker/availability`)](#59-availability--shift-rules)
   - [5.10 Work Schedule (`GET /api/v1/worker/schedule`)](#510-work-schedule-calendar)
   - [5.11 Earnings Overview (`GET /api/v1/worker/earnings`)](#511-earnings-overview)
   - [5.12 Payment History (`GET /api/v1/worker/payment-history`)](#512-payment-history)
   - [5.13 Withdraw Earnings (`GET / POST /api/v1/worker/withdraw`)](#513-withdraw-earnings)
   - [5.14 Messages & Chat (`GET / POST /api/v1/worker/messages`)](#514-in-app-messages)
   - [5.15 In-App Notifications (`GET / PATCH /api/v1/worker/notifications`)](#515-in-app-notifications)
   - [5.16 Reviews & Ratings (`GET /api/v1/worker/reviews`)](#516-reviews--ratings)
   - [5.17 Performance Analytics (`GET /api/v1/worker/performance`)](#517-performance-analytics)
   - [5.18 Verification Status (`GET / POST /api/v1/worker/verification`)](#518-verification-status--submission)
   - [5.19 Document Management (`GET / POST / DELETE /api/v1/worker/documents`)](#519-document-management)
   - [5.20 Worker Settings (`GET / PATCH /api/v1/worker/settings`)](#520-worker-settings)
   - [5.21 Help & Support (`GET / POST /api/v1/worker/help-support`)](#521-help--support)
6. [Company Role-Based Dashboard Module](#6-company-role-based-dashboard-module)
   - [6.1 Company Dashboard (`GET /api/v1/company/dashboard`)](#61-company-dashboard)
   - [6.2 Company Profile (`GET / PUT /api/v1/company/profile`)](#62-company-profile)
   - [6.3 Service Requests & Filters (`GET /api/v1/company/requests`)](#63-service-requests--filters)
   - [6.4 Request Details & Fair Candidate Ranking (`GET /api/v1/company/requests/:id`)](#64-request-details--fair-candidate-ranking)
   - [6.5 Automated Fair Dispatch Engine (`POST /api/v1/company/requests/:id/auto-assign` & `/auto-dispatch-all`)](#65-automated-fair-dispatch-engine)
   - [6.6 Manual Worker Assignment & Unassign (`POST /api/v1/company/requests/:id/assign` & `/unassign`)](#66-manual-worker-assignment--unassign)
   - [6.7 Company Workers Roster (`GET / POST / DELETE /api/v1/company/workers`)](#67-company-workers-roster)
   - [6.8 Assignments & Active Services (`GET /api/v1/company/assignments` & `/active-services`)](#68-assignments--active-services)
   - [6.9 Performance Analytics & Earnings Ledger (`GET /api/v1/company/performance` & `/earnings`)](#69-performance-analytics--earnings-ledger)
   - [6.10 Notifications & Company Settings (`GET / PATCH /api/v1/company/notifications` & `/settings`)](#610-notifications--company-settings)
7. [Error Handling & Status Codes](#7-error-handling--status-codes)

---

## 1. System & Health

### `GET /`
Returns service metadata and Cloudflare Workers runtime information.

- **Authentication**: None
- **cURL Example**:
  ```bash
  curl -X GET http://localhost:8787/
  ```

#### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "service": "Cooperative Workforce & Service Marketplace API",
    "runtime": "Cloudflare Workers",
    "status": "healthy",
    "version": "1.0.0"
  }
}
```

---

### `GET /api/v1/health`
Health check endpoint for uptime monitoring and connectivity status.

- **Authentication**: None
- **cURL Example**:
  ```bash
  curl -X GET http://localhost:8787/api/v1/health
  ```

#### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "timestamp": "2026-09-05T01:30:00.000Z"
  }
}
```

---

## 2. Authentication Module

Base path: `/api/v1/auth`

> [!NOTE]
> **Role & Onboarding Policy**: Users do **NOT** select their role during signup or login. Every new account is created with `role: null` and `onboardingCompleted: false`.

---

### `POST /api/v1/auth/signup`
Registers a new user account and stores credentials in Neon PostgreSQL. Does **not** issue a JWT token.

- **Authentication**: None
- **Headers**:
  ```http
  Content-Type: application/json
  ```

#### Request Payload
| Field | Type | Required | Description | Constraints |
|---|---|---|---|---|
| `name` | `string` | **Yes** | Full name of the user | Minimum 2 characters |
| `email` | `string` | **Yes** | Valid email address | Normalized to lowercase, unique |
| `phoneNumber` | `string \| number` | **Yes** | Phone number (`phoneNumber`, `phone`, or `phone_number`) | Minimum 7 digits |
| `password` | `string` | **Yes** | Account password | Minimum 6 characters |
| `username` | `string` | No | Custom handle | 3-30 chars, alphanumeric, `_`, `-` |

#### Request Example
```json
{
  "name": "Jane Doe",
  "email": "jane.doe@example.com",
  "phoneNumber": "9876543210",
  "password": "SecurePassword123"
}
```

#### cURL Example
```bash
curl -X POST http://localhost:8787/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Doe",
    "email": "jane.doe@example.com",
    "phoneNumber": "9876543210",
    "password": "SecurePassword123"
  }'
```

#### Response: 201 Created (Success)
```json
{
  "success": true,
  "message": "User registered successfully. Please log in.",
  "data": {
    "user": {
      "id": "18f9d0c2-5d41-4cf1-8316-562a14382cb2",
      "name": "Jane Doe",
      "username": "janedoe_4812",
      "email": "jane.doe@example.com",
      "phoneNumber": "9876543210",
      "role": null,
      "onboardingCompleted": false,
      "createdAt": "2026-09-05T01:30:15.000Z",
      "updatedAt": "2026-09-05T01:30:15.000Z"
    }
  }
}
```

---

### `POST /api/v1/auth/login`
Authenticates user credentials and returns a signed 7-day JWT token along with the user's current `role` and `onboardingCompleted` status.

- **Authentication**: None
- **Headers**:
  ```http
  Content-Type: application/json
  ```

#### Request Payload
| Field | Type | Required | Description |
|---|---|---|---|
| `identifier` | `string` | **Yes\*** | Either the user's email OR username |
| `email` | `string` | **Yes\*** | Alternative to `identifier` |
| `username` | `string` | **Yes\*** | Alternative to `identifier` |
| `password` | `string` | **Yes** | Account password |

*\*At least one of `identifier`, `email`, or `username` must be provided.*

#### Request Example
```json
{
  "identifier": "jane.doe@example.com",
  "password": "SecurePassword123"
}
```

#### Response: 200 OK (Success - Before Onboarding)
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "18f9d0c2-5d41-4cf1-8316-562a14382cb2",
      "name": "Jane Doe",
      "username": "janedoe_4812",
      "email": "jane.doe@example.com",
      "phoneNumber": "9876543210",
      "role": null,
      "onboardingCompleted": false
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Response: 200 OK (Success - After Worker Onboarding)
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "18f9d0c2-5d41-4cf1-8316-562a14382cb2",
      "name": "Jane Doe",
      "username": "janedoe_4812",
      "email": "jane.doe@example.com",
      "phoneNumber": "9876543210",
      "role": "worker",
      "onboardingCompleted": true
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### `GET /api/v1/auth/me`
Fetches the current authenticated user's profile.

- **Authentication**: `Bearer <JWT_TOKEN>`
- **Headers**:
  ```http
  Authorization: Bearer <your-jwt-token>
  ```

#### Response: 200 OK
```json
{
  "success": true,
  "message": "User profile retrieved successfully",
  "data": {
    "user": {
      "id": "18f9d0c2-5d41-4cf1-8316-562a14382cb2",
      "name": "Jane Doe",
      "username": "janedoe_4812",
      "email": "jane.doe@example.com",
      "phoneNumber": "9876543210",
      "role": "worker",
      "onboardingCompleted": true
    }
  }
}
```

---

## 3. User Onboarding Module

Base path: `/api/v1/onboarding`  
All onboarding endpoints require: `Authorization: Bearer <JWT_TOKEN>`.

---

### `GET /api/v1/onboarding/status`
Lightweight endpoint for frontend route guards to check whether the user has finished onboarding.

- **Authentication**: `Bearer <JWT_TOKEN>`
- **cURL Example**:
  ```bash
  curl -X GET http://localhost:8787/api/v1/onboarding/status \
    -H "Authorization: Bearer <your-jwt-token>"
  ```

#### Response: 200 OK (Pending Onboarding)
```json
{
  "success": true,
  "message": "Onboarding status retrieved successfully",
  "data": {
    "onboardingCompleted": false,
    "role": null
  }
}
```

#### Response: 200 OK (Completed Onboarding)
```json
{
  "success": true,
  "message": "Onboarding status retrieved successfully",
  "data": {
    "onboardingCompleted": true,
    "role": "worker"
  }
}
```

---

### `GET /api/v1/onboarding`
Retrieves the authenticated user's complete profile, including role-specific details (normal user address, worker profile, or company profile with locations).

- **Authentication**: `Bearer <JWT_TOKEN>`
- **cURL Example**:
  ```bash
  curl -X GET http://localhost:8787/api/v1/onboarding \
    -H "Authorization: Bearer <your-jwt-token>"
  ```

#### Response: 200 OK (For Onboarded Worker)
```json
{
  "success": true,
  "message": "Onboarding profile retrieved successfully",
  "data": {
    "onboardingCompleted": true,
    "role": "worker",
    "user": {
      "id": "e9b45eeb-bc61-4727-bf6b-732c7b7234ba",
      "name": "Ramesh Electrician",
      "username": "ramesh_8123",
      "email": "ramesh@example.com",
      "phoneNumber": "9811122233",
      "role": "worker",
      "onboardingCompleted": true
    },
    "profile": {
      "id": "f8a12c93-...",
      "userId": "e9b45eeb-...",
      "profession": "electrician",
      "dateOfBirth": "1994-06-15",
      "gender": "male",
      "profile": "Certified residential electrician with 8 years of experience.",
      "experience": 8,
      "serviceRadius": 20,
      "address": {
        "line1": "Sector 14",
        "city": "Gurgaon",
        "state": "Haryana",
        "postalCode": "122001",
        "country": "India"
      },
      "profilePictureUrl": "https://example.com/profiles/worker.jpg",
      "createdAt": "2026-09-05T03:00:00.000Z",
      "updatedAt": "2026-09-05T03:00:00.000Z"
    }
  }
}
```

---

### `POST /api/v1/onboarding` (Normal User)
Submits onboarding details for the `"user"` role.

- **Authentication**: `Bearer <JWT_TOKEN>`
- **Headers**:
  ```http
  Content-Type: application/json
  Authorization: Bearer <your-jwt-token>
  ```

#### Request Payload
| Field | Type | Required | Description |
|---|---|---|---|
| `role` | `"user"` | **Yes** | Must be literal `"user"` |
| `address` | `object` | **Yes** | Structured address object (`line1`, `line2?`, `city`, `state`, `postalCode`, `country`) |
| `profilePicture` | `string` | No | Profile picture URL or reference |

#### Request Example
```json
{
  "role": "user",
  "address": {
    "line1": "123 Main Street",
    "line2": "Apartment 4B",
    "city": "Delhi",
    "state": "Delhi",
    "postalCode": "110001",
    "country": "India"
  },
  "profilePicture": "https://example.com/profiles/user.jpg"
}
```

#### Response: 201 Created (Success)
```json
{
  "success": true,
  "message": "Onboarding completed successfully",
  "data": {
    "onboardingCompleted": true,
    "role": "user",
    "user": {
      "id": "18f9d0c2-...",
      "name": "Jane Doe",
      "username": "janedoe_4812",
      "email": "jane.doe@example.com",
      "phoneNumber": "9876543210",
      "role": "user",
      "onboardingCompleted": true
    },
    "profile": {
      "id": "27fa0b22-...",
      "userId": "18f9d0c2-...",
      "address": {
        "line1": "123 Main Street",
        "line2": "Apartment 4B",
        "city": "Delhi",
        "state": "Delhi",
        "postalCode": "110001",
        "country": "India"
      },
      "profilePictureUrl": "https://example.com/profiles/user.jpg"
    }
  }
}
```

#### Response: 409 Conflict (Duplicate Onboarding)
```json
{
  "success": false,
  "message": "User has already completed onboarding. Duplicate onboarding is not allowed.",
  "error": "User has already completed onboarding. Duplicate onboarding is not allowed."
}
```

---

### `POST /api/v1/onboarding` (Worker)
Submits onboarding details for the `"worker"` role.

- **Authentication**: `Bearer <JWT_TOKEN>`
- **Headers**:
  ```http
  Content-Type: application/json
  Authorization: Bearer <your-jwt-token>
  ```

#### Request Payload
| Field | Type | Required | Description | Constraints |
|---|---|---|---|---|
| `role` | `"worker"` | **Yes** | Must be literal `"worker"` | |
| `profession` | `string` | **Yes** | Primary profession (e.g. `electrician`, `plumber`, `carpenter`) | Min 2 chars |
| `dateOfBirth` | `string` | **Yes** | Birth date in `YYYY-MM-DD` format | Valid date string |
| `gender` | `string` | **Yes** | Gender | `'male'`, `'female'`, `'other'`, `'prefer_not_to_say'` |
| `profile` | `string` | **Yes** | Professional bio / about | Minimum 10 characters |
| `experience` | `number` | **Yes** | Years of professional experience | 0 to 70 |
| `serviceRadius` | `number` | **Yes** | Operational radius in kilometers (km) | Positive number |
| `address` | `object` | **Yes** | Service center / residential address | `line1`, `city`, `state`, `postalCode`, `country` |
| `profilePicture` | `string` | No | Profile photo URL | |

#### Request Example
```json
{
  "role": "worker",
  "profession": "electrician",
  "dateOfBirth": "1994-06-15",
  "gender": "male",
  "profile": "Experienced residential and commercial electrician with over 8 years in home repairs.",
  "experience": 8,
  "serviceRadius": 20,
  "address": {
    "line1": "Sector 14",
    "city": "Gurgaon",
    "state": "Haryana",
    "postalCode": "122001",
    "country": "India"
  },
  "profilePicture": "https://example.com/profiles/worker.jpg"
}
```

#### Response: 201 Created (Success)
```json
{
  "success": true,
  "message": "Onboarding completed successfully",
  "data": {
    "onboardingCompleted": true,
    "role": "worker",
    "user": {
      "id": "e9b45eeb-...",
      "name": "Ramesh Electrician",
      "username": "ramesh_8123",
      "email": "ramesh@example.com",
      "phoneNumber": "9811122233",
      "role": "worker",
      "onboardingCompleted": true
    },
    "profile": {
      "id": "f8a12c93-...",
      "userId": "e9b45eeb-...",
      "profession": "electrician",
      "dateOfBirth": "1994-06-15",
      "gender": "male",
      "profile": "Experienced residential and commercial electrician with over 8 years in home repairs.",
      "experience": 8,
      "serviceRadius": 20,
      "address": {
        "line1": "Sector 14",
        "city": "Gurgaon",
        "state": "Haryana",
        "postalCode": "122001",
        "country": "India"
      },
      "profilePictureUrl": "https://example.com/profiles/worker.jpg"
    }
  }
}
```

---

### `POST /api/v1/onboarding` (Company)
Submits onboarding details for the `"company"` role with multiple business locations and designated representative.

- **Authentication**: `Bearer <JWT_TOKEN>`
- **Headers**:
  ```http
  Content-Type: application/json
  Authorization: Bearer <your-jwt-token>
  ```

#### Request Payload
| Field | Type | Required | Description | Constraints |
|---|---|---|---|---|
| `role` | `"company"` | **Yes** | Must be literal `"company"` | |
| `organizationName` | `string` | **Yes** | Legal registered organization name | Min 2 chars |
| `organizationType` | `string` | **Yes** | Type (e.g. `cooperative`, `private_company`, `partnership`) | Min 2 chars |
| `companyDescription` | `string` | No | Overview of services offered | |
| `companyLogo` | `string` | No | Brand logo URL | |
| `website` | `string` | No | Official website URL | Valid URL format |
| `businessEmail` | `string` | **Yes** | Primary business email | Valid email |
| `businessPhone` | `string` | **Yes** | Official contact phone | Min 7 digits |
| `locations` | `array` | **Yes** | List of company office / dispatch locations | Min 1, Max 20 locations |
| `representative` | `object` | **Yes** | Authorized company representative | `name`, `designation`, `phone?`, `email?` |

#### Request Example
```json
{
  "role": "company",
  "organizationName": "Apex Cooperative Services Ltd",
  "companyLogo": "https://example.com/logos/apex.png",
  "organizationType": "cooperative",
  "companyDescription": "Premier cooperative labor provider connecting skilled workforce.",
  "website": "https://apexcooperative.org",
  "businessEmail": "contact@apexcooperative.org",
  "businessPhone": "01122334455",
  "locations": [
    {
      "label": "Head Office",
      "address": {
        "line1": "Plot 10, Connaught Place",
        "city": "New Delhi",
        "state": "Delhi",
        "postalCode": "110001",
        "country": "India"
      }
    },
    {
      "label": "Regional Branch - Noida",
      "address": {
        "line1": "Sector 62",
        "city": "Noida",
        "state": "Uttar Pradesh",
        "postalCode": "201301",
        "country": "India"
      }
    }
  ],
  "representative": {
    "name": "Anand Sharma",
    "designation": "Managing Director",
    "phone": "9822233344",
    "email": "anand.sharma@apexcooperative.org"
  }
}
```

#### Response: 201 Created (Success)
```json
{
  "success": true,
  "message": "Onboarding completed successfully",
  "data": {
    "onboardingCompleted": true,
    "role": "company",
    "user": {
      "id": "c1782ea1-...",
      "name": "Tech Corp Admin",
      "username": "techadmin_9124",
      "email": "company@example.com",
      "phoneNumber": "9822233344",
      "role": "company",
      "onboardingCompleted": true
    },
    "profile": {
      "id": "d9821ba2-...",
      "userId": "c1782ea1-...",
      "organizationName": "Apex Cooperative Services Ltd",
      "organizationType": "cooperative",
      "companyLogoUrl": "https://example.com/logos/apex.png",
      "companyDescription": "Premier cooperative labor provider connecting skilled workforce.",
      "website": "https://apexcooperative.org",
      "businessEmail": "contact@apexcooperative.org",
      "businessPhone": "01122334455",
      "representative": {
        "name": "Anand Sharma",
        "designation": "Managing Director",
        "phone": "9822233344",
        "email": "anand.sharma@apexcooperative.org"
      },
      "locations": [
        {
          "id": "a112...",
          "companyProfileId": "d9821ba2-...",
          "label": "Head Office",
          "address": {
            "line1": "Plot 10, Connaught Place",
            "city": "New Delhi",
            "state": "Delhi",
            "postalCode": "110001",
            "country": "India"
          }
        },
        {
          "id": "b223...",
          "companyProfileId": "d9821ba2-...",
          "label": "Regional Branch - Noida",
          "address": {
            "line1": "Sector 62",
            "city": "Noida",
            "state": "Uttar Pradesh",
            "postalCode": "201301",
            "country": "India"
          }
        }
      ]
    }
  }
}
```

---

## 4. User Role-Based Dashboard Module

Base path: `/api/v1/user`  
**Security & Access Requirements**:
- All endpoints under `/api/v1/user/*` strictly require `Authorization: Bearer <JWT_TOKEN>`.
- The user must have completed onboarding (`onboardingCompleted: true`).
- The authenticated user's role must be strictly `"user"`. (Workers and Companies attempting to call `/api/v1/user/*` will receive `403 Forbidden`).

---

### 4.1 Profile Management

#### `GET /api/v1/user/profile`
Fetches the normal user's profile and address details.

- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "User profile retrieved successfully",
  "data": {
    "user": {
      "id": "e9b45eeb-bc61-4727-bf6b-732c7b7234ba",
      "name": "Jane Doe",
      "username": "janedoe_4812",
      "email": "jane.doe@example.com",
      "phoneNumber": "9876543210",
      "role": "user",
      "onboardingCompleted": true,
      "createdAt": "2026-09-05T01:30:15.000Z"
    },
    "profile": {
      "id": "27fa0b22-...",
      "userId": "e9b45eeb-...",
      "address": {
        "line1": "123 Main Street",
        "line2": "Apartment 4B",
        "city": "Delhi",
        "state": "Delhi",
        "postalCode": "110001",
        "country": "India"
      },
      "profilePictureUrl": "https://example.com/profiles/user.jpg"
    }
  }
}
```

#### `PUT /api/v1/user/profile`
Updates user name, phone number, address, or profile picture.

- **Headers**: `Content-Type: application/json`, `Authorization: Bearer <token>`
- **Payload**:
```json
{
  "name": "Jane Doe Updated",
  "phoneNumber": "9876599999",
  "address": {
    "line1": "456 Market Road",
    "city": "Delhi",
    "state": "Delhi",
    "postalCode": "110001",
    "country": "India"
  },
  "profilePictureUrl": "https://example.com/profiles/jane-new.jpg"
}
```
- **Response (200 OK)**: Returns updated user profile.

---

### 4.2 Browse Services

#### `GET /api/v1/user/services`
Browse the marketplace services catalog. Supports optional category filtering.

- **Headers**: `Authorization: Bearer <token>`
- **Query Params**:
  - `category` (optional, e.g. `?category=electrician`)
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Services retrieved successfully",
  "data": [
    {
      "id": "18f9d0c2-...",
      "title": "Residential Electrical Repair & Wiring",
      "category": "electrician",
      "description": "Switchboard installation, short circuit diagnosis, appliance wiring.",
      "basePrice": 299,
      "durationMinutes": 60,
      "iconUrl": "https://cdn-icons-png.flaticon.com/512/2933/2933804.png",
      "isActive": true
    },
    {
      "id": "29fa1d33-...",
      "title": "Plumbing Leakage & Pipe Repair",
      "category": "plumber",
      "description": "Fix dripping faucets, water tank overflows, hidden pipe leaks.",
      "basePrice": 249,
      "durationMinutes": 60,
      "iconUrl": "https://cdn-icons-png.flaticon.com/512/963/963883.png",
      "isActive": true
    }
  ]
}
```

#### `GET /api/v1/user/services/:id`
Retrieves detailed information for a single service.

---

### 4.3 Search Workers

#### `GET /api/v1/user/workers/search`
Search verified skilled workers across professions, locations, or keyword queries.

- **Headers**: `Authorization: Bearer <token>`
- **Query Params**:
  - `query` (optional): Keyword matching name, bio, or trade (e.g. `?query=wiring`)
  - `profession` (optional): E.g. `?profession=electrician`
  - `city` (optional): E.g. `?city=delhi`
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Workers search results",
  "data": [
    {
      "profileId": "bcf36a26-...",
      "userId": "e4587c69-...",
      "name": "Satish Sharma",
      "profession": "electrician",
      "experience": 10,
      "serviceRadius": 25,
      "profile": "Master electrician with 10 years experience in residential wiring.",
      "profilePictureUrl": "https://example.com/profiles/satish.jpg",
      "address": {
        "city": "Delhi",
        "state": "Delhi"
      }
    }
  ]
}
```

---

### 4.4 Worker Public Profile

#### `GET /api/v1/user/workers/:id`
Retrieves a worker's public profile, average star rating, total review count, and customer reviews.

- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Worker profile retrieved successfully",
  "data": {
    "profileId": "bcf36a26-...",
    "userId": "e4587c69-...",
    "name": "Satish Sharma",
    "profession": "electrician",
    "experience": 10,
    "serviceRadius": 25,
    "rating": 4.9,
    "totalReviews": 18,
    "profile": "Master electrician with 10 years experience in residential wiring.",
    "profilePictureUrl": "https://example.com/profiles/satish.jpg",
    "reviews": [
      {
        "id": "11ab...",
        "rating": 5,
        "comment": "Punctual and resolved the short circuit immediately.",
        "userName": "Ritu Verma",
        "createdAt": "2026-09-04T12:00:00.000Z"
      }
    ]
  }
}
```

---

### 4.5 Book Services & My Bookings

#### `POST /api/v1/user/bookings`
Books a service for a specific date, time slot, and address.

- **Headers**: `Content-Type: application/json`, `Authorization: Bearer <token>`
- **Payload**:
```json
{
  "serviceId": "18f9d0c2-...",
  "workerId": "e4587c69-...",
  "bookingDate": "2026-09-10",
  "timeSlot": "11:00 AM - 01:00 PM",
  "address": {
    "line1": "Flat 202, Blue Heights",
    "city": "Delhi",
    "state": "Delhi",
    "postalCode": "110001",
    "country": "India"
  },
  "notes": "Please bring replacement switchboards."
}
```
- **Response (201 Created)**:
```json
{
  "success": true,
  "message": "Booking created successfully",
  "data": {
    "id": "8e56f2e4-...",
    "status": "pending",
    "totalAmount": 299,
    "bookingDate": "2026-09-10",
    "timeSlot": "11:00 AM - 01:00 PM"
  }
}
```

#### `GET /api/v1/user/bookings`
Lists user's bookings. Supports filtering by `?status=pending|confirmed|completed|cancelled`.

#### `GET /api/v1/user/bookings/:id`
Retrieves detailed information for a specific booking.

#### `PATCH /api/v1/user/bookings/:id/cancel`
Cancels a booking.
- **Payload**:
```json
{
  "cancellationReason": "Change of plans, will rebook next week."
}
```

---

### 4.6 Saved Workers (Favorites)

#### `GET /api/v1/user/saved-workers`
Lists all bookmarked workers for fast rebooking.

#### `POST /api/v1/user/saved-workers/:workerProfileId`
Saves/bookmarks a worker profile.

#### `DELETE /api/v1/user/saved-workers/:workerProfileId`
Removes a worker from saved favorites.

---

### 4.7 In-App Messaging

#### `GET /api/v1/user/messages/conversations`
Retrieves recent chat threads with workers.

#### `GET /api/v1/user/messages/:otherUserId`
Retrieves message history between the user and a worker. Marks incoming messages as read.

#### `POST /api/v1/user/messages`
Sends a chat message to a worker.
- **Payload**:
```json
{
  "receiverId": "e4587c69-...",
  "bookingId": "8e56f2e4-...",
  "content": "Hello Satish, what tools will you need for the repair?"
}
```

---

### 4.8 Payments & Billing
#### `GET /api/v1/user/payments`
Lists billing records, payment methods, transaction IDs, and invoice summaries.

#### `POST /api/v1/user/payments`
Records/processes payment for a booking.
- **Payload**:
```json
{
  "bookingId": "8e56f2e4-...",
  "paymentMethod": "upi"
}
```
- **Response (201 Created)**:
```json
{
  "success": true,
  "message": "Payment processed successfully",
  "data": {
    "id": "99bb...",
    "amount": 299,
    "currency": "INR",
    "status": "successful",
    "transactionId": "TXN_1725530000_4812"
  }
}
```

---

### 4.9 Reviews & Ratings

#### `POST /api/v1/user/reviews`
Submits a star rating (1-5) and feedback for a booking.
- **Payload**:
```json
{
  "bookingId": "8e56f2e4-...",
  "rating": 5,
  "comment": "Punctual, polite, and resolved our wiring problem in under an hour!"
}
```

#### `GET /api/v1/user/reviews`
Retrieves all reviews submitted by the user.

---

### 4.10 User Settings

#### `GET /api/v1/user/settings`
Retrieves user preferences (notifications, theme, language).

#### `PATCH /api/v1/user/settings`
Updates user preferences.
- **Payload**:
```json
{
  "emailNotifications": true,
  "pushNotifications": true,
  "smsNotifications": false,
  "theme": "dark",
  "preferredLanguage": "hi"
}
```

---

### 4.11 Help & Support

#### `GET /api/v1/user/support/faqs`
Retrieves customer FAQ topics and guidance.

#### `GET /api/v1/user/support/tickets`
Lists user's support inquiries and their status (`open`, `in_progress`, `resolved`, `closed`).

#### `POST /api/v1/user/support/tickets`
Files a support ticket.
- **Payload**:
```json
{
  "subject": "Query regarding cooperative insurance coverage",
  "category": "general",
  "message": "Does the service warranty cover faulty spare parts?",
  "priority": "medium"
}
```

---

### 4.12 In-App Notifications

#### `GET /api/v1/user/notifications`
Retrieves the user's notification feed.

#### `GET /api/v1/user/notifications/unread-count`
Fast unread count for badge indicators in the frontend header:
```json
{
  "success": true,
  "data": {
    "unreadCount": 3
  }
}
```

#### `PATCH /api/v1/user/notifications/:id/read`
Marks a single notification as read.

#### `PATCH /api/v1/user/notifications/read-all`
Marks all user notifications as read.

---

---

## 5. Worker Role-Based Dashboard Module

Base path: `/api/v1/worker`

> [!IMPORTANT]
> **Strict Guard Protection**: Every endpoint under `/api/v1/worker/*` requires:
> 1. `Authorization: Bearer <jwt_token>` header
> 2. Authenticated user must have `onboardingCompleted: true`
> 3. Authenticated user must have `role: "worker"` (non-workers receive `403 Forbidden`)

---

### 5.1 Dashboard
`GET /api/v1/worker/dashboard`

Aggregated master dashboard overview for the worker including live job counters, gross/monthly earnings, wallet balance, real-time shift & availability status, today's schedule, and recent notifications.

- **Authentication**: Bearer Token (Worker)
- **Response Example (200 OK)**:
```json
{
  "success": true,
  "message": "Worker dashboard overview retrieved successfully",
  "data": {
    "worker": {
      "id": "2d140e2b-ff2b-4573-8998-1e07b5e43a67",
      "name": "Ramesh Kumar",
      "email": "ramesh.kumar@example.com",
      "phone": "9812345678",
      "profession": "electrician",
      "experience": 8,
      "serviceRadius": 20,
      "profilePictureUrl": "https://example.com/profiles/worker.jpg",
      "verificationStatus": "approved",
      "rating": 4.9,
      "totalReviews": 14
    },
    "stats": {
      "assignedJobs": 3,
      "inProgressJobs": 1,
      "completedJobs": 42,
      "cancelledJobs": 1,
      "availableOpportunities": 8
    },
    "earnings": {
      "totalGrossEarnings": 24500,
      "thisMonthEarnings": 8200,
      "totalWithdrawn": 18000,
      "pendingPayoutAmount": 0,
      "availableBalance": 6500,
      "currency": "INR"
    },
    "availability": {
      "isAvailable": true,
      "statusText": "Available (On Shift: 10:00 - 22:00)",
      "isAvailableManual": true,
      "autoShiftEnabled": true,
      "shiftStart": "10:00",
      "shiftEnd": "22:00"
    },
    "todaySchedule": {
      "date": "2026-09-06",
      "totalTasks": 2,
      "jobs": [
        {
          "id": "8f8c49e2-349c-4389-8d19-4cb5038f8311",
          "serviceId": "50e18ee9-23c2-4a0e-bc36-a82bf9df1598",
          "timeSlot": "11:00 AM - 01:00 PM",
          "address": { "city": "Pune", "line1": "Flat 302, Green Glen" },
          "status": "assigned",
          "totalAmount": 499
        }
      ]
    },
    "notifications": {
      "unreadCount": 2,
      "recent": []
    }
  }
}
```

---

### 5.2 Worker Profile
`GET /api/v1/worker/profile`

Fetches the complete professional worker profile, including personal details, address, verification badge, rating, and experience.

- **Authentication**: Bearer Token (Worker)
- **Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "2d140e2b-ff2b-4573-8998-1e07b5e43a67",
      "name": "Ramesh Kumar",
      "email": "ramesh.kumar@example.com",
      "phoneNumber": "9812345678",
      "role": "worker"
    },
    "profile": {
      "profession": "electrician",
      "experience": 8,
      "serviceRadius": 20,
      "profile": "Certified master electrician with 8 years of field experience in residential and commercial wiring.",
      "address": {
        "line1": "124 Shivaji Nagar",
        "city": "Pune",
        "state": "Maharashtra",
        "postalCode": "411005"
      }
    },
    "verificationStatus": "approved",
    "rating": 4.9,
    "reviewsCount": 14
  }
}
```

---

### 5.3 Edit Worker Profile
`PUT /api/v1/worker/profile` & `PUT /api/v1/worker/profile/edit`

Updates worker's name, phone, bio, profession, experience, service radius, and address.

- **Authentication**: Bearer Token (Worker)
- **Request Body**:
```json
{
  "name": "Ramesh Kumar",
  "phoneNumber": "9812345678",
  "profession": "electrician",
  "profile": "Certified master electrician with 9 years of field experience.",
  "experience": 9,
  "serviceRadius": 25,
  "profilePictureUrl": "https://storage.example.com/profiles/ramesh.jpg"
}
```

---

### 5.4 Services Offered
`GET /api/v1/worker/services`  
`POST /api/v1/worker/services`

Manages custom service offerings and specialized skills provided by the worker.

- **Authentication**: Bearer Token (Worker)
- **Add Service Payload (`POST`)**:
```json
{
  "title": "Inverter & UPS Setup",
  "category": "electrician",
  "description": "Complete wiring, battery setup, and inverter load balancing.",
  "hourlyRate": 350,
  "durationMinutes": 90,
  "isActive": true
}
```

---

### 5.5 Service Details
`GET /api/v1/worker/services/:id` & `GET /api/v1/worker/service-details/:id`  
`PUT /api/v1/worker/services/:id`  
`DELETE /api/v1/worker/services/:id`

Retrieves, updates pricing/active status, or deletes a specific service offering.

- **Authentication**: Bearer Token (Worker)

---

### 5.6 Available Jobs & Accept Job
`GET /api/v1/worker/jobs`  
`POST /api/v1/worker/jobs/:id/accept`

- `GET /jobs`: Lists open unassigned bookings matching the worker's profession or within their service radius.
- `POST /jobs/:id/accept`: Worker accepts the job; sets `booking.workerId = worker.id`, transitions status to `"assigned"`, and triggers customer notification.

---

### 5.7 My Assigned Jobs
`GET /api/v1/worker/my-jobs`

Lists jobs assigned to this worker. Supports status query filtering (e.g. `?status=in_progress` or `?status=completed`).

- **Query Parameters**:
  - `status`: Optional filter (`assigned`, `in_progress`, `completed`, `cancelled`)
- **Response (200 OK)** includes customer name, phone, address, timing, service title, and amount.

---

### 5.8 Job Details & Status Updates
`GET /api/v1/worker/jobs/:id` & `GET /api/v1/worker/job-details/:id`  
`PATCH /api/v1/worker/jobs/:id/status`

- `GET`: Detailed view with customer contact information, location, notes, and payment status.
- `PATCH`: Update job workflow status (`in_progress`, `completed`, `cancelled`). Completing a job automatically credits earnings and logs transaction.

- **Status Update Payload**:
```json
{
  "status": "completed",
  "notes": "Wiring completed and voltage test verified."
}
```

---

### 5.9 Availability & Shift Rules
`GET /api/v1/worker/availability`  
`PUT /api/v1/worker/availability`

Enforces the automatic availability engine:
1. **Manual Toggle**: Worker can manually turn availability `OFF` anytime (`isAvailableManual: false`).
2. **Automatic Shift Rules**: Default 10:00 AM – 10:00 PM (`10:00` - `22:00`). When enabled, worker is automatically marked available during shift hours on working days.

- **Availability Update Payload (`PUT`)**:
```json
{
  "isAvailableManual": true,
  "autoShiftEnabled": true,
  "shiftStart": "10:00",
  "shiftEnd": "22:00",
  "workingDays": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
}
```

- **Calculated Response**:
```json
{
  "success": true,
  "data": {
    "isAvailableManual": true,
    "autoShiftEnabled": true,
    "shiftStart": "10:00",
    "shiftEnd": "22:00",
    "workingDays": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    "isCurrentlyAvailable": true,
    "currentShiftStatus": "Available (On Shift: 10:00 - 22:00)"
  }
}
```

---

### 5.10 Work Schedule Calendar
`GET /api/v1/worker/schedule`

Returns calendar schedule with assigned bookings grouped by date and shift working hours.

- **Query Parameters**:
  - `month`: Optional `YYYY-MM` (default: current month)

---

### 5.11 Earnings Overview
`GET /api/v1/worker/earnings`

Summarizes current total earnings, monthly gross earnings, pending amounts from active jobs, total withdrawals, and available balance ready for payout.

---

### 5.12 Payment History
`GET /api/v1/worker/payment-history`

Returns an itemized chronological list of job earnings and processed withdrawal payouts.

---

### 5.13 Withdraw Earnings
`GET /api/v1/worker/withdraw`  
`POST /api/v1/worker/withdraw`

- `GET`: Returns current available balance and history of withdrawal requests.
- `POST`: Submits a withdrawal request (minimum ₹100; validated against available balance).

- **Withdrawal Payload**:
```json
{
  "amount": 2000,
  "payoutMethod": "upi",
  "payoutDetails": {
    "upiId": "ramesh@oksbi"
  }
}
```

---

### 5.14 In-App Messages
`GET /api/v1/worker/messages`  
`GET /api/v1/worker/messages/:otherUserId`  
`POST /api/v1/worker/messages`

Enables chat communication with customers and cooperative administrators.

- **Send Message Payload**:
```json
{
  "receiverId": "b18b456e-8219-4874-9c02-4889c2567923",
  "bookingId": "8f8c49e2-349c-4389-8d19-4cb5038f8311",
  "content": "Hello, I am on my way to your location."
}
```

---

### 5.15 In-App Notifications
`GET /api/v1/worker/notifications`  
`PATCH /api/v1/worker/notifications/:id/read`  
`PATCH /api/v1/worker/notifications/read-all`

Notifications for job assignments, customer updates, payment confirmations, and system alerts.

---

### 5.16 Reviews & Ratings
`GET /api/v1/worker/reviews`

Returns customer feedback, average rating out of 5.0, and 1-5 star distribution count.

---

### 5.17 Performance Analytics
`GET /api/v1/worker/performance`

Comprehensive performance metrics:
- **Jobs Completed**: Total completed services
- **Acceptance Rate (%)**: Accepted vs offered opportunities
- **Completion Rate (%)**: Successfully finished assignments
- **Average Rating**: Customer rating average
- **On-Time Performance (%)**: Punctual job completions
- **Customer Satisfaction (%)**: Satisfaction percentage
- **Earnings Trend**: Monthly revenue history

---

### 5.18 Verification Status & Submission
`GET /api/v1/worker/verification`  
`POST /api/v1/worker/verification/submit`

- `GET`: Returns current status (`pending` → `under_review` → `approved` / `rejected`), review notes, and document verification count.
- `POST /submit`: Triggers verification review after required documents are uploaded.

---

### 5.19 Document Management
`GET /api/v1/worker/documents`  
`POST /api/v1/worker/documents`  
`DELETE /api/v1/worker/documents/:id`

- **Upload Document Payload (`POST`)**:
```json
{
  "documentType": "aadhaar",
  "documentNumber": "XXXX-qXXXX-1234",
  "fileName": "aadhaar_card.pdf",
  "fileUrl": "https://storage.example.com/docs/aadhaar.pdf"
}
```
Supported types: `aadhaar`, `pan`, `skill_certificate`, `experience_letter`, `trade_license`, `driving_license`.

---

### 5.20 Worker Settings
`GET /api/v1/worker/settings`  
`PATCH /api/v1/worker/settings`

Preferences for notification channels (email/push/sms), auto-accept jobs toggle, instant booking, preferred language, and service radius.

- **Update Settings Payload**:
```json
{
  "autoAcceptJobs": true,
  "maxRadiusKm": 25,
  "preferredLanguage": "en"
}
```

---

### 5.21 Help & Support
`GET /api/v1/worker/help-support`  
`GET /api/v1/worker/help-support/faqs`  
`GET /api/v1/worker/help-support/tickets`  
`POST /api/v1/worker/help-support/tickets`

Worker specific FAQs (payouts, shift rules, insurance, cooperative benefits) and ticketing system.

- **Create Ticket Payload**:
```json
{
  "subject": "Query regarding weekend payout schedule",
  "category": "Payouts & Earnings",
  "message": "Can I receive withdrawals directly via IMPS on Saturday?",
  "priority": "medium"
}
```

---

## 6. Company Role-Based Dashboard Module

All endpoints in this module require:
1. `Authorization: Bearer <token>` header
2. Completed onboarding (`onboardingCompleted: true`)
3. User role must be `company` (`role: "company"`)

---

### 6.1 Company Dashboard
`GET /api/v1/company/dashboard`

Retrieves a high-level operational overview for cooperative/enterprise managers:
- Aggregate statistics (`newRequests`, `pendingAssignment`, `activeServices`, `completedServices`, `availableWorkers`).
- **Emergency Requests Widget** (urgent requests needing immediate dispatch attention).
- New unassigned service requests feed.
- Enrolled worker availability summary (names, professions, ratings, active status).
- Today's assignments schedule.
- Recent cooperative activity audit log.

- **cURL Example**:
  ```bash
  curl -X GET http://localhost:8787/api/v1/company/dashboard \
    -H "Authorization: Bearer <COMPANY_JWT>"
  ```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Company dashboard overview retrieved successfully",
  "data": {
    "stats": {
      "newRequests": 12,
      "pendingAssignment": 5,
      "activeServices": 8,
      "completedServices": 124,
      "availableWorkers": 18
    },
    "emergencyRequests": [
      {
        "id": "e47b864a-2f41-4770-971c-7994fa528990",
        "requestNumber": "KMK1024",
        "urgency": "emergency",
        "serviceTitle": "Emergency Electrical Short Circuit Repair",
        "serviceCategory": "electrician",
        "customerName": "Neha Singh",
        "customerPhone": "9812345678",
        "addressLabel": "Sector 22, Chandigarh",
        "bookingDate": "2026-09-10",
        "timeSlot": "Immediate",
        "status": "pending"
      }
    ],
    "newServiceRequests": [],
    "workerAvailability": [],
    "todayAssignments": [],
    "recentActivity": []
  }
}
```

---

### 6.2 Company Profile
`GET /api/v1/company/profile`  
`PUT /api/v1/company/profile`

Fetch or update organization profile details, representative info, and registered cooperative branches.

- **Update Profile Payload**:
```json
{
  "organizationName": "ABC Skilled Workers Cooperative",
  "companyDescription": "Cooperative providing verified tradespersons with fair job rotation.",
  "website": "https://abc-coop.org",
  "businessEmail": "contact@abc-coop.org",
  "businessPhone": "9800188986",
  "representative": {
    "name": "Suresh Sharma",
    "designation": "Managing Director",
    "phone": "9800188986"
  }
}
```

---

### 6.3 Service Requests & Filters
`GET /api/v1/company/requests`

Query incoming service requests assigned to or visible to this company.

- **Query Parameters**:
  - `status`: Filter by status (`all`, `new`, `emergency`, `assigned`, `in_progress`, `completed`).
  - `urgency`: Filter by urgency level (`all`, `normal`, `emergency`).
  - `search`: Search term matching service title, category, customer name, or request number.

- **cURL Example**:
  ```bash
  curl -X GET "http://localhost:8787/api/v1/company/requests?status=new&urgency=emergency" \
    -H "Authorization: Bearer <COMPANY_JWT>"
  ```

---

### 6.4 Request Details & Fair Candidate Ranking
`GET /api/v1/company/requests/:id`

Retrieves full booking details along with candidate workers ranked by the **Automated Fair Allocation Engine**.

- **Fairness Rotation Metrics Included Per Candidate**:
  - `totalJobsAssigned`: Total historical jobs allocated to this worker.
  - `activeJobs`: Current ongoing jobs (`assigned`, `confirmed`, `in_progress`).
  - `lastAssignedAt`: Timestamp of worker's most recent job assignment.
  - `fairnessRank`: Integer rank (#1 = fairest choice for next dispatch).
  - `isFairChoice`: `true` for top candidate.

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Service request details retrieved successfully",
  "data": {
    "booking": {
      "id": "b1029384-...",
      "requestNumber": "KMK1024",
      "serviceTitle": "Sweeper & Cleaning Service",
      "customerName": "Raj Kumar",
      "addressLabel": "Sector 22, Chandigarh",
      "urgency": "normal",
      "status": "pending"
    },
    "assignedWorker": null,
    "recommendedWorkers": [
      {
        "id": "w1111111-...",
        "name": "Rahul Cleaner",
        "profession": "Cleaning & Sweeping",
        "rating": 4.9,
        "isAvailable": true,
        "isSkillMatch": true,
        "activeJobs": 0,
        "totalJobsAssigned": 0,
        "lastAssignedAt": null,
        "fairnessRank": 1,
        "isFairChoice": true
      },
      {
        "id": "w2222222-...",
        "name": "Sita Devi",
        "profession": "Cleaning & Sweeping",
        "rating": 4.8,
        "isAvailable": true,
        "isSkillMatch": true,
        "activeJobs": 1,
        "totalJobsAssigned": 3,
        "lastAssignedAt": "2026-09-07T14:30:00.000Z",
        "fairnessRank": 2,
        "isFairChoice": false
      }
    ]
  }
}
```

---

### 6.5 Automated Fair Dispatch Engine
`POST /api/v1/company/requests/:id/auto-assign`  
`POST /api/v1/company/requests/auto-dispatch-all`

Executes automated fair allocation without manual bias:
- Automatically picks the top candidate matching trade and availability with the fewest active jobs and longest idle time.
- Assigns worker, updates booking status to `assigned`, logs to activity trail, and sends notification to worker.

- **1-Click Auto-Assign cURL Example**:
  ```bash
  curl -X POST http://localhost:8787/api/v1/company/requests/b1029384-.../auto-assign \
    -H "Authorization: Bearer <COMPANY_JWT>"
  ```

#### Response (200 OK)
```json
{
  "success": true,
  "message": "Worker Rahul Cleaner successfully assigned to Sweeper & Cleaning Service",
  "data": {
    "success": true,
    "message": "Worker Rahul Cleaner successfully assigned to Sweeper & Cleaning Service",
    "booking": {
      "id": "b1029384-...",
      "workerId": "w1111111-...",
      "status": "assigned"
    },
    "assignedWorker": {
      "id": "w1111111-...",
      "name": "Rahul Cleaner"
    },
    "fairnessDetails": {
      "rotationRank": 1,
      "totalJobsAssigned": 0,
      "isFairChoice": true
    }
  }
}
```

---

### 6.6 Manual Worker Assignment & Unassign
`POST /api/v1/company/requests/:id/assign`  
`POST /api/v1/company/requests/:id/unassign`

Allows cooperative managers to manually assign or override a worker allocation, or unassign back to pending.

- **Assign Payload**:
```json
{
  "workerId": "w1111111-..."
}
```

---

### 6.7 Company Workers Roster
`GET /api/v1/company/workers`  
`POST /api/v1/company/workers`  
`DELETE /api/v1/company/workers/:workerId`

Manage the cooperative's enrolled workers:
- **`GET`**: Lists enrolled workers with availability (`available`, `busy`, `offline`), ratings, total jobs completed, and active assignment.
- **`POST`**: Enroll a skilled worker into the cooperative (`{ "workerUserId": "<UUID>" }`).
- **`DELETE`**: Remove a worker from the cooperative roster.

---

### 6.8 Assignments & Active Services
`GET /api/v1/company/assignments`  
`GET /api/v1/company/active-services`

- **Assignments**: Retrieve all booking assignments (`?status=assigned,confirmed,in_progress,completed`).
- **Active Services**: Monitor real-time ongoing services currently underway by cooperative workers.

---

### 6.9 Performance Analytics & Earnings Ledger
`GET /api/v1/company/performance`  
`GET /api/v1/company/earnings`

- **Performance Analytics**: Aggregate worker statistics (total jobs, completion rate %, average rating, top-performing worker leaderboard).
- **Earnings Ledger**: Cooperative financial metrics (total revenue, estimated monthly earnings, pending payments, transaction history).

---

### 6.10 Notifications & Company Settings
`GET /api/v1/company/notifications`  
`PATCH /api/v1/company/notifications/:id/read`  
`PATCH /api/v1/company/notifications/read-all`  
`GET /api/v1/company/settings`  
`PATCH /api/v1/company/settings`

- **Notifications**: Read and clear company system alerts.
- **Settings**: Manage cooperative dispatch rules (e.g. `autoAssignEnabled: true`, `serviceRadiusKm: 25`, notification preferences).

- **Update Settings Payload**:
```json
{
  "autoAssignEnabled": true,
  "emailNotifications": true,
  "pushNotifications": true,
  "serviceRadiusKm": 25
}
```

---

## 7. Error Handling & Status Codes

The API employs standard HTTP status codes:

| HTTP Code | Label | Meaning |
|---|---|---|
| `200` | OK | Request processed successfully |
| `201` | Created | Resource successfully created (account, onboarding, service, document, or ticket) |
| `400` | Bad Request | Request validation failed (missing or invalid fields) |
| `401` | Unauthorized | Missing, invalid, or expired authentication token / wrong credentials |
| `403` | Forbidden | Onboarding required or insufficient role permissions |
| `404` | Not Found | Resource does not exist |
| `409` | Conflict | Duplicate resource (e.g., email taken, or user already completed onboarding) |
| `500` | Internal Server Error | Unhandled server error |

