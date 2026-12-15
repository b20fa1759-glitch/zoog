# Code guide: how Зоог works (for the code questions)

The teacher will point at your code and ask **"What does this line do?"**, **"Why did you write it this way?"** or **"How would you change it?"**. Each answer is worth 1 point. Read this file, then open each file it mentions and make sure you could explain it out loud.

---

## 1. The big picture

```
Browser (React)  ──supabase-js──►  Supabase
  pages/components                   ├─ Auth (login, sessions)
  context (auth, cart)               ├─ PostgreSQL (8 tables + RLS)
                                     ├─ Storage (images bucket)
                                     └─ Realtime (order updates)
```
React only **shows** data and **sends requests**. **Security is in the database (RLS)**, not in React. Anyone can open DevTools and call Supabase directly, so the database has to protect itself.

---

## 2. React concepts → where they are in the code

| Concept | Where | One-line explanation |
|---|---|---|
| Component | every `.jsx` file | A function that returns UI |
| Props | `RestaurantCard({ restaurant })`, `ConfirmDialog({ open, onConfirm, ... })` | Data a parent passes down to a child |
| State | `useState` in `Cart.jsx` (form, errors, location) | Data that changes; changing it redraws the component |
| Effect | `useEffect` in `Home.jsx` | Runs code after render, e.g. fetching data when the filters change |
| Context | `AuthContext`, `CartContext` | Shares data (user, cart) with every component without passing props down through every level |
| Routing | `App.jsx` | Maps a URL to a page; `<Outlet />` is where child routes render |
| Custom hook | `useAuth()`, `useCart()` | A short way to read a context |

---

## 3. Likely questions, with answers

**Q: What does `ProtectedRoute` do?**
If no one is logged in, it redirects to `/login` and remembers the page they came from (`state.from`). If `adminOnly` is set and the user isn't an admin, it sends them home. If the check passes, it renders the child route through `<Outlet />`. *Follow-up: "Is that enough security?"* No. It only hides the page. RLS in the database is the real protection.

**Q: Why do you call `supabase.rpc("place_order")` instead of inserting into `orders` directly?**
If the frontend sent the prices, a user could edit them in DevTools and pay 1₮. The `place_order` SQL function reads the real prices from `menu_items` and works out the total on the server. It also checks that every item belongs to that restaurant and is available.

**Q: What is RLS? Show me one policy.**
Row Level Security means Postgres checks a condition on every row. For example:
`create policy "orders: own select" ... using (user_id = auth.uid() or public.is_admin());`
This means a user can only read orders where `user_id` is their own ID. Admins can read all of them.

**Q: Why is `is_admin()` marked `security definer`?**
It has to read `profiles`, but `profiles` has RLS too. If it ran with the user's own rights, the policies would keep calling each other. `security definer` runs the function with its owner's rights, which avoids that loop.

**Q: How do you stop a user from making themselves admin?**
The `prevent_role_change` trigger runs before any update to `profiles`. If `role` changes and the person isn't an admin, it raises an error. I tested this.

**Q: Where are the 1:N and N:M relationships?**
1:N: restaurants → menu_items, profiles → orders. N:M: restaurants ↔ categories (through `restaurant_categories`) and orders ↔ menu_items (through `order_items`).

**Q: Why does `order_items` store `unit_price` when `menu_items` already has `price`?**
Prices change over time. The order has to keep the price the customer actually paid on that day.

**Q: How does the category filter work in `Home.jsx`?**
When a category is selected, the query uses `restaurant_categories!inner(...)`. That is an inner join, so only restaurants with a matching row in the N:M table come back. Then `.eq("restaurant_categories.category_id", category)` filters on that category.

**Q: Why are the filters kept in the URL (`useSearchParams`)?**
So a link can be shared, refreshing keeps the filters, and the browser's back button works.

**Q: What is the 400ms `setTimeout` in `Home.jsx`?**
It's a debounce. It waits until the user stops typing before searching, so there isn't one database request per letter. The cleanup function `clearTimeout` cancels the previous timer.

**Q: What does `cancelled = true` in the `useEffect` cleanup do?**
If the filters change quickly, an older, slower request could finish last and overwrite the newer results. The cleanup marks old requests as cancelled so their results are ignored.

**Q: How does live order tracking work?**
`OrderTracking.jsx` subscribes with `supabase.channel(...).on("postgres_changes", { event: "UPDATE", table: "orders", filter: "id=eq.X" })`. When the admin changes the status or the courier position, Supabase pushes the new row to the page, and the page updates its state without a refresh. The `return () => supabase.removeChannel(channel)` cleanup unsubscribes when you leave the page.

**Q: Is the courier movement real?**
Not yet. There is no courier app, so the admin's "move courier" button moves the courier 25% closer to the address each time (linear interpolation). The map and the database fields (`courier_lat` and `courier_lng`) are ready for a real courier app that sends GPS positions.

