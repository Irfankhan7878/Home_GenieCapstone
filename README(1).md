

# Cooperative Workforce & Service Marketplace

## 1. Project Overview

The **Cooperative Workforce & Service Marketplace** is a
cooperative-owned digital platform designed to connect skilled workers
associated with Labour Cooperative Federations and Labour Cooperative
Societies with households, institutions, and organizations requiring
services.

The platform creates a trusted digital ecosystem where workers can
register, build professional profiles, obtain skill and identity
verification, apply to organizations, undergo background/police
verification where required, receive employment opportunities, and
provide services to customers.

The platform also enables organizations to recruit verified workers and
enables customers to discover, book, pay for, and review service
providers.

The system is designed around five primary roles:

1.  Customer / User
2.  Worker
3.  Company / Institution
4.  Verification Officer / Police Verification Authority
5.  Cooperative Administrator

------------------------------------------------------------------------

# 2. Problem Statement

Labour Cooperative Federations and Labour Cooperative Societies possess
a large pool of skilled workers such as:

-   Electricians
-   Plumbers
-   Carpenters
-   Painters
-   Domestic helpers
-   Caregivers
-   Drivers
-   Gardeners
-   Cleaners
-   Technicians

However, these workers often lack a structured digital platform through
which they can connect with households and institutions requiring their
services.

Private service platforms currently dominate the market, while
cooperative workers may remain underutilized despite having skills,
experience, and strong local presence.

The proposed system addresses this gap by providing a cooperative-owned
platform that combines:

-   Worker registration and verification
-   Skill profiling
-   Certification management
-   Company onboarding
-   Background/police verification
-   Service discovery
-   Geo-location-based matching
-   Booking and scheduling
-   Digital payments
-   Invoicing
-   Ratings and feedback
-   Worker welfare and insurance
-   Emergency/on-demand service booking
-   Centralized cooperative administration
-   Multilingual support

------------------------------------------------------------------------

# 3. Project Objective

The main objective is to develop a **trusted, cooperative-owned digital
workforce and service marketplace** that:

-   Digitizes the cooperative workforce
-   Improves employment opportunities for skilled workers
-   Creates a verified worker ecosystem
-   Connects workers with companies and customers
-   Improves consumer trust
-   Supports transparent bookings and payments
-   Provides centralized cooperative administration
-   Supports worker welfare and insurance services
-   Reduces dependency on private intermediary platforms

------------------------------------------------------------------------

# 4. Core Concept

The platform separates two related but different processes:

### Workforce Onboarding

A worker can register, create a professional profile, apply to an
organization, and complete the required verification process.

### Service Marketplace

Once a worker becomes eligible, customers can discover the worker based
on skill, location, availability, verification status, experience, and
ratings and can book the worker for a service.

This separation makes the architecture cleaner and allows a worker to
participate in the cooperative ecosystem without treating every service
booking as a new employment process.

------------------------------------------------------------------------

# 5. User Roles

## 5.1 Customer / User

The customer is an individual or household that wants to hire a worker
for a service.

### Responsibilities

-   Register and log in
-   Search services
-   Search workers
-   View worker profiles
-   Check verification status
-   View skills and certifications
-   Check ratings and reviews
-   Check worker availability
-   Book services
-   Select date and time
-   Track booking status
-   Make digital payments
-   Receive invoices
-   Rate and review workers
-   Raise complaints when required
-   Request emergency/on-demand services

### Example

A customer needs an electrician.

The customer:

``` text
Open Application
      ↓
Select Electrical Services
      ↓
Find Nearby Electricians
      ↓
Filter Verified Workers
      ↓
View Worker Profile
      ↓
Select Date & Time
      ↓
Book Service
      ↓
Worker Accepts
      ↓
Service Completed
      ↓
Payment
      ↓
Rating & Review
```

------------------------------------------------------------------------

# 6. Worker Role

The worker is the skilled service provider.

## Worker Registration

The worker creates an account and provides:

### Personal Information

-   Name
-   Phone number
-   Address
-   Date of birth
-   Profile photo
-   Government identity reference

### Professional Information

-   Primary skill
-   Secondary skills
-   Years of experience
-   Certifications
-   Previous experience
-   Service area
-   Availability
-   Expected service types

### Worker Profile Example

``` text
Name: Raj Kumar
Primary Skill: Electrician
Experience: 6 Years
Certification: ITI Electrical
Location: Chandigarh
Rating: 4.8/5

Verification:
✓ Identity Verified
✓ Skill Verified
✓ Background Verified
```

## Worker Capabilities

Workers can:

-   Register
-   Create and update profiles
-   Add skills
-   Upload certification information
-   Apply to companies
-   Track applications
-   View verification status
-   Receive employment opportunities
-   View available service jobs
-   Accept or reject bookings
-   Manage availability
-   View earnings
-   View payment history
-   Access welfare/insurance information
-   Receive notifications
-   View ratings and reviews

