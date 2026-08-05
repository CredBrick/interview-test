# 📁 Server Directory Structure & PR Organization

This folder is organized into clean, independent domain modules to separate Task 1, Task 2, and Task 3 responsibilities for PR review:

---

## 🔹 Task 1: Approval Conditions (`server/condition/`)
Contains all business logic, database operations, and API routes for defining dynamic loan approval rules (e.g. `roi > 10%`, `tenure < 60`).

- `condition.model.ts`: Database query layer for `approval_conditions` table.
- `condition.service.ts`: Rule evaluation engine (`evaluateConditions`) and Redis cache management.
- `condition.routes.ts`: API routes for adding, toggling, listing, and deleting approval conditions.
- `condition-types.ts`: TypeScript interfaces and types for Task 1.

**Database Migration**: `prisma/migrations/20260803144102_add_approval_conditions`

---

## 🔹 Task 2: Document Checklist Gate (`server/document/`)
Contains all business logic, database operations, and API routes for required and submitted document checklist verification.

- `document.model.ts`: Database query layer for `loan_required_documents` and `lead_submitted_documents` tables.
- `document.service.ts`: Missing document verification engine (`checkMissingDocuments`) and Redis caching.
- `document.routes.ts`: API routes for configuring required documents per `loan_type` and submitting lead documents.
- `document-types.ts`: TypeScript interfaces and types for Task 2.

**Database Migration**: `prisma/migrations/20260805191441_add_document_checklist_gate`

---

## 🔹 Task 3: Branch Monthly Approval Limit (`server/limit/`)
Contains all business logic, database operations, and API routes for setting and tracking branch monthly approval limits.

- `limit.model.ts`: Database query layer for `branch_monthly_limits` table and calendar month approved total aggregation.
- `limit.service.ts`: Monthly limit verification engine, Redis cache management, and cache invalidation.
- `limit.routes.ts`: API routes for setting, removing, retrieving, and listing branch monthly limits.
- `limit-types.ts`: TypeScript interfaces and types for Task 3.

**Database Migration**: `prisma/migrations/20260805195611_add_branch_monthly_limits`

---

## ⚡ Integration Layer (`server/approval/`)
Integrates Task 1, Task 2 & Task 3 gates inside `POST /crm-api/approval/add/:leadId`:
1. **Task 2 Gate (Hard Block)**: If required documents for `loan_type` are missing, returns `HTTP 422 Unprocessable Entity` and blocks approval creation.
2. **Task 1 Gate (Soft Flag)**: If active approval conditions trigger, sets approval status to `Pending` for manual review.
3. **Task 3 Gate (Soft Flag)**: If new approval causes the current calendar month total to exceed the branch monthly limit, sets status to `Pending` for manual review.
