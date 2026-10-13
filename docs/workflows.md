# Business Workflows & State Machines

## 1. Task Lifecycle & State Transitions

Tasks progress through strict status transitions:

```
           ┌──────────────┐
           │     todo     │
           └──────┬───────┘
                  │ Start Work
                  ▼
           ┌──────────────┐
     ┌────►│ in_progress  │◄────┐
     │     └──────┬───────┘     │
     │            │ Submit      │ Changes Requested
     │            ▼             │
     │     ┌──────────────┐     │
     │     │  in_review   ├─────┘
     │     └──────┬───────┘
     │            │ Approve
     │            ▼
     │     ┌──────────────┐
     └─────┤  completed   │
           └──────────────┘
```

- Any task in `todo`, `in_progress`, or `in_review` can be transitioned to `cancelled` by an admin or task owner.
- When all subtasks within a task are checked off, the progress percentage automatically updates to `100%`.

---

## 2. Unambiguous Task Handover (Transfer) Lifecycle

To ensure clear accountability, task reassignments between team members follow a formal request-acceptance handshake:

```
1. Initiator Requests Transfer:
   Task Assignee (or Manager) submits transfer request:
   - Target User (Recipient)
   - Mandatory Reason
   - Detailed Handover Notes

2. Handover Enters 'pending' State:
   - Task remains with original assignee until formally accepted.
   - Recipient receives an in-app notification.

3. Recipient Responds:
   - ACCEPT: Task assignee changes to recipient; transfer marked 'accepted'.
   - REJECT: Task stays with initiator; transfer marked 'rejected' with rejection note.
   - CANCEL: Initiator can withdraw pending transfer before recipient answers.
```

---

## 3. Financial Ledger & Payment Reconciliation

```
[Contract / Task Obligation Created]
  Agreed: $5,000.00
  Status: Pending
         │
         ▼
[Payment #1 Received: $2,000.00]
  Total Collected: $2,000.00
  Balance Due: $3,000.00
  Status: Partially Paid
         │
         ▼
[Payment #2 Received: $3,000.00]
  Total Collected: $5,000.00
  Balance Due: $0.00
  Status: Paid
         │
         ▼
[Disputed / Reversal Action: Reversal of Payment #2]
  Record marked `is_reversed = true` with audit reason.
  Reversal transaction logged.
  Total Collected drops back to $2,000.00.
  Status reverts to Partially Paid.
```

No records are hard-deleted. Financial audits preserve full traceability of transactions and reversals.
