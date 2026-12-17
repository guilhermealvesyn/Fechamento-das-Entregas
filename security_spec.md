# Security Specification — Frente de Caixa (PDV)

## 1. Data Invariants

1. **Tenant Isolation**: Every document in `cashRegisters`, `registerLocks`, `brands`, `products`, `paymentMethods`, `sales`, and `sales/{saleId}/items` belongs strictly to `ownerId == request.auth.uid` with `email_verified == true`.
2. **Single Open Cash Register**: A user can have at most one open cash register at any time, enforced atomically via `registerLocks/{uid}` (`!exists(...)` + `getAfter(...)`).
3. **Immutable Sales & Sale Items**: Once recorded, `sales` and `sales/{saleId}/items` cannot be updated or deleted. Sales can only link to an `open` cash register and an `active` payment method belonging to the same user.
4. **Active-Only Products in Sales**: A `SaleItem` can only be created for an `active` product owned by the user, in the same atomic batch as its parent `Sale`.
5. **Catalog Independence**: Editing or deleting a `Product` or `Brand` never mutates historical `SaleItem` snapshots.
6. **Strict Timestamp & Boundary Integrity**: All `createdAt`, `openedAt`, and `updatedAt` timestamps must equal `request.time`; all string/number/ID fields are strictly bounded.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing on Product Create**: `{ ownerId: "other_user", name: "Café", brandId: "", brandName: "SEM MARCA", price: 10, code: "", status: "active" }` -> MUST fail (`PERMISSION_DENIED`).
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempting to create a `Brand` -> MUST fail.
3. **Shadow Field Injection on Brand Update**: `{ name: "Nova Marca", updatedAt: serverTimestamp(), isAdmin: true }` -> MUST fail (`hasOnly` blocks shadow fields).
4. **Second Open Cash Register Bypass**: User already has `registerLocks/{uid}` and tries to create a second `cashRegisters` document with `status: "open"` -> MUST fail.
5. **Orphaned Sale Without Open Register**: Creating a `Sale` pointing to a `closed` or non-existent `cashRegisterId` -> MUST fail.
6. **Inactive Product Sale Attempt**: Creating a `SaleItem` referencing a product with `status: "inactive"` -> MUST fail.
7. **Zero or Negative Quantity SaleItem**: Creating a `SaleItem` with `quantity: 0` or `quantity: -3` -> MUST fail.
8. **Zero or Negative Price Product**: Creating a `Product` with `price: 0` or `price: -15` -> MUST fail.
9. **Resource Poisoning via Oversized ID**: Creating `/products/<200-char-junk-id>` -> MUST fail (`isValidId` limit 128 chars + regex).
10. **Sale Mutation / Tampering**: Attempting `updateDoc` or `deleteDoc` on `/sales/{saleId}` -> MUST fail.
11. **Client-Forged Timestamp**: Creating a `Sale` with a backdated `createdAt` timestamp instead of `request.time` -> MUST fail.
12. **Blanket List Query Scraping**: Listing `products` or `sales` without filtering `where('ownerId', '==', uid)` -> MUST fail (`allow list` enforces `existing().ownerId == request.auth.uid`).