------------------------------------------------------------------------

# 7. Company / Institution Role

The company role represents organizations that require workers.

Examples include:

-   Construction companies
-   Hotels
-   Hospitals
-   Schools
-   Factories
-   Offices
-   Apartment societies
-   Maintenance organizations
-   Other institutions

## Company Capabilities

Companies can:

-   Register an organization
-   Create organization profiles
-   Define required skills
-   Post workforce requirements
-   Search workers
-   Receive worker applications
-   View worker profiles
-   Request verification
-   View verification results
-   Accept or reject worker applications
-   Maintain employee/worker associations
-   Assign work
-   Manage workforce
-   Track jobs
-   Manage payments

------------------------------------------------------------------------

# 8. Verification Officer / Police Verification Authority

The verification role provides a trust and background-verification
layer.

The role should preferably be named **Verification Officer** or **Police
Verification Authority** rather than simply "Police", because the
platform facilitates the verification workflow rather than replacing
official police systems.

## Verification Workflow

``` text
Company
   ↓
Worker Application
   ↓
Request Verification
   ↓
Verification Authority
   ↓
Review Request
   ↓
Verification Process
   ↓
┌─────────────────────┐
│                     │
▼                     ▼
VERIFIED            REJECTED
│                     │
└──────────┬──────────┘
           ▼
       Company
```

## Verification Statuses

``` text
PENDING
   ↓
UNDER_REVIEW
   ↓
VERIFIED
   OR
REJECTED
```

The verification officer can:

-   View pending verification requests
-   Review worker information
-   Review submitted references/documents
-   Update verification status
-   Add verification remarks
-   Maintain verification history
-   Notify the requesting organization of the result

Actual police verification should be integrated only through officially
authorized mechanisms where such integration is available.

------------------------------------------------------------------------

# 9. Cooperative Administrator

The administrator is the central management role for the Labour
Cooperative Federation/Society.

The administrator can monitor and manage the complete platform.

## Admin Responsibilities

-   Manage workers
-   Manage companies
-   Manage customers
-   Manage services
-   Manage skills
-   Monitor verification
-   Manage bookings
-   Monitor payments
-   Handle complaints
-   Manage welfare programs
-   Manage insurance information
-   Monitor platform activity
-   Generate reports
-   Maintain audit logs
-   Manage system configuration

## Admin Dashboard

Example metrics:

``` text
Total Workers             12,450
Verified Workers           9,832
Registered Companies          486
Active Bookings             2,341
Completed Jobs             18,923
Pending Verifications         126
```

------------------------------------------------------------------------

# 10. Complete Worker Joining Flow

A worker joining an organization follows this process:

``` text
Worker Registration
        ↓
Create Professional Profile
        ↓
Add Skills & Certifications
        ↓
Worker Applies to Company
        ↓
Company Receives Application
        ↓
Company Requests Verification
        ↓
Verification Authority Reviews
        ↓
Verification Completed
        ↓
Company Receives Result
        ↓
Company Accepts Worker
        ↓
Worker Becomes Associated / Eligible
        ↓
Worker Can Receive Opportunities
```

------------------------------------------------------------------------

# 11. Service Booking Flow

After becoming eligible, the worker can participate in the marketplace.

``` text
Customer
   ↓
Search Service
   ↓
Geo-location Based Matching
   ↓
Filter Eligible Workers
   ↓
View Worker Profiles
   ↓
Select Worker
   ↓
Create Booking
   ↓
Worker Receives Request
   ↓
Worker Accepts
   ↓
Service Delivered
   ↓
Payment
   ↓
Invoice Generated
   ↓
Customer Rates Worker
```

------------------------------------------------------------------------

# 12. Location-Based Matching

The system can use geo-spatial technology to find nearby workers.

For example:

``` text
Customer Location
       ↓
Geo-Spatial Search
       ↓
Nearby Workers
       ↓
Skill Filtering
       ↓
Verification Filtering
       ↓
Availability Filtering
       ↓
Rating / Experience Ranking
       ↓
Recommended Workers
```

Potential matching parameters:

-   Distance
-   Skill match
-   Worker availability
-   Verification status
-   Experience
-   Certification
-   Rating
-   Service area

A possible ranking model can be:

``` text
Worker Score =
Skill Match
+ Location Proximity
+ Availability
+ Experience
+ Rating
```

The exact scoring formula can be implemented later based on project
requirements.

------------------------------------------------------------------------

# 13. Emergency and On-Demand Services

The platform can support urgent service requests.

Example:

``` text
Customer
   ↓
Emergency Service
   ↓
Select Service Type
   ↓
Find Available Nearby Workers
   ↓
Prioritize Verified & Available Workers
   ↓
Send Immediate Booking Request
   ↓
Worker Accepts
   ↓
Service
```

Examples:

-   Emergency electrician
-   Emergency plumber
-   Urgent maintenance
-   Immediate cleaning requirement

