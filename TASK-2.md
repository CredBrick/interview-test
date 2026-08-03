# Task 2: Document Checklist Gate

This document uses Simplified Technical English (ASD-STE100). Sentences are
short. Sentences give one instruction. Sentences use the active voice.

## 1. Background

Read the `approval` module first. Read `server/approval/approval.model.ts`,
`approval.service.ts`, `approval.routes.ts`, and `approval-types.ts`. Build
your solution in the same style.

## 2. Terms

This section gives the meaning of each term. Use these terms in this order.

- **Customer**: a person who asks for a loan.
- **Lead**: a loan request from a customer. A lead has a status.
- **Approval**: a decision on a lead. An approval has terms. One lead has
  at most one approval.
- **Loan type**: the kind of loan a lead asks for. The system has two loan
  types: `payday` and `emi`.
- **Document**: a paper or file the customer must give before an approval
  can exist. Example: a salary slip, a bank statement, an ID proof.
- **Client**: a tenant of the system. Data for one client stays apart from
  data for other clients.

## 3. Current Data Flow

This section gives the flow of data through the system now. Follow the
steps in order.

1. A user creates a customer.
2. A user creates a lead for the customer.
3. A user sends the loan terms to the approval endpoint. The user gives the
   lead ID in the request. The request gives a loan type.
4. The system creates the approval record.
5. The system updates the lead status. The new status depends on the
   approval status.

Study `prisma/schema.prisma` before you start. Study the `customers`,
`leads`, and `approval` tables.

## 4. What You Must Build

The current flow does not check for required documents. Add this check.

### 4.1 Required Documents Per Loan Type

A client can name the documents a lead must submit, per loan type. Example:

- Loan type `payday` needs a `salary_slip` and a `bank_statement`.
- Loan type `emi` needs a `salary_slip`, a `bank_statement`, and an
  `id_proof`.

These are examples only. A client must be able to name any document, for
any loan type, through the API. Do not hard-code these documents in your
code.

### 4.2 Submitted Documents Per Lead

A user must be able to record which documents a lead has submitted. Design
a way to store this. One lead can submit many documents, over time.

### 4.3 Block Approval Creation

Add a check to the approval creation endpoint. Run this check before the
system creates the approval record.

1. Get the required document list for the loan type in the request.
2. Get the submitted document list for the lead.
3. Find the required documents that the lead has not submitted.
4. When one or more documents are missing, reject the request. Do not
   create the approval record.
5. Tell the caller which documents are missing. Use the response body for
   this.
6. When no documents are missing, create the approval record as normal.

This check gives a hard block. This is different from Task 1. In Task 1, a
triggered condition changes the approval status but the approval still
gets created. In this task, a missing document stops the approval from
being created at all. Pick the correct HTTP status code for this rejection.
State your reasoning for the choice in your pull request or your notes.

### 4.4 Manage the Requirements Through an API

Build endpoints to manage the required document list. A user must be able
to do these tasks through the API, with no code change:

- Add a required document, for a loan type.
- Remove a required document, from a loan type.
- List the required documents, for a loan type.

Build an endpoint to record a submitted document against a lead.

Follow the same request and response conventions as the `approval` module.
Use correct status codes: `400` for bad input, `404` for a missing lead or
a missing requirement, `500` for a real failure.

### 4.5 Caching

You may add a cache for the required document list. State your reason when
you add a cache. State your reason when you do not add a cache.

When you add a cache, follow this rule: clear the cache entry after every
add action and every remove action. A cache failure must not stop the
approval flow.

## 5. Constraints

- Every database query must use the `client_id` of the request.
- Every function takes one argument. The argument is an object with named
  fields.
- Do not add authentication. Use the existing `fetchClient` middleware
  pattern.
- Run `npm run validate` before you submit. The command must pass with no
  errors.

## 6. Acceptance Criteria

Check each item before you submit this task.

- [ ] A client can add a required document for a loan type, through the
      API.
- [ ] A client can remove a required document from a loan type, through
      the API.
- [ ] A client can list the required documents for a loan type, through
      the API.
- [ ] A user can record a submitted document against a lead, through the
      API.
- [ ] The approval creation endpoint checks the submitted documents
      against the required list for the loan type.
- [ ] The approval creation endpoint rejects the request when a required
      document is missing. The system does not create the approval
      record in this case.
- [ ] The response tells the caller which documents are missing.
- [ ] Every database query uses the client ID of the request.
- [ ] `npm run validate` passes.
