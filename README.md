# 🎫 GatePass 2FA

**Single-entry QR + 6-digit PIN entry system for concerts, built on AWS.**

> Built for the AWS Hackathon @ KIIT · [TRACK NAME] track

🔗 **Live demo:** [Url to be pasted]
🎥 **Demo video:** [Video to be pasted]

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
| **AWS Amplify Hosting** | HTTPS hosting for the React frontend (HTTPS is required for the phone camera) |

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

Full details are in [`docs/api-contract.md`](docs/api-contract.md).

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

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| Admin | [DEMO ADMIN EMAIL] | [DEMO PASSWORD] |
| Guest | [DEMO GUEST EMAIL] | [DEMO PASSWORD] |

## Screenshots

[Yet to be added]

## Challenges We Solved

- [Preventing two gates from checking in the same pass at once]
- [Making the scanner work on phones over HTTPS]
- [Not allowing multiple people to check-in using one pass]
- []

## What's Next

- Re-entry rules and time-window passes
- Offline gate scanning that syncs later
- Email or SMS delivery of passes via Amazon SES / SNS
- Real-time audit feed with WebSockets

## Team

- **[Rewant Rai and Janmejay Misra]**: Backend and AWS infrastructure
- **[Swastik Banik and Soutrik Banerjee]**: Frontend

---

Built with ☁️ on AWS for the AWS Hackathon @ KIIT.