------------------------------------------------------------------------

# 14. Ratings and Feedback

After completing a service, the customer can rate the worker.

Example:

``` text
Service Completed
       ↓
Customer Rating
       ↓
1 - 5 Stars
       ↓
Written Feedback
       ↓
Worker Profile Updated
```

Ratings can help future customers make informed decisions.

The platform should also provide mechanisms for:

-   Reporting inappropriate reviews
-   Handling complaints
-   Preventing fraudulent rating behavior
-   Maintaining review history

------------------------------------------------------------------------

# 15. Digital Payments and Invoicing

The platform can support digital payment processing.

Flow:

``` text
Booking
   ↓
Service Completed
   ↓
Final Amount
   ↓
Payment Gateway
   ↓
Payment Successful
   ↓
Transaction Recorded
   ↓
Invoice Generated
```

The system should maintain:

-   Payment ID
-   Booking ID
-   Customer
-   Worker
-   Amount
-   Payment status
-   Timestamp
-   Transaction reference
-   Invoice

Payment processing should use an authorized payment gateway rather than
storing sensitive payment credentials directly.

------------------------------------------------------------------------

# 16. Worker Welfare and Insurance

A major differentiator from ordinary service marketplaces is the
cooperative welfare layer.

The platform can maintain:

-   Insurance policy information
-   Worker welfare benefits
-   Eligibility information
-   Claims
-   Benefit history
-   Welfare announcements

Example:

``` text
Worker
  ↓
Welfare Module
  ├── Insurance
  ├── Benefits
  ├── Claims
  └── Support
```

This reinforces the cooperative model and keeps worker welfare as a
first-class feature.

------------------------------------------------------------------------

# 17. Notification System

The system should generate notifications whenever important events
occur.

Examples:

### Worker

> Your application has been submitted successfully.

### Company

> A new worker application has been received.

### Verification Officer

> A new verification request requires review.

### Company

> Worker verification has been completed.

### Worker

> Your application has been accepted by the organization.

### Customer

> Your booking has been accepted by the worker.

Notifications can eventually support:

-   Push notifications
-   Email
-   SMS
-   In-app notifications

------------------------------------------------------------------------

# 18. High-Level System Architecture

``` text
┌─────────────────────────────────────────────────────┐
│                    USERS                            │
│                                                     │
│ Customer | Worker | Company | Officer | Admin      │
└────────────────────────┬────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────┐
│                    FRONTEND                         │
│                                                     │
│ Web Application + Mobile Application                │
│ Role-Based Dashboards                               │
└────────────────────────┬────────────────────────────┘
                         │
                    REST / HTTPS APIs
                         │
                         ▼
┌─────────────────────────────────────────────────────┐
│                    BACKEND                          │
│                                                     │
│ Authentication & Authorization                      │
│ Worker Management                                   │
│ Company Management                                  │
│ Verification Management                             │
│ Service Marketplace                                 │
│ Booking & Scheduling                                │
│ Geo-Spatial Matching                                │
│ Payment Management                                  │
│ Rating & Review                                     │
│ Notification                                        │
│ Welfare & Insurance                                 │
│ Administration                                     │
└────────────────────────┬────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────┐
│                    DATA LAYER                       │
│                                                     │
│ PostgreSQL + PostGIS                                │
│ Redis / Cache                                       │
│ Object/File Storage                                 │
└─────────────────────────────────────────────────────┘
```

------------------------------------------------------------------------

# 19. Backend Architecture

The backend should preferably be implemented as a **modular monolith**
for the initial SIH implementation.

This provides clear separation of responsibilities without introducing
unnecessary microservice complexity.

``` text
                   API GATEWAY / BACKEND
                           │
       ┌───────────────────┼───────────────────┐
       │                   │                   │
       ▼                   ▼                   ▼
 Authentication       User Management      Worker Management
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
              ┌────────────┴────────────┐
              │                         │
              ▼                         ▼
       Company Management       Verification Module
              │                         │
              │                         ▼
              │                Verification Authority
              │
              ▼
       Marketplace Module
              │
       ┌──────┼─────────┐
       ▼      ▼         ▼
   Booking  Matching  Scheduling
       │
       ▼
   Payment Module
       │
       ▼
   Invoice Module
       │
       ▼
   Rating / Review
       │
       ▼
   Notification
       │
       ▼
   Welfare / Insurance
       │
       ▼
   Admin / Reporting
```

------------------------------------------------------------------------

# 20. Backend Modules

## Authentication Module

Responsible for:

-   Registration
-   Login
-   Password hashing
-   Token management
-   Role-based authorization
-   Session/refresh token management

## Worker Module

Responsible for:

-   Worker profiles
-   Skills
-   Certifications
-   Experience
-   Availability
-   Documents
-   Worker status

## Company Module

Responsible for:

-   Company registration
-   Organization profile
-   Job requirements
-   Worker applications
-   Employment associations