**Q: How does image upload work?**
`ImageUpload.jsx` checks the file type (jpg, png or webp) and size (2MB or less). It shows a preview with `URL.createObjectURL` and frees that memory in the cleanup with `revokeObjectURL`. When the form is saved, `storage.js` uploads the file under a random name (`crypto.randomUUID()`) so names never clash, then saves the public URL in the table. The bucket also enforces the size and type limits on the server.

**Q: Why does the cart allow only one restaurant?**
One order means one delivery from one restaurant. `addItem` returns `false` when the item comes from a different restaurant, and the page then asks with a `ConfirmDialog` whether to replace the cart.

**Q: Why can't you delete a restaurant that has orders?**
`orders.restaurant_id` is a foreign key with no `on delete cascade`, so Postgres refuses with error `23503`. That protects the order history. The admin should mark the restaurant inactive instead.

**Q: Where are the secret keys?**
In `.env`, which is listed in `.gitignore`, and read through `import.meta.env.VITE_...`. Only the **anon** key is in the frontend, and RLS protects the data. The `service_role` key bypasses RLS, so it must never be in the frontend.

**"How would you change it?" examples:**
- *Change page size:* edit `PAGE_SIZE` in `Home.jsx`.
- *Allow 5MB images:* change `MAX_IMAGE_SIZE` in `ImageUpload.jsx` **and** `file_size_limit` on the bucket.
- *Add a "rating" column:* `alter table restaurants add column rating numeric;`, then add an input in `RestaurantForm.jsx` and display it in `RestaurantCard.jsx`.

---

## 4. Defense 2 questions

**Q: Walk me through the payment flow.**
Cart → `place_order()` creates the order (the server calculates the price) → the order page opens the
QPay window → `create-invoice` Edge Function checks the order is mine and `pending`, reads the total from
the database, asks Botxon for a QPay invoice and saves a `payments` row → I see a QR code / bank buttons →
I pay in my bank app → Botxon POSTs `invoice.paid` to `botxon-webhook` → it verifies the signature and the
amount, sets the payment `paid` and the order `pending → paid` → Realtime updates my page and the window closes.

**Q: Why can't the frontend just set the order to "paid"?**
Anyone could call that from DevTools without paying. Only the server (Edge Function with the
`service_role` key) can write `paid`, and only after Botxon proves it. RLS gives users no UPDATE on
`orders` and no INSERT/UPDATE on `payments`.

**Q: What is the webhook signature and how do you check it?**
Botxon sends `X-Botxon-Signature: sha256=<hex>`, an HMAC-SHA256 of the raw body using our shared
secret (`whsec_...`). We compute the same HMAC with `crypto.subtle` and compare in constant time
(`safeEqual`). A fake request can't produce the right signature without the secret → 401.
I tested: valid → 200; forged, changed amount, or missing signature → 401.

**Q: Why verify the signature on the RAW text before `JSON.parse`?**
The signature is calculated over the exact bytes. Parsing and re-stringifying can change spacing or
key order, and then the signature would never match.

**Q: Why compare in "constant time"?**
A normal `===` stops at the first different character, so an attacker could measure response times
to guess the signature character by character. `safeEqual` always checks every character.

**Q: Why also check the amount?**
Defense in depth: even with a valid signature, we only accept the payment if Botxon's amount equals what
we stored for that invoice, and the invoice belongs to that order.

**Q: Botxon sends the webhook only once. What if it's lost?**
The QPay window calls `check-payment` every 5 seconds. That function asks Botxon
`GET /invoices/{id}` (the authoritative status) and marks the order paid if Botxon says so.
The user can also press **Төлбөр шалгах**.

**Q: What if both the webhook and the polling mark it paid?**
Every update has `.eq("status", "pending")`, so the second one changes nothing — it's idempotent.

**Q: Why is JWT verification off for `botxon-webhook` but on for the others?**
`create-invoice` and `check-payment` are called by logged-in users. Botxon's server can't log in, so the
webhook is protected by the HMAC signature instead.

**Q: Where are the secret keys?**
`BOTXON_API_KEY`, `BOTXON_WEBHOOK_SECRET` and the `service_role` key exist only inside Edge Functions as
environment variables (Supabase secrets). The browser never sees them.

**Q: Why is the QR shown from `qrText` sometimes?**
Botxon's `qrImage` can be `null`; then we draw the QR ourselves from `qrText` with `qrcode.react`.

**Q: How do the dashboard charts work?**
`AdminDashboard.jsx` loads orders and profiles once; `useMemo` groups them by day / restaurant
(recomputed only when data or the 7/14/30-day filter changes). Recharts draws them; revenue counts only paid orders.

**Q: Why `lazy()` and `Suspense` in `App.jsx`?**
Admin pages and the chart library download only when an admin opens them, so customers' first load is smaller.
