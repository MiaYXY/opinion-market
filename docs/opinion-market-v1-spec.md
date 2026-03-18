V1 Product + Engineering Specification

---
1. Product Definition
Opinion Market is a binary opinion aggregation platform.
Users vote on binary questions and the platform aggregates the results to display a market-style probability split.
The product experience is inspired by prediction markets, but the MVP does not support trading or financial instruments.
Votes represent opinion signals, not monetary positions.

---
2. Core Design Philosophy
The MVP must prioritize:
simplicity
clarity
trust
speed
The system should feel:
fast
visual
market-like
But technically remain:
simple
moderated
non-financial

---
3. Non-Goals (Explicitly Out of Scope)
The following features must NOT be implemented in v1.
crypto wallets
real money trading
token incentives
liquidity pools
order books
probability scoring
comments
discussion threads
market creators
multi-option markets
The MVP is strictly:
binary voting aggregation

---
4. System Invariants
These must always remain true.
Invariant 1
A user can only vote once per market
Invariant 2
Votes cannot change after submission
Invariant 3
Markets cannot receive votes after closeAt
Invariant 4
Only admins can resolve markets
Invariant 5
Resolved markets cannot reopen

---
5. User Roles
USER
Permissions
browse markets
vote
view results
view voting history
Restrictions
cannot create markets
cannot resolve markets
cannot edit markets

---
ADMIN
Permissions
create markets
edit markets
publish markets
close markets
resolve markets
manage categories
archive markets

---
6. Market Lifecycle State Machine
Markets follow a strict lifecycle.
DRAFT
↓
PUBLISHED
↓
CLOSED
↓
RESOLVED
↓
ARCHIVED (optional)
State Rules
Draft
visible only to admins
Published
visible to users
voting allowed
Closed
voting disabled
results visible
Resolved
final outcome set
Archived
historical only

---
7. Market Question Rules
To ensure resolvability, questions must satisfy:
Requirement 1
Clear event definition
Requirement 2
Explicit time boundary
Requirement 3
Objective resolution criteria
Example good question
Will OpenAI release GPT-6 before Dec 31, 2026?
Example bad question
Will AI change the world soon?

---
8. Voting Model
Each market has exactly two options.
Option A
Option B
Defaults
Yes
No
Votes represent:
opinion selection
NOT
probability inputs

---
9. Vote Aggregation Model
Vote counts are aggregated to produce percentages.
Formula:
A_percentage = A_votes / total_votes
B_percentage = B_votes / total_votes
Example
A_votes = 320
B_votes = 180

total = 500

A = 64%
B = 36%

---
10. Core Entities

---
User
User
- id
- name
- email
- image
- role
- createdAt
- updatedAt
Indexes
email UNIQUE

---
Category
Category
- id
- slug
- name
- description
- sortOrder
- isActive
- createdAt
Indexes
slug UNIQUE

---
Question
Question
- id
- slug
- title
- description
- categoryId
- status
- marketType
- optionALabel
- optionBLabel
- closeAt
- resolveAt
- resolvedOutcome
- createdById
- publishedAt
- createdAt
- updatedAt
Indexes
slug UNIQUE
categoryId
status
closeAt

---
Vote
Vote
- id
- userId
- questionId
- selectedOption
- createdAt
- updatedAt
Constraint
UNIQUE(userId, questionId)
Indexes
questionId
userId

---
QuestionAuditLog
Tracks admin actions.
QuestionAuditLog
- id
- questionId
- actorUserId
- action
- metadata
- createdAt

---
11. API Contracts
These represent server actions or endpoints.

---
Create Vote
POST /api/votes
Request
{
  questionId
  selectedOption
}
Validation
user authenticated
market status == PUBLISHED
current_time < closeAt
no existing vote
Response
success
updated vote counts

---
Get Market
GET /api/markets/[slug]
Response
market info
vote counts
percentages
status

---
Admin Create Market
POST /api/admin/questions
Fields
title
description
category
closeAt
option labels

---
Admin Resolve Market
POST /api/admin/questions/[id]/resolve
Payload
resolvedOutcome

---
12. Frontend Routes
Public
/
Homepage
/markets
Market list
/markets/[slug]
Market detail
/categories/[slug]
Category markets

---
Auth
/auth/signin
/auth/error

---
Dashboard
/dashboard
/dashboard/history
/dashboard/profile

---
Admin
/admin
/admin/questions
/admin/questions/new
/admin/questions/[id]
/admin/questions/[id]/resolve

---
13. Folder Structure
/app
  /(public)
  /markets
  /categories
  /dashboard
  /admin

/components
  /market
  /dashboard
  /admin
  /ui

/lib
  auth
  db
  services
  validation
  permissions

/prisma
  schema.prisma
  migrations
  seed.ts

/types

---
14. Core UI Components
Market Browsing
MarketGrid
MarketCard
MarketOutcomeBar
MarketStatsRow
MarketStatusBadge
CategoryTabs
SearchBar
SortSelect
Market Detail
QuestionHeader
OutcomeSplitBar
VotePanel
VoteButtonGroup
QuestionDescription
ResolutionBanner
Admin
AdminSidebar
QuestionTable
QuestionForm
ResolutionForm

---
15. Vote Interaction Logic
Vote Flow
User opens market
↓
User clicks option
↓
Confirm vote
↓
Vote stored
↓
Stats update
Client behavior
optimistic UI update
fallback to server result

---
16. Edge Cases
Voting after close
Return error
MARKET_CLOSED

---
Duplicate vote
Return error
ALREADY_VOTED

---
Market not found
Return
404

---
Unauthorized vote
Return
401

---
17. Security
Required protections
CSRF protection
input validation
auth required for voting
admin guard for admin routes
rate limiting on vote endpoint

---
18. Performance Strategy
Vote aggregation options
Option A (MVP)
COUNT votes directly
Option B (later)
denormalized counters
materialized views
MVP uses:
direct SQL aggregation

---
19. Observability
Add logging for
vote submissions
market resolution
admin actions
authentication failures

---
20. Deployment
Platform
Vercel
Database
PostgreSQL
Environment variables
DATABASE_URL
NEXTAUTH_SECRET
NEXTAUTH_URL

---
21. Implementation Plan
Phase 1
project scaffold
tailwind
prisma
auth
base layout

---
Phase 2
schema
migrations
seed data

---
Phase 3
market browsing UI
market pages
vote stats

---
Phase 4
authentication
voting system
dashboard

---
Phase 5
admin system
market management
resolution

---
Phase 6
validation
error states
mobile polish
QA

---
22. Codex Instruction
When giving this document to Codex, include this instruction.
This document is the authoritative specification.

Follow the architecture and constraints defined here.

Do not add features outside the MVP scope.

Implement the project in phases.

Start by generating the Next.js project scaffold, Prisma schema, and initial folder structure.