## Verification Module

Responsible for:

-   Verification requests
-   Verification statuses
-   Verification results
-   Verification history

## Marketplace Module

Responsible for:

-   Services
-   Worker discovery
-   Service availability
-   Worker matching

## Booking Module

Responsible for:

-   Booking creation
-   Scheduling
-   Booking status
-   Worker assignment
-   Booking history

## Payment Module

Responsible for:

-   Payment requests
-   Transaction records
-   Payment status
-   Refund handling where applicable

## Rating Module

Responsible for:

-   Ratings
-   Reviews
-   Feedback
-   Complaint references

## Welfare Module

Responsible for:

-   Insurance
-   Welfare programs
-   Claims
-   Benefits

## Notification Module

Responsible for:

-   In-app notifications
-   Push notifications
-   Email/SMS integration

## Administration Module

Responsible for:

-   Dashboard
-   Reports
-   User management
-   Audit logs
-   System configuration

------------------------------------------------------------------------

# 21. REST API Structure

A possible API organization is:

``` text
/api/auth
/api/users
/api/workers
/api/skills
/api/certifications
/api/companies
/api/applications
/api/verifications
/api/services
/api/bookings
/api/payments
/api/invoices
/api/ratings
/api/complaints
/api/welfare
/api/insurance
/api/notifications
/api/admin
```

Example endpoints:

``` text
POST   /api/auth/register
POST   /api/auth/login

GET    /api/workers
GET    /api/workers/{id}
POST   /api/workers
PUT    /api/workers/{id}

POST   /api/applications
GET    /api/applications

POST   /api/verifications
GET    /api/verifications
PUT    /api/verifications/{id}

GET    /api/services
POST   /api/bookings
GET    /api/bookings/{id}
PUT    /api/bookings/{id}/status

POST   /api/payments
GET    /api/invoices/{id}

POST   /api/ratings

GET    /api/admin/dashboard
```

Actual endpoint naming can be adjusted according to the backend
framework and API design standards.

------------------------------------------------------------------------

# 22. Database Architecture

The database should be relational because the platform contains many
interconnected entities and requires transactional consistency.

Recommended primary database:

**PostgreSQL**

For geo-spatial functionality:

**PostGIS**

For caching and temporary high-speed data:

**Redis**

For documents and uploaded files:

**Object/File Storage**

------------------------------------------------------------------------

# 23. Major Database Tables

## Authentication

``` text
users
roles
user_roles
refresh_tokens
```

## Worker

``` text
workers
skills
worker_skills
certifications
worker_certifications
worker_experience
worker_documents
worker_availability
```

## Company

``` text
companies
company_branches
job_requirements
worker_applications
employment_records
```

## Verification

``` text
verification_requests
verification_documents
verification_results
verification_history
```

## Marketplace

``` text
services
service_categories
bookings
booking_status_history
service_locations
```

## Payments

``` text
payments
transactions
invoices
```

## Reviews

``` text
ratings
reviews
complaints
```

## Welfare

``` text
insurance_policies
worker_insurance
welfare_programs
welfare_claims
```

## System

``` text
notifications
audit_logs
system_settings
```

------------------------------------------------------------------------

# 24. Simplified Entity Relationship Structure

``` text
USER
 │
 ├──────── CUSTOMER
 │
 ├──────── WORKER
 │             │
 │             ├── WORKER_SKILLS ── SKILLS
 │             ├── CERTIFICATIONS
 │             ├── EXPERIENCE
 │             ├── AVAILABILITY
 │             └── VERIFICATION
 │
 ├──────── COMPANY
 │             │
 │             ├── JOB_REQUIREMENTS
 │             ├── APPLICATIONS
 │             └── EMPLOYMENT_RECORDS
 │
 └──────── VERIFICATION_OFFICER


CUSTOMER
   │
   ▼
BOOKING
   │
   ├── WORKER
   ├── SERVICE
   ├── LOCATION
   ├── SCHEDULE
   ├── PAYMENT
   ├── INVOICE
   └── RATING
```

------------------------------------------------------------------------

# 25. Frontend Architecture

The frontend should use role-based interfaces.

The five roles should not necessarily require five completely separate
applications.

Instead, one frontend application can display different dashboards and
features based on the authenticated user's role.

``` text
                 FRONTEND APPLICATION
                         │
             ┌───────────┼───────────┐
             │           │           │
             ▼           ▼           ▼
        Customer      Worker      Company
        Dashboard     Dashboard   Dashboard
             │           │           │
             └───────────┼───────────┘
                         │
                  ┌──────┴──────┐
                  ▼             ▼
            Officer Portal   Admin Portal
```

------------------------------------------------------------------------

# 26. Customer Frontend

``` text
Login
  ↓
Home
  ↓
Search Services
  ↓
Search Workers
  ↓
Worker Profile
  ↓
Book Service
  ↓
Payment
  ↓
Booking Tracking
  ↓
Review
```

