# 🏠 Home Genie – AI-Driven Cooperative Service Platform

**An intelligent multi-vendor household service marketplace connecting customers, skilled workers, and service companies through unified service discovery, booking, workforce management, and intelligent provider recommendations.**

Home Genie is a full-stack household service aggregation platform designed to organize fragmented local service markets. It connects households with independent skilled workers and registered service companies through a unified digital ecosystem.

The platform combines role-based authentication, location-aware service discovery, service booking, workforce management, verification workflows, and provider reputation management.

Its research contribution is an intelligent multi-factor provider recommendation model that ranks eligible service providers using reputation, availability, geographical proximity, historical fulfilment, and skill proficiency, supported by Bayesian reputation smoothing.

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Problem Statement](#-problem-statement)
- [Objectives](#-objectives)
- [Core Features](#-core-features)
- [User Roles](#-user-roles)
- [System Architecture](#-system-architecture)
- [Intelligent Recommendation Model](#-intelligent-provider-recommendation-model)
- [Technology Stack](#-technology-stack)
- [Backend Architecture](#-backend-architecture)
- [Database Architecture](#-database-architecture)
- [Repository Structure](#-repository-structure)
- [Environment Variables](#-environment-variables)
- [Getting Started](#-getting-started)
- [Experimental Evaluation](#-experimental-evaluation)
- [Research Results](#-research-results)
- [Security and Privacy](#-security-and-privacy)
- [Implementation Status](#-implementation-status)
- [Future Scope](#-future-scope)
- [Conclusion](#-conclusion)

---

## 🌐 Overview

Traditional household service markets largely depend on informal networks and word-of-mouth recommendations. Customers often struggle to identify reliable service providers, while independent workers face irregular demand and limited opportunities to establish their professional reputation.

Home Genie addresses these challenges through a unified multi-sided service aggregation platform.

The platform supports five major service categories:

- Cleaning
- Plumbing
- Electrical Services
- Masonry
- Appliance Services

It provides a centralized ecosystem where customers can discover and book services, workers can manage their professional activities, and registered companies can coordinate their workforce through structured dashboards.

---

## 🎯 Problem Statement

Local household service markets face several challenges:

- Fragmented discovery of skilled service providers.
- Lack of transparency in provider reputation and service quality.
- Irregular work opportunities for independent workers.
- Difficulty managing multiple branches and assigned workers.
- Inefficient provider allocation based solely on proximity or registration order.
- Limited verification and trust mechanisms.
- Lack of centralized workforce and service management.

Home Genie addresses these challenges through a unified marketplace architecture and an intelligent provider recommendation mechanism.

## Objectives

1. Develop a unified digital platform connecting customers, independent workers, and service companies.
2. Implement centralized authentication with role-specific onboarding and access control.
3. Enable service discovery, booking, and workforce management.
4. Introduce provider verification and reputation management mechanisms.
5. Develop an intelligent multi-factor recommendation algorithm.
6. Evaluate provider allocation using fulfilment, satisfaction, distance, latency, and fairness metrics.

---

## 🚀 Core Features

### 1. Role-Based Authentication and Onboarding

- JWT-based authentication.
- Secure password hashing using PBKDF2 and SHA-256.
- Password reset workflow.
- Role-specific onboarding.
- Protected routes and role-based authorization.
- Account status and access management.

### 2. Service Discovery and Booking

- Location-aware service discovery.
- Category-based service browsing.
- Standard and emergency service requests.
- Provider eligibility filtering.
- Booking and assignment workflows.
- Service tracking and booking management.

### 3. Worker Management

- Worker registration and onboarding.
- Skill and experience management.
- Availability and scheduling.
- Job acceptance and completion.
- Earnings and performance tracking.
- Document and verification management.

### 4. Company and Cooperative Management

- Organization registration and profile management.
- Workforce management.
- Branch and representative management.
- Worker assignment and dispatch.
- Service request management.
- Performance analytics.

### 5. Trust and Verification

- Worker and company police verification workflows.
- Document uploads through Cloudinary.
- Biometric face-embedding-based arrival verification.
- Review and reputation management.
- Verification status tracking.

### 6. Real-Time Communication

- In-app messaging.
- WebRTC-based voice/video communication signaling.
- Booking-related communication between participants.

### 7. Administrative Management

- Centralized platform administration.
- User, worker, and company oversight.
- Account blocking and unblocking.
- Administrative audit logs.
- Platform configuration and monitoring.
- Financial and operational analytics.

### 8. Multi-Language Support

- Internationalization using i18next.
- React-based language management.
- Browser language detection.

---

## 👥 User Roles

The extended platform implementation supports five distinct roles:

| Role | Responsibilities |
|---|---|
| User / Customer | Discover services, create bookings, manage payments, track requests, and submit reviews |
| Worker | Manage skills, availability, job assignments, verification, and earnings |
| Company / Cooperative | Manage organizations, workforce, branches, and service dispatch |
| Police Authority | Review and process worker and company verification requests |
| System Administrator | Manage accounts, platform settings, audit logs, and system operations |

### Company Hierarchy

The company workforce follows a structured hierarchy:

**Platform → Company → Branch → Representative → Assigned Worker**

This structure allows organizations to manage multiple service locations and allocate workers to incoming requests.

---

## 🏗️ System Architecture

Home Genie follows a multi-layered architecture separating authentication, service discovery, eligibility filtering, recommendation, booking, and reputation management.

### Service Request Workflow

```text
           CUSTOMER
               |
               v
       Authentication / RBAC
               |
               v
       Service Classification
               |
               v
        Eligibility Engine
               |
               v
     Intelligent Recommendation
               |
               v
       Booking and Dispatch
               |
               v
        Service Fulfilment
               |
               v
        Reviews and Ratings
               |
               v
       Reputation Management
               |
               +----> Future Recommendations
```

### Authentication and Onboarding Workflow

```text
       Account Creation
               |
               v
       User Authentication
               |
               v
       Check Onboarding Status
               |
          +----+----+
          |         |
        False      True
          |         |
          v         v
      Role Selection  Dashboard
          |
          v
     Profile Completion
          |
          v
    Role-Specific Dashboard
```

---

## 🤖 Intelligent Provider Recommendation Model

The primary research contribution of Home Genie is its multi-factor provider recommendation mechanism.

Rather than selecting providers using registration order or geographical proximity alone, the model evaluates eligible providers across five dimensions.

### Eligibility Filtering

A provider is eligible when:

- The requested service matches the provider's declared skills.
- The customer's location falls within the provider's service radius.
- The provider is available.
- Sufficient weekly service capacity remains.

### Five-Factor Ranking Model

| Parameter | Weight | Description |
|---|---:|---|
| Reputation | 30% | Provider's reputation score |
| Availability | 20% | Remaining weekly capacity |
| Proximity | 20% | Distance from customer |
| Historical Fulfilment | 15% | Previous successful assignments |
| Skill Match | 15% | Provider's skill proficiency |

The recommendation score is calculated as:

\[
Score(p|u,c)=
0.30(R_p/5)+0.20A_p+0.20P_p+
0.15H_p+0.15M_p
\]

Where:

- \(R_p\): Reputation score.
- \(A_p\): Remaining capacity.
- \(P_p\): Proximity score.
- \(H_p\): Historical fulfilment.
- \(M_p\): Skill proficiency.

### Bayesian Reputation Smoothing

A major consideration in the recommendation system is avoiding unfair disadvantages for new workers with fewer customer reviews.

Home Genie uses Bayesian smoothing instead of relying entirely on a simple average rating.

\[
R_p=\frac{N_pm_p+\lambda\mu}{N_p+\lambda}
\]

Where:

- \(N_p\): Number of completed-service ratings.
- \(m_p\): Provider's average rating.
- \(\mu\): Global average rating.
- \(\lambda\): Prior strength, set to 5.

This approach balances individual ratings against the global average and reduces small-sample rating fluctuations.

**Research implementation note:** The five-factor recommendation model is implemented and evaluated in a simulation harness. It is not yet integrated into the web prototype described in the research paper.

---

## 💻 Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| Vite 8 | Frontend build tool |
| Tailwind / CSS | Interface styling |
| Lucide React | Icons |
| Recharts | Data visualization |
| Leaflet | Maps and location visualization |
| i18next | Internationalization |
| React Router | Frontend navigation |

### Backend

| Technology | Purpose |
|---|---|
| Cloudflare Workers | Serverless backend runtime |
| Hono 4.7 | Backend framework |
| TypeScript 5.7 | Backend development |
| Zod | Request validation |
| Hono Zod Validator | API validation middleware |
| JWT | Authentication and authorization |

### Database and Infrastructure

| Technology | Purpose |
|---|---|
| Neon PostgreSQL | Relational database |
| Drizzle ORM | Database management |
| Upstash Redis | Caching |
| Cloudinary | Image and document storage |
| Vercel | Frontend deployment |
| Cloudflare Workers | Backend deployment |

---

## ⚙️ Backend Architecture

The backend follows a modular REST API architecture using Hono.

API endpoints are organized under `/api/v1/`.

| API Route | Responsibility |
|---|---|
| `/api/v1/auth` | Signup, login, authentication, password reset |
| `/api/v1/onboarding` | Role selection and profile completion |
| `/api/v1/user` | Customer dashboard, bookings, payments, reviews |
| `/api/v1/worker` | Worker profiles, jobs, scheduling, earnings |
| `/api/v1/company` | Company management and worker dispatch |
| `/api/v1/police` | Worker and company verification |
| `/api/v1/admin` | Administration, account management, analytics |
| `/api/v1/calls` | Voice/video call signaling |

Protected API endpoints use authentication middleware, JWT verification, account status checks, and role-based authorization.

---

## 🗄️ Database Architecture

PostgreSQL is used as the primary relational database, with Drizzle ORM defining database schemas.

Major database modules include:

| Schema | Description |
|---|---|
| `users.ts` | User accounts, roles, authentication, and account status |
| `profiles.ts` | Extended profile information |
| `dashboard.ts` | Services, bookings, reviews, payments, messages |
| `worker.ts` | Worker skills, availability, documents, verification |
| `company.ts` | Company profiles, locations, workforce relationships |
| `police.ts` | Verification records |
| `admin.ts` | Administrative settings and audit logs |
| `blockHistory.ts` | Account blocking and unblocking history |

---

## 📁 Repository Structure

```text
Home-Genie/
│
├── backend/
│   ├── drizzle/
│   ├── src/
│   │   ├── db/
│   │   │   └── schema/
│   │   ├── middlewares/
│   │   ├── modules/
│   │   ├── types/
│   │   ├── utils/
│   │   └── index.ts
│   │
│   ├── .dev.vars.example
│   ├── drizzle.config.ts
│   ├── package.json
│   └── wrangler.jsonc
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── data/
│   │   ├── locales/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
│
├── README.md
└── .gitignore
```

*Note: This is the documented logical structure. Adjust paths to match the actual repository.*

---

## 🔐 Environment Variables

### Backend

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection |
| `JWT_SECRET` | JWT signing secret |
| `ENVIRONMENT` | Runtime environment |
| `UPSTASH_REDIS_REST_URL` | Redis endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Redis authentication |
| `RESEND_API_KEY` | Password reset email service |

### Frontend

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `VITE_CLOUDINARY_API_KEY` | Public Cloudinary API key |

**Security:** Never expose `JWT_SECRET`, database credentials, or Cloudinary API secrets through frontend `VITE_` environment variables. Any signing secret must remain server-side.

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm
- Neon PostgreSQL database
- Cloudflare Wrangler CLI

### 1. Clone Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd Home-Genie
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create your local environment configuration:

```bash
cp .dev.vars.example .dev.vars
```

Configure your database connection and JWT secret.

Start the backend:

```bash
npm run dev
```

Backend development server:

```text
http://localhost:8787
```

### 3. Database Setup

```bash
npm run db:push
```

Alternatively, use migration-based database management:

```bash
npm run db:generate
npm run db:migrate
```

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create the local environment file:

```bash
cp .env.example .env.local
```

Configure the backend API URL and required public configuration.

Start the frontend:

```bash
npm run dev
```

Frontend development server:

```text
http://localhost:5173
```

---

## 🧪 Experimental Evaluation

The recommendation algorithm was evaluated using a synthetic-workload simulation rather than a real-world field deployment.

### Simulation Configuration

| Parameter | Value |
|---|---:|
| Total Requests | 2,000 |
| Total Providers | 100 |
| Simulation Duration | 4 Weeks |
| Repetitions | 30 |
| Geographic Area | 10 × 10 km |
| Service Categories | 5 |
| Random Seeds | 0–29 |

### Baseline Algorithms

The proposed recommendation model was compared against:

1. Random Selection
2. Nearest-Provider Selection
3. Eligibility-Only Selection
4. Proposed Multi-Factor Ranking

### Evaluation Metrics

- Fulfilment Rate
- Modelled Customer Satisfaction
- Mean Assigned Distance
- Matching Latency
- Provider Fairness
- Scalability

---

## 📊 Research Results

The proposed ranking model demonstrated the following performance:

| Metric | Proposed Ranking | Eligibility-Only |
|---|---:|---:|
| Fulfilment Rate | **88.2%** | 84.0% |
| Mean Distance | **1.68 km** | 3.37 km |
| Modelled Satisfaction | **4.44/5** | 4.07/5 |
| Matching Latency | 0.029 ms | 0.002 ms |

### Key Findings

- Improved fulfilment by 4.2 percentage points compared with eligibility-only matching.
- Reduced mean assigned distance by approximately 50%.
- Achieved the highest modelled satisfaction score.
- Maintained matching latency below 0.1 ms per request at up to 5,000 providers.
- No systematic disadvantage was observed for below-median-reputation providers in the evaluated fairness check.
- Availability was identified as the largest individual contributor to fulfilment improvement.

**Research qualification:** These results are observations from a synthetic simulation. Satisfaction is a mathematical proxy, not actual customer survey data. They should not be interpreted as real-world deployment performance.

---

## 🛡️ Security and Privacy

Home Genie incorporates several security mechanisms:

- JWT-based authentication.
- PBKDF2 password hashing with SHA-256.
- Salted password storage.
- Role-based API authorization.
- Protected backend routes.
- Account status enforcement.
- Zod-based input validation.
- Rate limiting.
- Secure handling of database credentials and API secrets.
- Location data minimization.

---

## 📋 Implementation Status

The research paper distinguishes between web prototype implementation and simulation evaluation.

| Component | Web Prototype | Simulation |
|---|---|---|
| Authentication | Implemented | Not evaluated |
| Role-Based Access Control | Implemented | Not evaluated |
| Role-Based Onboarding | Implemented | Not evaluated |
| Service Discovery | Implemented | Evaluated |
| Radius Filtering | Implemented | Evaluated |
| Booking / Assignment | Implemented | Evaluated |
| Reviews / Reputation | Implemented | Evaluated |
| Intelligent Ranking | Not integrated | Implemented and evaluated |
| Payment Integration | Not implemented | Not evaluated |
| Maps / Geolocation Integration | Not implemented | Not evaluated |
| Notifications | Not implemented | Not evaluated |

The extended repository documentation also describes additional police verification, administrator, biometric verification, and communication modules. These extended modules should not be confused with the three-role architecture and experimental scope evaluated in the research paper.

---

## 🔮 Future Scope

- Integration of the intelligent ranking algorithm into the production web application.
- Real-time GPS-based provider tracking.
- Payment gateway integration.
- Automated notifications and booking reminders.
- Advanced worker identity verification.
- Improved fraud and fake-review detection.
- Further fairness evaluation across provider groups.
- Real-world pilot testing with customers and service companies.
- Dynamic recommendation weight optimization using real-world data.

---

## 🏁 Conclusion

Home Genie presents a unified digital ecosystem for household service aggregation, connecting customers, independent skilled workers, and registered service companies.

Its primary research contribution is an intelligent multi-factor provider recommendation mechanism supported by Bayesian reputation smoothing.

Experimental evaluation demonstrates improved fulfilment, geographical matching distance, and modelled satisfaction compared with eligibility-only matching under the specified synthetic workload.

The project provides a foundation for a more transparent, scalable, and intelligent household-service marketplace.

---

**Project Name:** Home Genie  
**Research Title:** AI-Driven Cooperative Service Platform  
**Domain:** Full-Stack Development | AI | Recommendation Systems | Service Aggregation  
**Architecture:** Multi-Sided Marketplace | Role-Based Access Control | REST APIs
