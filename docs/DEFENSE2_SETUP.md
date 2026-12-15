# Defense 2 setup — step by step (QPay via Botxon)

Do these in order. Each part ends with a ✅ check.

| Part | What | Where | Time |
|---|---|---|---|
| A | Payments table | Supabase SQL Editor | 2 min |
| B | Deploy the 3 server functions | Supabase Edge Functions | 10 min |
| C | Register at Botxon (get API key + webhook secret) | botxon.chat/gateway | 10 min |
| D | Save the keys as secrets | Supabase | 3 min |
| E | Test a real (small) payment | your site + bank app | 5 min |
| F | Put the site online | GitHub + Vercel | 15 min |
| G | Your own domain + HTTPS | registrar + Vercel | 15 min + DNS wait |
| H | Final settings + test accounts | Supabase + README | 5 min |

> ⚠️ **Botxon has no test mode — payments are REAL money** (paid into the bank account you register).
> Your teacher approved this. Test with a tiny amount (see part E).

---

## A. Payments table
1. Supabase → **SQL Editor** → **New query** → paste all of `supabase/defense2.sql` → **Run**.
2. ✅ **Table Editor** shows a `payments` table (9 tables total).

---

## B. Deploy the three server functions
Code is in `supabase/functions/`:

| Function | What it does | JWT verification |
|---|---|---|
| `create-invoice` | creates the QPay QR via Botxon | **ON** (only logged-in users) |
| `check-payment` | asks Botxon "is it paid?" (backup) | **ON** |
| `botxon-webhook` | receives Botxon's "invoice.paid" | **OFF** (Botxon can't log in; protected by signature) |

**In the browser (easiest):**
1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Name it exactly `create-invoice` → delete the sample code → paste `create-invoice/index.ts` → **Deploy**.
3. Repeat for `check-payment` and `botxon-webhook`.
4. Open **botxon-webhook** → **Details / Settings** → turn **OFF** JWT verification ("Verify JWT" / "Enforce JWT verification") → Save.

**Or with the terminal:**
```bash
npx supabase login
npx supabase link --project-ref bmkwqekmyffvzqmoqegp
npx supabase functions deploy create-invoice
npx supabase functions deploy check-payment
npx supabase functions deploy botxon-webhook --no-verify-jwt
```
✅ **Edge Functions** lists all three.

---

## C. Register at Botxon
1. Open **https://botxon.chat/gateway** → choose **Хувь хүн** (individual) or **Байгууллага**.
2. Fill in the form. When it asks for a **webhook URL**, enter:
   ```
   https://bmkwqekmyffvzqmoqegp.supabase.co/functions/v1/botxon-webhook
   ```
   (Botxon sets the webhook URL at registration — it can't be sent per payment, so don't skip this.)
3. After submitting you get:
   - an **API key** — starts with `gw_live_`
   - a **webhook secret** — starts with `whsec_`
   Copy both somewhere safe. ⚠️ Both are SECRET: never put them in `.env`, React code or GitHub.
4. ✅ You have a `gw_live_...` key and a `whsec_...` secret.

---

## D. Save the keys as Supabase secrets
Supabase → **Edge Functions → Secrets** (or Project Settings → Edge Functions) → add:
- `BOTXON_API_KEY` = `gw_live_...`
- `BOTXON_WEBHOOK_SECRET` = `whsec_...`

✅ Both secrets are listed.

---

## E. Test a payment (real money — keep it tiny)
1. Make a cheap test item so you don't spend much:
   Admin → Ресторанууд → pick a restaurant → **Засах** → set **Хүргэлт (₮)** to `0` → Save.
   Then **Цэс** → **Хоол нэмэх** → name `Туршилт`, price `100` → Save.
   (If Botxon rejects very small amounts with an "invalid amount" error, try `500` or `1000`.)
2. `npm install` → `npm run dev`. As a normal user, add the test item → cart → **Захиалаад QPay-ээр төлөх**.
3. The **QPay window** opens with a QR code. Scan it with your bank app (or tap your bank's button on a phone) and pay.
4. Within a few seconds the window closes and the status changes **Хүлээгдэж буй → Төлөгдсөн automatically**.
5. ✅ Admin → **Төлбөрүүд** shows it as **Төлөгдсөн**. The money arrives in your registered account.
6. Afterwards, delete the test item and restore the restaurant's delivery fee.

**If it stays "Хүлээгдэж буй":**
- Click **Төлбөр шалгах** in the window — this asks Botxon directly (works even if the webhook was missed).
- Supabase → Edge Functions → **botxon-webhook → Logs**:
  - "Signature таарсангүй" / 401 → `BOTXON_WEBHOOK_SECRET` is wrong.
  - No log at all → the webhook URL at Botxon is wrong, or JWT verification is still ON.
- "QPay нэхэмжлэх үүсгэж чадсангүй" in the window → check `BOTXON_API_KEY` and **create-invoice → Logs**.

---

## F. Put the site online (GitHub + Vercel)
1. Create an empty repo on **github.com**, then:
   ```bash
   git remote add origin https://github.com/<your-username>/zoog.git
   git branch -M main
   git push -u origin main
   ```
2. **vercel.com** → sign in with GitHub → **Add New… → Project** → import the repo (preset **Vite**).
3. **Environment Variables**:
   - `VITE_SUPABASE_URL` = `https://bmkwqekmyffvzqmoqegp.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = your anon/publishable key
4. **Deploy** → ✅ `https://<name>.vercel.app` shows Зоог. Every `git push` redeploys automatically.

---

## G. Your own domain + HTTPS
1. Buy a domain (`.mn` from a Mongolian registrar, or `.com` etc.).
2. Vercel → project → **Settings → Domains** → **Add** → your domain.
3. Add the **DNS records Vercel shows you** at your registrar.
4. Wait for DNS; Vercel issues **HTTPS** automatically. ✅ `https://your-domain` shows a lock icon.

---

## H. Final settings
1. Supabase → **Authentication → URL Configuration**: **Site URL** = `https://your-domain`;
   **Redirect URLs** → add `https://your-domain/reset-password`.
2. Make one small payment on the live domain.
3. Create a test **user** and a test **admin** account; write them in `README.md`; add the live link. Commit + push.

---

## Security checklist
- [ ] `gw_live_` and `whsec_` are ONLY in Supabase secrets (search your code — none).
- [ ] `.env` is in `.gitignore`, not on GitHub.
- [ ] No `service_role` key in the frontend (only inside Edge Functions, provided automatically).
- [ ] RLS on for all 9 tables. Users can't insert/update `payments` or set an order to `paid`.