Pages/components:

-   Login
-   Registration
-   Home
-   Service Categories
-   Worker Search
-   Worker Profile
-   Booking Form
-   Booking History
-   Payment
-   Invoice
-   Reviews
-   Complaints
-   Profile

------------------------------------------------------------------------

# 27. Worker Frontend

``` text
Login
  ↓
Worker Dashboard
  ↓
Profile
  ↓
Skills & Certifications
  ↓
Companies
  ↓
Applications
  ↓
Verification Status
  ↓
Employment
  ↓
Available Jobs
  ↓
Bookings
  ↓
Earnings
  ↓
Welfare / Insurance
```

------------------------------------------------------------------------

# 28. Company Frontend

``` text
Login
  ↓
Company Dashboard
  ↓
Post Requirement
  ↓
Worker Applications
  ↓
Worker Profile
  ↓
Request Verification
  ↓
Verification Result
  ↓
Accept Worker
  ↓
Employee Management
  ↓
Assign Jobs
  ↓
Payments / Reports
```

------------------------------------------------------------------------

# 29. Verification Officer Frontend

``` text
Login
  ↓
Verification Dashboard
  ↓
Pending Requests
  ↓
Worker Information
  ↓
Documents / References
  ↓
Verification Process
  ↓
Approve / Reject
  ↓
Verification History
```

------------------------------------------------------------------------

# 30. Admin Frontend

``` text
Login
  ↓
Admin Dashboard
  │
  ├── Workers
  ├── Companies
  ├── Customers
  ├── Verification
  ├── Services
  ├── Bookings
  ├── Payments
  ├── Complaints
  ├── Welfare
  ├── Insurance
  └── Reports
```

------------------------------------------------------------------------

# 31. Security

Security is critical because the platform handles worker identity
information, verification information, payments, and potentially
sensitive documents.

## Authentication

Use:

-   Secure password hashing
-   JWT/access tokens
-   Refresh tokens
-   HTTPS
-   Account verification
-   Session management

## Authorization

Use Role-Based Access Control:

``` text
ROLE_CUSTOMER
ROLE_WORKER
ROLE_COMPANY
ROLE_VERIFICATION_OFFICER
ROLE_ADMIN
```

Example:

``` text
POST /api/bookings
→ CUSTOMER

POST /api/applications
→ WORKER

POST /api/verifications
→ COMPANY

PUT /api/verifications/{id}
→ VERIFICATION_OFFICER

GET /api/admin/workers
→ ADMIN
```

## Additional Security

Implement:

-   Input validation
-   API authorization
-   Rate limiting
-   Secure file upload validation
-   Audit logging
-   Encryption for sensitive information where appropriate
-   Secure payment integration
-   Protection against SQL injection
-   Protection against XSS and CSRF where applicable
-   Proper error handling without exposing sensitive information

------------------------------------------------------------------------

# 32. Technology Components

The project can use the following technology categories.

## Frontend

Possible technologies:

-   React
-   Angular
-   Flutter
-   React Native
-   HTML/CSS/JavaScript depending on implementation scope

A web frontend can be used for dashboards, while a mobile application
can be used for customer and worker experiences.

## Backend

Possible technologies:

-   ASP.NET Core Web API
-   Node.js / Express
-   Java Spring Boot
-   Python FastAPI

If the team is already working with .NET, **ASP.NET Core Web API** is a
strong choice.

## Database

-   PostgreSQL
-   PostGIS

## Cache

-   Redis

## Maps / Geo-Spatial

Possible technologies:

-   OpenStreetMap
-   Google Maps Platform
-   Mapbox

## Payments

Use an authorized payment gateway supporting required Indian payment
methods such as UPI/cards/net banking.

## Cloud

Possible cloud technologies:

-   AWS
-   Microsoft Azure
-   Google Cloud

## Mobile

Possible options:

-   Flutter
-   React Native

## Notifications

Possible integrations:

-   Firebase Cloud Messaging
-   Email provider
-   SMS gateway

------------------------------------------------------------------------

# 33. AI Component

The original problem statement mentions AI-based demand forecasting and
workforce allocation.

For the first implementation, AI should not be forced into the system
merely to satisfy a keyword.

A practical AI feature can be introduced later as an enhancement:

### Smart Worker Recommendation

The system can recommend workers based on:

-   Skill match
-   Location
-   Availability
-   Previous ratings
-   Experience
-   Service history

Example:

``` text
Customer Requirement
        ↓
Skill Extraction
        ↓
Worker Matching
        ↓
Location Filtering
        ↓
Availability Filtering
        ↓
Rating / Experience
        ↓
Recommended Workers
```

### Future Demand Forecasting

Once sufficient historical booking data exists, the system can forecast
demand for services by:

-   Location
-   Service type
-   Time period
-   Season
-   Historical booking trends

This can help cooperatives allocate workers more effectively.

