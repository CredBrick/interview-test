# Task: Approval Conditions

## 1. Background

Read the `approval` module first. Read `server/approval/approval.model.ts`,
`approval.service.ts`, `approval.routes.ts`, and `approval-types.ts`. Build
your solution in the same style.

## 2. Terms

This section gives the meaning of each term. Use these terms in this order.

- **Customer**: a person who asks for a loan.
- **Lead**: a loan request from a customer. A lead has a status.
- **Approval**: a decision on a lead. An approval has terms. The terms
  include the loan amount, the ROI, and the tenure. One lead has at most one
  approval.
- **Condition**: a rule about the terms of an approval.
- **Client**: a tenant of the system. Data for one client stays apart from
  data for other clients.

## 3. Current Data Flow

This section gives the flow of data through the system now. Follow the
steps in order.

1. A user creates a customer.
2. A user creates a lead for the customer.
3. A user sends the loan terms to the approval endpoint. The user gives the
   lead ID in the request.
4. The system creates the approval record.
5. The system updates the lead status. The new status depends on the
   approval status.

Study `prisma/schema.prisma` before you start. Study the `customers`,
`leads`, and `approval` tables.

## 4. What You Must Build

The current flow does not check the loan terms against any rule. Add this
check.

### 4.1 Condition Checks

A condition is a rule about one field of an approval. A condition compares
the field against a value.

Example conditions:

- The ROI is more than 10%. The approval needs manual review.
- The tenure is less than 60 days. The approval needs manual review.

These two conditions are examples only. Design your solution to support
other fields and other rules. Do not hard-code these two conditions in your
code.

### 4.2 Check the Conditions at Approval Creation

Add a check to the approval creation endpoint. Run this check before the
system creates the approval record.

1. Get the list of active conditions for the client.
2. Compare the approval terms against each condition.
3. Mark a condition as triggered when the comparison is true.
4. Decide the approval status based on the triggered conditions. State your
   rule for this decision in your pull request or your notes.
5. Tell the caller which conditions triggered. Use the response body for
   this.

### 4.3 Manage the Conditions Through an API

Build endpoints to manage conditions. A user must be able to do these
tasks through the API, with no code change:

- Add a new condition.
- Remove an existing condition.
- List the conditions for a client.

Follow the same request and response conventions as the `approval` module.
Use correct status codes: `400` for bad input, `404` for a missing
condition, `500` for a real failure.

### 4.4 Caching

You may add a cache for the condition list. State your reason when you add
a cache. State your reason when you do not add a cache.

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

- [ ] A user can add a condition through the API.
- [ ] A user can remove a condition through the API.
- [ ] A user can list the conditions through the API.
- [ ] The approval creation endpoint checks the loan terms against the
      active conditions.
- [ ] The approval status reflects the result of the condition check.
- [ ] The response tells the caller which conditions triggered.
- [ ] Every database query uses the client ID of the request.
- [ ] `npm run validate` passes.
