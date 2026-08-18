# Admin Order Messages — 3-Category Filter

Split the current 2-way filter (Unread / Read+Replied) in Order Management into three distinct buckets so you can see at a glance which customer messages you've already opened but haven't answered yet.

## Categories

- **Unread** — customer sent a message and you haven't opened the chat since.
- **Read** — you opened the chat after the customer's latest message, but you haven't sent a reply to it yet.
- **Replied** — you have sent an admin message after the customer's latest message.

Orders with no customer messages at all are hidden from all three filters (they only show under "All").

## Data change

Add a small tracking table so we can tell "opened but not answered" apart from "replied":

- `admin_order_views(admin_id, order_id, last_viewed_at)` — one row per admin per order, updated every time an admin opens that order's chat.

Row-level security: only admins can read/write their own rows.

## Client changes (`src/pages/Admin.tsx`)

1. Replace `messageFilter` union with `'all' | 'unread' | 'read' | 'replied'`.
2. When loading order state, for each order compute:
   - `lastCustomerAt` — timestamp of latest customer message
   - `lastAdminAt` — timestamp of latest admin message
   - `lastViewedAt` — from `admin_order_views` for the current admin
3. Bucket logic:
   - No customer messages → not in any bucket
   - `lastAdminAt > lastCustomerAt` → **Replied**
   - `lastViewedAt >= lastCustomerAt` → **Read**
   - otherwise → **Unread**
4. When admin opens a chat (`setChatOrderId(order.id)`), upsert `admin_order_views` with `last_viewed_at = now()` and refresh that order's bucket locally.
5. Realtime INSERT on `order_messages` (customer) bumps the order back to Unread and increments the badge, as today.
6. Render three filter buttons with counts: `Unread (n)` · `Read (n)` · `Replied (n)`, plus `All`.

## UI

Existing button row at line 1951 becomes four buttons. The per-order unread badge stays as-is (only shows for Unread bucket).

## Out of scope

- No change to the customer-facing chat.
- No change to notification sounds/toasts.
- No schema change to `order_messages`.