For an SIH prototype, **smart matching/recommendation is more realistic
than pretending a forecasting model has meaningful accuracy with a tiny
synthetic dataset**.

------------------------------------------------------------------------

# 34. Multilingual Support

Because the platform is intended for cooperative workers and customers
across different regions, multilingual support is important.

The application should be designed so that text can be translated
without changing the underlying business logic.

Potential languages:

-   English
-   Hindi
-   Punjabi
-   Regional languages depending on deployment location

The UI should use localization resources instead of hardcoding text.

------------------------------------------------------------------------

# 35. Audit Logging

Important actions should be recorded.

Examples:

``` text
Worker Registered
Application Submitted
Verification Requested
Verification Approved
Verification Rejected
Worker Accepted
Booking Created
Booking Accepted
Payment Completed
Complaint Submitted
Admin Updated User
```

An audit log can contain:

``` text
User
Action
Entity
Entity ID
Timestamp
IP / Request Metadata where appropriate
Previous Value
New Value
```

This is particularly important for administrative and verification
operations.

------------------------------------------------------------------------

# 36. Status Management

The system should use well-defined status values.

## Worker

``` text
REGISTERED
PROFILE_INCOMPLETE
PENDING_VERIFICATION
VERIFIED
ACTIVE
SUSPENDED
INACTIVE
```

## Application

``` text
SUBMITTED
UNDER_REVIEW
VERIFICATION_REQUESTED
VERIFICATION_COMPLETED
ACCEPTED
REJECTED
WITHDRAWN
```

## Verification

``` text
PENDING
UNDER_REVIEW
VERIFIED
REJECTED
EXPIRED
```

## Booking

``` text
REQUESTED
ACCEPTED
REJECTED
SCHEDULED
IN_PROGRESS
COMPLETED
CANCELLED
```

## Payment

``` text
INITIATED
PENDING
SUCCESS
FAILED
REFUNDED
```

------------------------------------------------------------------------

# 37. Complete End-to-End Example

Consider a customer who needs a plumber.

### Worker

Raj registers as:

``` text
Skill: Plumbing
Experience: 5 Years
Certification: Plumbing Certification
Location: Chandigarh
```

### Company

ABC Services is looking for plumbers.

Raj applies.

``` text
Worker
  ↓
ABC Services
  ↓
Application Submitted
```

### Verification

ABC requests background verification.

``` text
ABC Services
  ↓
Verification Request
  ↓
Verification Officer
  ↓
Verification Completed
  ↓
Verified
```

### Hiring

ABC accepts Raj.

``` text
Raj
 ↓
Accepted
 ↓
Associated with ABC Services
```

### Customer

A customer searches:

``` text
Plumber near me
```

The platform finds eligible plumbers and ranks them.

Raj appears in the results.

### Booking

``` text
Customer
  ↓
Raj's Profile
  ↓
Book
  ↓
Select Date/Time
  ↓
Booking Created
```

Raj accepts.

### Service

Raj completes the plumbing job.

### Payment

Customer pays digitally.

### Completion

Invoice is generated.

### Feedback

Customer gives:

``` text
5 Stars
```

The worker's rating is updated.

------------------------------------------------------------------------

# 38. Complete Business Flow

The complete business lifecycle is:

``` text
                 WORKFORCE SIDE

Worker Registration
        ↓
Professional Profile
        ↓
Skill / Certification
        ↓
Company Application
        ↓
Background Verification
        ↓
Company Approval
        ↓
Worker Eligible
        │
        │
        ▼
   SERVICE MARKETPLACE
        │
        ▼
Customer Search
        ↓
Geo-Spatial Matching
        ↓
Worker Selection
        ↓
Booking
        ↓
Scheduling
        ↓
Service Delivery
        ↓
Digital Payment
        ↓
Invoice
        ↓
Rating & Feedback
        ↓
Worker Earnings / Welfare
```

------------------------------------------------------------------------

# 39. Why This Solution Is Different

The platform is not simply another worker-booking application.

Its differentiating factor is the combination of:

### Cooperative Ownership

The platform is designed around Labour Cooperative Federations/Societies
rather than a private intermediary.

### Verified Workforce

Workers can have structured identity, skill, certification, and
background verification.

### Employment + Marketplace

The system supports both organizational workforce onboarding and
customer service bookings.

### Worker Welfare

Insurance and welfare are integrated into the worker ecosystem.

### Local Workforce Utilization

Geo-spatial matching helps customers discover workers from the local
cooperative workforce.

### Centralized Governance

Federation administrators can monitor workers, companies, bookings,
payments, verification, and welfare.

------------------------------------------------------------------------

# 40. Suggested Project Structure

A possible backend project structure:

