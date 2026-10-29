# RCM-SCHOOL-VELLORE — Comprehensive Project Documentation

**Project Name:** RCM-SCHOOL-VELLORE  
**Institution:** Roman Catholic Mission (RCM) Schools, Vellore Diocese  
**Application Type:** Integrated School, Teacher & Digital Records Management System  
**Framework Version:** Next.js 16.3.6 (App Router) • React 19.2.8 • TypeScript 5  
**Database:** PostgreSQL (Supabase) via Prisma ORM 7.10  
**Generated At:** 2026-10-28  

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Technology Stack & Architecture](#2-technology-stack--architecture)
3. [User Roles & Security Architecture](#3-user-roles--security-architecture)
4. [Administrative Portals & Feature Breakdown](#4-administrative-portals--feature-breakdown)
   - [4.1 Diocesan Administrator Portal](#41-diocesan-administrator-portal)
   - [4.2 Headmaster Portal](#42-headmaster-portal)
   - [4.3 Teacher Portal](#43-teacher-portal)
5. [Database Models & Entity Architecture (Prisma)](#5-database-models--entity-architecture-prisma)
6. [Key Engineering Innovations](#6-key-engineering-innovations)
   - [GPS Geofenced Attendance](#gps-geofenced-attendance-with-haversine-algorithm)
   - [Two-Factor Authentication (TOTP Authenticator)](#two-factor-authentication-totp-authenticator)
   - [Resilient Data Layer & Dual Execution Mode](#resilient-data-layer--dual-execution-mode)
   - [Physical Credential Generation](#physical-credential-generation)
7. [Repository File & Directory Structure](#7-repository-file--directory-structure)
8. [Setup, Deployment & Environment Configuration](#8-setup-deployment--environment-configuration)

---

## 1. Executive Summary

**RCM-SCHOOL-VELLORE** is a comprehensive educational administration and digital compliance portal engineered for the Roman Catholic Mission (RCM) educational network across the **Vellore Diocese** in Tamil Nadu, India.

The network spans **11 administrative diocesan blocks (Blocks A through K)**, governing primary schools, middle schools, and higher secondary schools. The system eliminates manual paperwork, centralizes teacher service registers (e-SR), provides fraud-proof GPS geofenced attendance for faculty, standardizes student biodata with state government educational standards (EMIS, Aadhaar, Caste/Community), and safeguards institutional legal and land records in a lifetime digital vault.

---

## 2. Technology Stack & Architecture

| Tier | Technology | Purpose & Implementation Details |
| :--- | :--- | :--- |
| **Frontend Framework** | **Next.js 16.3.6** | Canary release utilizing App Router, Server Components, client state transitions, and Next Server Actions. |
| **UI Library** | **React 19.2.8** | Modern concurrent rendering, responsive layouts, modals, and dynamic data tables. |
| **Styling Engine** | **Tailwind CSS v4** | Utilizes `@tailwindcss/postcss`. Configured with custom diocesan navy (`#0f2744`), slate, and gold/amber highlights, glassmorphic cards, and full responsive sidebar drawers. |
| **Database & ORM** | **PostgreSQL (Supabase)** via **Prisma 7.10.0** | Uses `@prisma/adapter-pg` with a pooled connection layer to ensure connection reliability across serverless function lifecycles. |
| **Cloud Storage** | **Supabase Storage** | Dedicated buckets for `teacher-documents`, `school-documents`, and `avatars` with signed private URLs and access control. |
| **Authentication** | **JWT (`jsonwebtoken`) + HTTP-only Cookies** | Secure authentication cookies (`auth-token`) verified on every route through a lightweight edge proxy middleware. |
| **2FA / MFA** | **Speakeasy + QRCode** | RFC 6238 Time-based One-Time Password (TOTP) algorithm for Administrator accounts (compatible with Google Authenticator, Microsoft Authenticator, and Authy). |
| **Data Validation** | **Zod 4** | Strict schema validation across all REST API handlers and form submissions. |
| **Visual Analytics** | **Recharts** | Visual reporting of attendance trends, staff distribution, and block ratios. |
| **Date & Time** | **date-fns** | Standardized Indian Standard Time (IST) attendance logging and timestamp formatting. |

---

## 3. User Roles & Security Architecture

The application enforces a **3-Tier Role-Based Access Control (RBAC)** model guarded by `src/proxy.ts`:

```
                       [ Incoming Request ]
                                |
                        ( Next.js Proxy )
                                |
          +---------------------+---------------------+
          |                                           |
    [ Public Asset / Login ]                   [ Protected Route ]
          |                                           |
       ( Allow )                                ( Check JWT )
                                                      |
                                          +-----------+-----------+
                                          |                       |
                                      [ Invalid ]             [ Valid ]
                                          |                       |
                                     ( Redirect )           ( Validate Role )
                                                                  |
                                       +--------------------------+--------------------------+
                                       |                          |                          |
                                  [ ADMIN ]                 [ HEADMASTER ]              [ TEACHER ]
                                  Full Access             Assigned School Only      Personal Data & GPS
```

### Access Matrix
1. **ADMIN (`/admin/*`)**: Full read/write access across all 11 Blocks, all schools, teachers, students, credentials, system settings, database backups, and audit logs.
2. **HEADMASTER (`/headmaster/*`)**: School-scoped permissions. Can manage school details, oversee and override daily staff attendance, enroll and view students, view faculty records, and manage institutional compliance documents.
3. **TEACHER (`/teacher/*`)**: Personal faculty dashboard. Mobile-optimized GPS check-in/out, service register biodata, document uploads, and school faculty directory.

---

## 4. Administrative Portals & Feature Breakdown

### 4.1 Diocesan Administrator Portal
- **Dashboard (`/admin/dashboard`)**:
  - Top metric cards: Total Students, Total Teachers, Total Schools, Active Blocks, Today's Attendance %, and Total Documents.
  - Block summary cards showing school, teacher, and student distribution.
  - Real-time audit logs feed.
- **Blocks Management (`/admin/blocks`)**:
  - Organizes the 11 diocesan geographical blocks: **Block A through Block K**.
  - Displays assigned school counts, active statuses, and block details.
- **Schools Directory (`/admin/schools`)**:
  - Detailed profiles with UDISE Codes, correspondent names, telephone, and email.
  - GPS coordinates (latitude/longitude) and customizable geofence attendance radius (default 100m–150m).
- **Correspondents Directory (`/admin/correspondents`)**:
  - Directory of managing parish priests and diocesan correspondents.
  - Tracks governance, contact details, and school affiliations.
- **Headmasters Directory (`/admin/headmasters`)**:
  - Complete list of school principals, academic qualifications (M.Ed, M.Phil), years of experience, and linked user credentials.
- **Teachers Directory (`/admin/teachers`)**:
  - Faculty directory displaying educational qualifications, service status, employee IDs, and IFHRMS codes.
- **Students Management (`/admin/students`)**:
  - Class-wise student records, EMIS registration, admission records, and parent profiles.
- **Credentials & Access Vault (`/admin/credentials`)**:
  - Generation of new login accounts for teachers and headmasters.
  - One-click password resets.
  - **Printable Login Slips**: Generates official print-ready slips with credentials and login instructions for staff onboarding.
- **GPS Attendance Monitoring (`/admin/attendance`)**:
  - District-wide attendance tracking filterable by block, school, and date.
  - Flags whether attendance was taken within the geofenced boundary with exact distance calculations.
- **Central Document Vault (`/admin/documents`)**:
  - 30+ categorized document types (Teacher documents, School legal deeds, Student records).
  - Categorization: Appointment orders, TET certificates, Land documents, Building blueprints, Fire & Health NOCs, EB Cards.
  - Verified badges and download actions.
- **Settings & Full Backup (`/admin/settings`)**:
  - Full system snapshot backup export in JSON format.
  - System lifetime document rules and security parameters.
- **Audit Logs (`/admin/audit-logs`)**:
  - Complete traceability recording every action (`CREATE`, `UPDATE`, `DELETE`, `LOGIN`, `UPLOAD`) with user identity and timestamp.

---

### 4.2 Headmaster Portal (`/headmaster/dashboard`)
- **Live Staff Attendance**:
  - Daily faculty roster showing live check-in times and radius compliance.
  - Manual override dialog to mark `PRESENT`, `ABSENT`, `LATE`, `HALF_DAY`, or `LEAVE` with custom administrative remarks.
- **Faculty Directory**:
  - Detailed profiles of all teachers in the institution with qualifications, experience, and service registers.
- **Student Enrollment & Biodata**:
  - Full enrollment form matching government school standards.
  - Class and section filtering, search by EMIS or Admission Number.
- **Institutional Compliance**:
  - Mandatory document checklist tracking building certificates, fire safety, and recognition renewals.

---

### 4.3 Teacher Portal (`/teacher/dashboard`)
- **Geo-located GPS Attendance Clock**:
  - Browser Geolocation API (`navigator.geolocation`) queries real-time device location.
  - Compares distance against school coordinates; verifies whether user is within campus geofence.
- **Service Register (e-SR)**:
  - Personal details, IFHRMS ID, salary grade, date of joining, date of promotion, and retirement date.
  - Bank details (Account number, bank name, IFSC code) and PAN/Aadhaar records.
- **Document Management**:
  - Upload certificates, appointment letters, training completion certificates, and qualification orders.

---

## 5. Database Models & Entity Architecture (Prisma)

The schema is defined in `prisma/schema.prisma`:

### Core Models & Fields:
- **`User`**: `id`, `email`, `passwordHash`, `role` (ADMIN, HEADMASTER, TEACHER), `twoFactorSecret`, `twoFactorEnabled`, `lastLoginAt`.
- **`Block`**: `id`, `name` (A to K), `description`, `isActive`.
- **`School`**: `id`, `blockId`, `name`, `udiseCode`, `correspondentName`, `latitude`, `longitude`, `attendanceRadius` (default 100m).
- **`Headmaster`**: `id`, `userId`, `schoolId`, `name`, `phone`, `employeeId`, `qualification`, `experienceYears`.
- **`Teacher`**: `id`, `userId`, `employeeId`, `ifhrmsId`, `name`, `gender`, `qualification`, `designation`, `subjectSpecialization`, `dateOfJoining`, `dateOfPromotion`, `dateOfRetirement`, `aadhaarNumber`, `panNumber`, `bankAccountNo`.
- **`TeacherAssignment`**: `id`, `teacherId`, `schoolId`, `isCurrent`, `assignedAt`, `relievedAt`.
- **`Student`**: `id`, `schoolId`, `admissionNo`, `name`, `emis`, `class`, `section`, `rollNo`, `academicYear`, `caste`, `community`, `religion`, `parentPhone`.
- **`Attendance`**: `id`, `teacherId`, `schoolId`, `date`, `checkInTime`, `checkOutTime`, `status`, `latitude`, `longitude`, `distance`, `isWithinRadius`, `notes`.
- **`TeacherDocument` / `SchoolDocument` / `StudentDocument`**: `id`, `title`, `category`, `fileUrl`, `fileKey`, `fileSize`, `isVerified`.
- **`AuditLog`**: `id`, `userId`, `action`, `resourceType`, `resourceId`, `description`, `metadata`, `ipAddress`, `createdAt`.
- **`Setting`**: `id`, `key`, `value`, `label`, `group`.

---

## 6. Key Engineering Innovations

### GPS Geofenced Attendance with Haversine Algorithm
The distance between the staff member's live device coordinates and the school's geographical location is computed server-side via the **Haversine formula**:

$$\Delta\sigma = 2 \arcsin \left( \sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)} \right)$$
$$d = R \cdot \Delta\sigma$$

Where $R = 6,371,000 \text{ m}$. If $d \le \text{attendanceRadius}$, the check-in is verified as on-campus.

### Two-Factor Authentication (TOTP Authenticator)
Administrator logins require a 6-digit TOTP code. The system generates an RFC 6238 secret and displays a high-resolution QR code directly on the login interface for instant pairing with Google Authenticator or Authy.

### Resilient Data Layer & Dual Execution Mode
1. **Dynamic Supabase Pooler Normalization (`src/lib/prisma.ts`)**: Automatically translates direct IPv6 Supabase endpoints into IPv4 pooler URIs (`aws-0-ap-south-1.pooler.supabase.com:6543`) to prevent DNS resolution issues on serverless networks.
2. **Offline Simulation Mock Engine (`src/lib/demo-data.ts`)**: When running offline or without an active database connection, the API routes automatically fall back to a dataset with 11 blocks, sample schools, teachers, students, and documents.

### Physical Credential Generation
Admins can generate and print standardized credential slips containing user emails, temporary passwords, school designations, and security notes for physical distribution to teachers and headmasters.

---

## 7. Repository File & Directory Structure

```text
rcm-school/
├── .env.example                     # Environment template (Supabase, JWT, App URLs)
├── package.json                     # Dependencies & scripts
├── next.config.ts                   # Next.js configuration
├── PROJECT_DOCUMENTATION.md         # This technical reference document
├── prisma/
│   ├── schema.prisma                # Complete relational schema (PostgreSQL)
│   └── seed.ts                      # Database seeder (Admin, Blocks A-K, sample schools/staff)
├── public/                          # Brand assets, logos, and watermark images
│   ├── logo.png                     # Official Diocesan Logo
│   ├── bishop.jpg                   # Diocese Patron portrait
│   ├── manager.jpg                  # Diocese Manager portrait
│   └── campus-bg.jpg                # Campus watermark background
├── src/
│   ├── proxy.ts                     # Edge security proxy & RBAC router
│   ├── lib/
│   │   ├── prisma.ts                # Prisma client with connection pooler logic
│   │   ├── supabase.ts              # Supabase storage upload/download helpers
│   │   ├── jwt.ts                   # JWT sign & verify utilities
│   │   ├── password.ts              # Bcrypt password hashing
│   │   └── demo-data.ts             # Comprehensive mock data fallback
│   └── app/
│       ├── layout.tsx               # Root layout & font configuration
│       ├── page.tsx                 # Root redirect to /login
│       ├── login/                   # Unified login page with 2FA modal
│       ├── unauthorized/            # 403 Forbidden display page
│       ├── admin/
│       │   ├── login/
│       │   └── (protected)/         # 14 Admin protected modules:
│       │       ├── layout.tsx       # Admin sidebar & topbar navigation
│       │       ├── dashboard/       # Diocesan analytics overview
│       │       ├── blocks/          # Blocks A through K management
│       │       ├── schools/         # School profiles, UDISE & geofencing
│       │       ├── correspondents/  # Parish priest correspondents
│       │       ├── headmasters/     # Principal directory
│       │       ├── teachers/        # Faculty records & qualifications
│       │       ├── students/        # Student enrollment & biodata
│       │       ├── credentials/     # Credential generator & printable slips
│       │       ├── attendance/      # GPS daily attendance monitoring
│       │       ├── documents/       # Diocesan document vault
│       │       ├── reports/         # Statistical reporting
│       │       ├── notifications/   # System alerts
│       │       ├── audit-logs/      # Compliance audit trails
│       │       └── settings/        # System configuration & JSON backup
│       ├── headmaster/
│       │   └── dashboard/           # Single-school administration & attendance
│       ├── teacher/
│       │   └── dashboard/           # Mobile GPS check-in & digital service register
│       └── api/                     # REST endpoints:
│           ├── auth/                # Login, logout, me, 2FA
│           ├── attendance/          # GPS check-in & daily logs
│           ├── admin/               # Administrative CRUD & backups
│           └── headmaster/          # School-level staff & student APIs
```

---

## 8. Setup, Deployment & Environment Configuration

### Prerequisites
- Node.js 20 or higher
- PostgreSQL instance (recommended: Supabase)

### Environment Variables (`.env`)
```env
# Supabase Transaction Pooler (Port 6543)
DATABASE_URL="postgresql://postgres.[REF]:[PASS]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct Connection for Prisma CLI (Port 5432)
DIRECT_URL="postgresql://postgres.[REF]:[PASS]@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"

# Supabase Storage Configuration
NEXT_PUBLIC_SUPABASE_URL="https://[REF].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOi..."
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOi..."

# Authentication Secrets
JWT_SECRET="rcm-school-secret-jwt-token-key-change-in-production"
NEXTAUTH_SECRET="rcm-school-nextauth-secret-key"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Commands
```bash
# 1. Install dependencies
npm install

# 2. Synchronize Prisma Schema with Database
npm run db:push

# 3. Seed default admin, blocks A-K, and sample records
npm run db:seed

# 4. Run Development Server
npm run dev

# 5. Build for Production
npm run build
```

### Default Seed Credentials
- **Administrator**: `admin@rcmschools.in` / `Admin@123` (requires 2FA Authenticator code)
- **Headmaster**: `headmaster@rcmschools.in` / `Headmaster@123`
- **Teacher**: `teacher@rcmschools.in` / `Teacher@123`
