# 🎫 GatePass 2FA

**Single-entry QR + 6-digit PIN entry system for concerts, built on AWS.**

> Built for the AWS Hackathon @ KIIT · [Gate Pass]

🔗 **Live demo:** (https://gatepass-concert.vercel.app/)
---

## The Problem

Concert entry is chaotic. Screenshots of tickets get shared, QR codes get cloned, and one valid ticket can let several people in. Gate staff have seconds per person and no reliable way to tell a real pass from a copy.

## Our Solution

GatePass 2FA gives every attendee **one pass that works exactly once**, protected by two factors:

1. **Something you have:** a signed QR code on the attendee's phone
2. **Something you know:** a personal 6-digit PIN that only the attendee can see

Gate staff scan the QR, then the attendee reads out their PIN. If both are valid, entry is granted and the pass is **permanently locked**. Any reuse of the same QR is blocked, counted and logged.

## Features

**For attendees**
- Digital ID Card showing their QR, Pass ID, tier and personal PIN

**For gate staff** (mobile-friendly Gate Scanner)
- Camera QR scanning, or manual Pass ID entry
- Three clear outcomes: **Forged**, **Already checked in**, **Duplicate/cloned QR**
- 2FA PIN confirmation step before entry is granted

**For organizers** (laptop-friendly Roster & Audit)
- Live stats: total invited, verified check-ins, pending arrivals, blocked duplicates
- Issue passes by tier (General, VIP, Backstage, Staff)
- Searchable, filterable guest roster
- Live, immutable audit log of every gate event

## Architecture

```
 Attendee / Gate Staff / Organizer (React app)
                  │  HTTPS
                  ▼
        ┌───────────────────┐
        │ AWS Amplify       │  hosts the frontend
        │ Hosting           │
        └─────────┬─────────┘
                  │ API calls with login token (JWT)
                  ▼
        ┌───────────────────┐        ┌──────────────────┐
        │ Amazon API Gateway│◄──────►│ Amazon Cognito   │
        │ (HTTP API)        │ verify │ login, groups,   │
        └─────────┬─────────┘ token  │ email verification│
                  │                  └──────────────────┘
                  ▼
        ┌───────────────────┐        ┌──────────────────┐
        │ AWS Lambda        │◄──────►│ SSM Parameter    │
        │ (Python 3.12)     │ secret │ Store / Secrets  │
        └─────────┬─────────┘        │ Manager          │
                  │                  └──────────────────┘
                  ▼
        ┌───────────────────┐
        │ Amazon DynamoDB   │
        │ • Passes          │
        │ • AuditLog        │
        └───────────────────┘
```

### AWS services and why we used them

| Service | Role in the project |
|---|---|
| **Amazon Cognito** | Sign-up, login, email verification, and `admin` / `guest` roles |
| **Amazon API Gateway** | Public REST API, with a Cognito authorizer protecting every route |
| **AWS Lambda** | All backend logic: issuing passes, verifying QRs, checking PINs |
| **Amazon DynamoDB** | Stores passes and the append-only audit log; on-demand scaling for entry-rush traffic |
| **AWS Systems Manager Parameter Store / Secrets Manager** | Holds the QR signing secret so it never appears in code |
| **AWS IAM** | Least-privilege role per Lambda function |
| **Amazon CloudWatch** | Logs and debugging |
| **Vercel** | HTTPS hosting for the React frontend (HTTPS is required for the phone camera) |

All services are serverless, so the app scales automatically and costs almost nothing when idle.

## Security Design

- **Signed QR codes:** each QR contains the Pass ID, a random nonce and an HMAC-SHA256 signature. Forged QRs fail before any database lookup.
- **Hashed PINs:** PINs are generated with a cryptographically secure generator and stored salted and hashed. Organizers can never see them.
- **Brute-force protection:** 3 wrong PIN attempts flags the pass.
- **Atomic check-in:** a DynamoDB conditional write guarantees that two gates scanning the same pass at the same instant can never both succeed.
- **Immutable audit log:** the Lambda role can only add events to the log, never edit or delete them.
- **Role-based access:** admin routes are checked against Cognito groups.
- **No exposed secrets:** all secrets live in AWS; none are in the code, repo or frontend bundle.

## API Overview

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/passes` | Admin | Issue a new pass |
| GET | `/passes` | Admin | Roster with search and filters |
| GET | `/passes/me` | Guest | Own ID card data |
| GET | `/passes/{passId}/qr` | Admin | Signed QR payload |
| GET | `/stats` | Admin | Dashboard numbers |
| POST | `/gate/verify` | Admin | Check a scanned QR or Pass ID |
| POST | `/gate/confirm` | Admin | Verify PIN and check in |
| GET | `/audit` | Admin | Live audit log |

## Project Structure

```
gatepass-concert/
├── frontend/          # React + Tailwind CSS app
├── backend/
│   ├── common/        # shared helpers (security, auth, db, audit, responses)
│   └── handlers/      # one file per API endpoint
├── docs/              # API contract and architecture notes
├── .env.example       # names of required config values (no real secrets)
└── README.md
```

## Running and Deploying

### Backend (AWS Console)
1. Create the DynamoDB tables `Passes` and `AuditLog` (on-demand capacity).
2. Create a Cognito User Pool with an app client (no client secret) and the groups `admin` and `guest`.
3. Store the QR signing secret in SSM Parameter Store.
4. Zip the backend:
   ```bash
   cd backend
   Compress-Archive -Path common, handlers -DestinationPath ../gatepass-backend.zip -Force
   ```
5. Create one Lambda function per handler, upload the same zip, and set each function's **Handler** (for example `handlers.issue_pass.lambda_handler`) plus its environment variables.
6. Create the API Gateway HTTP API, attach the Cognito authorizer, enable CORS, and deploy.

### Frontend
```bash
cd frontend
npm install
cp .env.example .env     # then fill in your API URL and Cognito IDs
npm run dev
```
Production is deployed with **AWS Amplify Hosting** connected to this GitHub repo (app root: `frontend`).

### Configuration

Copy `.env.example` to `.env`. These are the values needed (the example file contains placeholders only):

```
VITE_API_URL=
VITE_COGNITO_USER_POOL_ID=
VITE_COGNITO_CLIENT_ID=
VITE_AWS_REGION=
```

## 🚀 Getting Started & Account Setup

Want to try GatePass 2FA yourself? You can create your own account and configure an independent instance of the application.

No demo credentials are required.

### 1. Create an Account
- Open the [GatePass application](https://gatepass-concert.vercel.app/).
- Register using your email address.
- Verify your email and sign in.

### 2. Configure Your AWS Environment
To run your own instance, configure the required AWS services:

- Amazon Cognito — user authentication and user groups.
- Amazon API Gateway — API endpoints and authorization.
- AWS Lambda — backend processing.
- Amazon DynamoDB — pass and audit data storage.
- AWS Systems Manager Parameter Store — QR signing secret.
- AWS KMS — cryptographic operations.
- AWS IAM — service permissions.

### 3. Configure the Frontend
Set up your frontend environment variables using your own AWS resource identifiers. Refer to `.env.example` for the required configuration.

### 4. Deploy Your Instance
Deploy the backend resources to your AWS account and host the frontend using Vercel or another compatible hosting provider.

**Note:** The public application and your independently configured instance use separate environments. Creating an account on the public application does not automatically provision AWS infrastructure in your own account.

## 📸 Application Screenshots

### 1. Authentication

Secure login interface for authorized administrators.

![GatePass Login Page](https://github.com/user-attachments/assets/0dd5e688-0798-4fd8-81ab-7232010088eb)

---

### 2. Admin Dashboard & Gate Scanner

Administrative interface for managing event entry and scanning guest passes.

**Gate Scanner**

![GatePass Admin Scanner](https://github.com/user-attachments/assets/691d367d-5e9a-4c37-bc82-30ac08cb1b4e)

**Admin Dashboard**

![GatePass Admin Dashboard](https://github.com/user-attachments/assets/a0f73cfe-2d0b-4a46-a5c0-245f33a3b6fa)

---

### 3. Guest Entry

Digital guest identification and entry countdown interface.

| Digital Guest ID | Entry Timer |
|:---:|:---:|
| ![Digital Guest ID Card](https://github.com/user-attachments/assets/21240432-b6a9-4026-8287-13fa0834efe7) | ![Guest Entry Timer](https://github.com/user-attachments/assets/54f2f222-4042-4329-9e78-53c9eda5ac9c) |

---

### 4. Entry Confirmation

Confirmation interface and post-confirmation guest experience.

| Entry Confirmation | Post-Confirmation Screen |
|:---:|:---:|
| ![GatePass Entry Confirmation](https://github.com/user-attachments/assets/023a234f-f5f4-4f16-a4ec-3c8649dcd318) | ![Post Confirmation Guest Screen](https://github.com/user-attachments/assets/d2fd1820-ffe8-4ca5-b412-5b428aa690a2) |


## Challenges We Solved

- [Preventing two gates from checking in the same pass at once]
- [Making the scanner work on phones over HTTPS]
- [Not allowing multiple people to check-in using one pass]

## What's Next

- Re-entry rules and time-window passes
- Offline gate scanning that syncs later
- Email or SMS delivery of passes via Amazon SES / SNS
- Real-time audit feed with WebSockets

## Team

- **[Rewant Rai and Janmejay Misra]**: Backend and AWS Infrastructure
- **[Swastik Banik and Soutrik Banerjee]**: Frontend and AWS Infrastructure

## Development Workflow

This project uses GitHub Actions for continuous integration
and automated security checks.

Pull requests are validated through:
- Frontend production build
- Dependency review
- CodeQL security analysis

---

Built with ☁️ on AWS for the AWS Hackathon @ KIIT.