``` text
Backend/
│
├── Controllers/
│   ├── AuthController
│   ├── WorkerController
│   ├── CompanyController
│   ├── VerificationController
│   ├── ServiceController
│   ├── BookingController
│   ├── PaymentController
│   ├── RatingController
│   └── AdminController
│
├── Services/
│   ├── AuthService
│   ├── WorkerService
│   ├── CompanyService
│   ├── VerificationService
│   ├── MatchingService
│   ├── BookingService
│   ├── PaymentService
│   ├── NotificationService
│   └── WelfareService
│
├── Models/
│   ├── User
│   ├── Worker
│   ├── Company
│   ├── Verification
│   ├── Booking
│   ├── Payment
│   └── Rating
│
├── DTOs/
│
├── Repositories/
│
├── Data/
│
├── Middleware/
│
├── Authentication/
│
└── Program.cs
```

A possible frontend structure:

``` text
Frontend/
│
├── components/
├── pages/
│
├── customer/
│   ├── dashboard
│   ├── services
│   ├── workers
│   ├── bookings
│   └── payments
│
├── worker/
│   ├── dashboard
│   ├── profile
│   ├── applications
│   ├── bookings
│   └── welfare
│
├── company/
│   ├── dashboard
│   ├── requirements
│   ├── applications
│   ├── verification
│   └── employees
│
├── verification/
│   ├── dashboard
│   ├── requests
│   └── history
│
├── admin/
│   ├── dashboard
│   ├── workers
│   ├── companies
│   ├── bookings
│   └── reports
│
├── services/
├── authentication/
├── routing/
└── assets/
```

------------------------------------------------------------------------

# 41. Recommended Development Order

Do not attempt to build everything simultaneously. Humans already
invented merge conflicts; there is no reason to worship them.

Build in phases.

## Phase 1 - Foundation

-   Project setup
-   Database
-   Authentication
-   Role-based authorization
-   Basic user management

## Phase 2 - Worker Management

-   Worker registration
-   Worker profile
-   Skills
-   Certifications
-   Availability

## Phase 3 - Company Management

-   Company registration
-   Job requirements
-   Worker applications
-   Employment records

## Phase 4 - Verification

-   Verification requests
-   Verification officer dashboard
-   Verification workflow
-   Verification history

## Phase 5 - Marketplace

-   Services
-   Worker search
-   Location matching
-   Worker profiles

## Phase 6 - Booking

-   Booking
-   Scheduling
-   Worker acceptance
-   Booking status

## Phase 7 - Payments

-   Payment gateway
-   Transactions
-   Invoices

## Phase 8 - Reviews

-   Ratings
-   Reviews
-   Complaints

## Phase 9 - Welfare

-   Insurance
-   Benefits
-   Claims

## Phase 10 - Advanced Features

-   Notifications
-   Multilingual support
-   Smart worker recommendation
-   Analytics
-   Demand forecasting
-   Emergency services

------------------------------------------------------------------------

# 42. MVP Scope

For a working SIH prototype, the minimum viable implementation should
contain:

### Must Have

-   Five-role authentication
-   Worker registration
-   Worker profile
-   Skills and certifications
-   Company registration
-   Worker application
-   Verification workflow
-   Company approval
-   Worker search
-   Location-based filtering
-   Booking
-   Scheduling
-   Rating
-   Admin dashboard

### Can Be Demonstrated Through Prototype Integration

-   Payment gateway
-   Notifications
-   Insurance/welfare
-   Multilingual interface
-   Maps

### Advanced / Future Enhancement

-   AI recommendation
-   Demand forecasting
-   Workforce optimization
-   Advanced analytics
-   Predictive allocation

------------------------------------------------------------------------

# 43. Final Architecture Summary

``` text
                         ┌──────────────────────┐
                         │ COOPERATIVE ADMIN    │
                         │    DASHBOARD         │
                         └──────────┬───────────┘
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │ COOPERATIVE PLATFORM │
                         └──────────┬───────────┘
                                    │
       ┌────────────────────────────┼───────────────────────────┐
       │                            │                           │
       ▼                            ▼                           ▼
   CUSTOMER                      WORKER                      COMPANY
       │                            │                           │
       │                            │ Application               │
       │                            └──────────────────────────►│
       │                                                        │
       │                                                 Verification
       │                                                        │
       │                                                        ▼
       │                                          VERIFICATION AUTHORITY
       │                                                        │
       │                                             Verification Result
       │                                                        │
       │                                                        ▼
       │                                                     COMPANY
       │                                                        │
       │                                                   Accept Worker
       │                                                        │
       └────────────────────────────┬───────────────────────────┘
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │ SERVICE MARKETPLACE  │
                         └──────────┬───────────┘
                                    │
                       ┌────────────┼────────────┐
                       ▼            ▼            ▼
                  GEO MATCHING   BOOKING     SCHEDULING
                       │            │            │
                       └────────────┼────────────┘
                                    ▼
                                SERVICE
                                    │
                                    ▼
                               PAYMENT
                                    │
                                    ▼
                                INVOICE
                                    │
                                    ▼
                              RATING / REVIEW
                                    │
                                    ▼
                           WORKER WELFARE
```

