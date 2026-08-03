# Task 3: Branch Monthly Approval Limit

This document uses Simplified Technical English (ASD-STE100). Sentences are
short. Sentences give one instruction. Sentences use the active voice.

## 1. Background

Read the `approval` module first. Read `server/approval/approval.model.ts`,
`approval.service.ts`, `approval.routes.ts`, and `approval-types.ts`. Build
your solution in the same style.

This task builds a business rule engine. Task 1 built a rule engine with
many small conditions. Each condition compared one field of an approval
against a stored value. This task builds a simpler rule engine. This
engine uses one stored value per branch. The engine compares a running
total against that value.

## 2. Terms

This section gives the meaning of each term. Use these terms in this order.

- **Customer**: a person who asks for a loan.
- **Lead**: a loan request from a customer. A lead has a status. A lead
  has a branch.
- **Approval**: a decision on a lead. An approval has terms. The terms
  include the loan amount. One lead has at most one approval.
- **Limit**: a stored value. A limit sets the most money a branch can
  approve in one calendar month.
- **Client**: a tenant of the system. Data for one client stays apart from
  data for other clients.

## 3. Current Data Flow

This section gives the flow of data through the system now. Follow the
steps in order.

1. A user creates a customer.
2. A user creates a lead for the customer. The lead names a branch.
3. A user sends the loan terms to the approval endpoint. The user gives
   the lead ID in the request. The request gives an approval amount and a
   status.
4. The system creates the approval record.
5. The system updates the lead status. The new status depends on the
   approval status.

Study `prisma/schema.prisma` before you start. Study the `customers`,
`leads`, and `approval` tables.

## 4. What You Must Build

The current flow does not check the branch total against any limit. Add
this check.

### 4.1 A Stored Limit Per Branch

A client sets one limit value for each branch. The limit is a money
amount. The limit applies to one calendar month.

Example: the Delhi branch has a limit of 2,000,000 for the month. The
Mumbai branch has a limit of 1,500,000 for the month.

A branch with no stored limit has no restriction. Do not hard-code any
branch name or any limit value in your code.

### 4.2 Check the Limit at Approval Creation

Add a check to the approval creation endpoint. Run this check before the
system creates the approval record. Run this check only when the request
status is `Approved`.

1. Get the branch of the lead.
2. Get the stored limit for that branch. When no limit exists for the
   branch, skip the rest of this procedure. Create the approval as
   normal.
3. Sum the approval amount of every `Approved` approval for that branch,
   for the current calendar month.
4. Add the amount of the new approval to this sum.
5. Compare the new sum against the stored limit.
6. Decide the approval status based on the result of step 5. State your
   rule for this decision in your pull request or your notes. Say why you
   chose a soft rule or a hard rule.
7. Tell the caller the branch total and the branch limit. Use the
   response body for this.

### 4.3 Manage the Limit Through an API

Build endpoints to manage branch limits. A user must be able to do these
tasks through the API, with no code change:

- Set the limit for a branch. One branch has at most one limit. A second
  call for the same branch replaces the stored value.
- Remove the limit for a branch.
- Get the limit and the current month total, for one branch.
- List the limits for every branch of a client.

Follow the same request and response conventions as the `approval`
module. Use correct status codes: `400` for bad input, `404` for a
missing limit, `500` for a real failure.

### 4.4 Caching

The check in Section 4.2 runs a sum query. This query can run on every
approval request. Think about a cache for this sum.

State your reason when you add a cache. State your reason when you do not
add a cache. When you add a cache, state how you keep the cached sum
correct after each new approval.

A cache failure must not stop the approval flow.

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

- [ ] A client can set the limit for a branch, through the API.
- [ ] A client can remove the limit for a branch, through the API.
- [ ] A client can get the limit and the current month total for one
      branch, through the API.
- [ ] A client can list the limits for every branch, through the API.
- [ ] The approval creation endpoint checks the branch total against the
      stored limit, when the request status is `Approved`.
- [ ] A branch with no stored limit has no restriction.
- [ ] The response tells the caller the branch total and the branch
      limit.
- [ ] Every database query uses the client ID of the request.
- [ ] `npm run validate` passes.
