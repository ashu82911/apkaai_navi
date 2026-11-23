# WhatsApp Daily Notifier

Sends a daily WhatsApp message to a list of phone numbers using the
**Meta (Facebook) WhatsApp Business Cloud API**.

---

## Quick Start

### 1. Install dependencies

```bash
cd whatsapp-notifier
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in:

| Variable | Where to get it |
|---|---|
| `WHATSAPP_TOKEN` | Meta Business → App → WhatsApp → API Setup → Temporary/Permanent token |
| `WHATSAPP_PHONE_ID` | Same page — "Phone number ID" |
| `WHATSAPP_TEMPLATE` | Name of your approved template in Meta Business Manager |

### 3. Add your phone numbers

Edit `numbers.csv`:

```csv
phone,name
9205135657,Navkirat
7494910650,Rahul
8218434262,Amit
```

- One number per line
- `name` column is optional (defaults to "there")
- Indian 10-digit numbers are auto-prefixed with `91`

### 4. Write today's plan

Edit `plan.txt` with the message you want to send today.

### 5. Test with dry-run (no messages sent)

```bash
npm run dry-run
# or
DRY_RUN=true node src/index.js --run-now
```

### 6. Send immediately

```bash
npm run send-now
# or
node src/index.js --run-now
```

### 7. Start daily scheduler

```bash
npm start
```

Runs as a long-lived process. Fires every day at the time in `CRON_SCHEDULE`
(default: 9:00 AM IST = `30 3 * * *` UTC).

---

## Files

| File | Purpose |
|---|---|
| `numbers.csv` | Your phone list — edit anytime |
| `plan.txt` | Today's message — update daily |
| `optout.csv` | Auto-managed opt-out list (do not delete) |
| `send_log.csv` | Full send log — auto-created |
| `.env` | Your secrets — never commit this |

---

## Template Setup (Meta Business Manager)

1. Go to [Meta Business Manager](https://business.facebook.com/)
2. WhatsApp → Message Templates → Create Template
3. Category: **Utility**
4. Name: `daily_plan` (or whatever you set in `WHATSAPP_TEMPLATE`)
5. Language: English (US)
6. Body text:

```
Hello {{1}}, here is your plan for today:
{{2}}
```

7. Submit for approval (usually takes a few minutes to hours)

---

## Scheduling on a Server (PM2)

```bash
npm install -g pm2
pm2 start src/index.js --name wa-notifier
pm2 save
pm2 startup    # auto-start on reboot
```

---

## Opt-out

Numbers that reply **STOP** should be added to `optout.csv` (one per line).
They will be skipped on all future runs automatically.

Numbers that fail with "not on WhatsApp" errors are also added to `optout.csv`
automatically so they're not retried.

---

## send_log.csv columns

| Column | Description |
|---|---|
| timestamp | ISO 8601 UTC |
| phone | Normalized number (91XXXXXXXXXX) |
| name | Name from CSV |
| status | `sent` / `failed` / `permanent_fail` / `dry_run` |
| error | Error message if failed |
| errCode | Meta API error code |
| template | Template name used |
| attempt | Which attempt succeeded or last failed |

---

## Environment Variables

See `.env.example` for the full list.

```
WHATSAPP_TOKEN        # Required: Meta API bearer token
WHATSAPP_PHONE_ID     # Required: your sending phone number ID
WHATSAPP_TEMPLATE     # Template name (default: daily_plan)
CRON_SCHEDULE         # Cron expression in UTC (default: 30 3 * * *)
NUMBERS_FILE          # Path to numbers CSV (default: ./numbers.csv)
PLAN_FILE             # Path to plan text file (default: ./plan.txt)
DRY_RUN               # true = print only, don't send (default: false)
BATCH_SIZE            # Numbers per batch (default: 20)
BATCH_DELAY_MS        # Delay between batches in ms (default: 1000)
MAX_RETRIES           # Retry attempts per number (default: 3)
```