------------------------------------------------------------------------

# 44. Project Vision

The long-term vision is to create a **digital infrastructure for
cooperative labour markets** where workers are not merely listed as
service providers but become participants in an organized ecosystem
offering:

-   Employment opportunities
-   Skill recognition
-   Professional identity
-   Verified credentials
-   Service opportunities
-   Transparent payments
-   Social protection
-   Insurance
-   Worker welfare
-   Digital records
-   Cooperative governance

The platform therefore bridges the gap between **traditional labour
cooperatives and the modern digital service economy**.

------------------------------------------------------------------------

# 45. One-Line Project Description

> **A cooperative-owned digital workforce and service marketplace that
> verifies skilled workers, connects them with organizations and
> customers, enables location-based service discovery and booking, and
> provides transparent payments, ratings, worker welfare, and
> centralized cooperative governance.**

------------------------------------------------------------------------

# 46. Short SIH Presentation Description

> Our solution is a cooperative-owned digital platform that brings
> skilled workers from Labour Cooperative Federations and Societies into
> a trusted digital marketplace. Workers can create verified
> professional profiles, apply to organizations, undergo background
> verification, and become eligible for employment and service
> opportunities. Companies can recruit and manage verified workers,
> while customers can discover nearby skilled workers, book services,
> make digital payments, and provide feedback. A centralized cooperative
> administration dashboard provides governance over workers, companies,
> verification, bookings, payments, and welfare services. The platform
> combines role-based access control, geo-spatial matching, digital
> payments, cloud infrastructure, multilingual support, and intelligent
> worker recommendation to create a transparent and scalable cooperative
> workforce ecosystem.

------------------------------------------------------------------------

# 47. Admin Panel Subsystem & Central Governance

The **Karmika Admin Panel Subsystem** provides a centralized control tower for platform monitoring, system enforcement controls, verification queue management, bulk test data import/rollback, and immutable audit logging.

## 47.1 Admin Role & Security Architecture

The platform includes a dedicated `admin` user role.
- **Authentication**: JWT token verification containing `role = "admin"`.
- **Authorization**: Backend protection via `authMiddleware` and `requireRole("admin")` on all `/api/v1/admin/*` endpoints.
- **Access Credentials**:
  - **Email / Username**: `admin@karmika.org` *(or `admin`)*
  - **Password**: `Admin@123`
  - **Direct URL Preview**: `http://localhost:5173/?preview=admin`

## 47.2 System Control Enforcement Settings

The Admin Panel includes real-time system enforcement toggles at the top of the dashboard:

### Onboarding Enforcement Gate (`ON` / `OFF`)
- **`ON (Production)`**: Users, Companies, and Workers must complete role-specific profile details before accessing their dashboards.
- **`OFF (Test Mode)`**: Bypasses mandatory profile setup screens for dummy test data and development testing.

### Police Verification Requirement (`ON` / `OFF`)
- **`ON (Production)`**: Requires background document inspection and statutory police clearance before workers or companies can accept jobs.
- **`OFF (Bypass Mode)`**: Bypasses police check requirement for test records, auto-tagging them as `VERIFICATION_BYPASSED`.

### Test Mode Indicator
Displays a purple warning banner and badge (`● TEST / BULK DATA MODE`) whenever test or bypass mode is active.

## 47.3 Platform Overview & Directories

- **Live Telemetry**: Real-time counters for Total Platform Users, Verified Workers, Registered Cooperatives, Pending Verifications, and Active Services.
- **User Management**: Search, filter by status, view onboarding completion state, activate or suspend user accounts.
- **Company Management**: View company profiles, CIN registration numbers, organization types, and approve/reject/suspend with mandatory rejection notes.
- **Worker Management**: Monitor worker professions, hourly rates, experience, locations, ratings, and account status.
- **Emergency Requests Alert**: Prominent alert section highlighting urgent household service requests requiring priority matching.

## 47.4 Central Verification Queue

- Central queue displaying pending company credentials and worker police background checks.
- **Mandatory Rejection Rationale Modal**: Requires explicit text justification before submitting any rejection, which is logged to audit history.

## 47.5 Bulk Data & Testing Engine

- **Option A (Auto Dummy Generator)**: Generate custom batches of Worker, Company, or User test records in one click.
- **Option B (Custom CSV File/Text Parser)**: Upload or paste CSV text rows (`Name, Email, Phone, Skill, City`) to generate validated test records tagged as `isTestData = true`.
- **Import Batch System (`bulk_import_batches`)**: Stores Batch Number, Role, Record Count, and Bypass Flags.
- **One-Click Batch Rollback**: Delete specific test batches and their associated database records instantly without touching production data.

## 47.6 Immutable System Audit Logs

- Automatically records every administrative action in the `audit_logs` database table.
- Stores: Timestamp, Admin Name, Action Type, Target Type, Target Name, Old Values, New Values, and Rationale.

