'use strict'
/**
 * index.js
 * Entry point. Schedules the daily job with node-cron.
 * Pass --run-now to fire immediately (for testing).
 */

require('dotenv').config()
const fs   = require('fs')
const cron = require('node-cron')
const { loadNumbers }  = require('./loader')
const { sendBatch }    = require('./sender')
const { logResults }   = require('./logger')

// ── Config (read from .env) ───────────────────────────────────────────────────
const CONFIG = {
  token:        process.env.WHATSAPP_TOKEN,
  phoneId:      process.env.WHATSAPP_PHONE_ID,
  template:     process.env.WHATSAPP_TEMPLATE     || 'daily_plan',
  templateLang: process.env.WHATSAPP_TEMPLATE_LANG || 'en_US',
  cronSchedule: process.env.CRON_SCHEDULE         || '30 3 * * *',  // 9 AM IST
  numbersFile:  process.env.NUMBERS_FILE          || './numbers.csv',
  optoutFile:   process.env.OPTOUT_FILE           || './optout.csv',
  planFile:     process.env.PLAN_FILE             || './plan.txt',
  logFile:      process.env.LOG_FILE              || './send_log.csv',
  batchSize:    parseInt(process.env.BATCH_SIZE   || '20', 10),
  batchDelayMs: parseInt(process.env.BATCH_DELAY_MS || '1000', 10),
  maxRetries:   parseInt(process.env.MAX_RETRIES  || '3', 10),
  dryRun:       process.env.DRY_RUN === 'true',
}

// ── Validate required env vars ────────────────────────────────────────────────
function validateConfig() {
  if (CONFIG.dryRun) return  // skip token check in dry-run mode
  const missing = []
  if (!CONFIG.token)   missing.push('WHATSAPP_TOKEN')
  if (!CONFIG.phoneId) missing.push('WHATSAPP_PHONE_ID')
  if (missing.length) {
    console.error('[config] Missing required environment variables:', missing.join(', '))
    console.error('[config] Copy .env.example to .env and fill in your credentials.')
    process.exit(1)
  }
}

// ── Read plan.txt ─────────────────────────────────────────────────────────────
function loadPlan() {
  if (!fs.existsSync(CONFIG.planFile)) {
    throw new Error(`plan.txt not found at: ${CONFIG.planFile}`)
  }
  return fs.readFileSync(CONFIG.planFile, 'utf8').trim()
}

// ── Main job ──────────────────────────────────────────────────────────────────
async function runJob() {
  const startTime = new Date()
  console.log('\n' + '─'.repeat(60))
  console.log(`[job] Starting at ${startTime.toISOString()}`)
  if (CONFIG.dryRun) console.log('[job] ⚠️  DRY-RUN MODE — no messages will be sent')

  try {
    // 1. Load numbers fresh every run
    const recipients = loadNumbers(CONFIG.numbersFile, CONFIG.optoutFile)

    if (recipients.length === 0) {
      console.log('[job] No recipients after filtering — nothing to send.')
      return
    }

    // 2. Load today's plan
    const planText = loadPlan()
    console.log(`[job] Plan loaded (${planText.length} chars)`)

    // 3. Send (or dry-run)
    const results = await sendBatch({
      recipients,
      planText,
      template:     CONFIG.template,
      templateLang: CONFIG.templateLang,
      token:        CONFIG.token,
      phoneId:      CONFIG.phoneId,
      batchSize:    CONFIG.batchSize,
      batchDelayMs: CONFIG.batchDelayMs,
      maxRetries:   CONFIG.maxRetries,
      optoutFile:   CONFIG.optoutFile,
      dryRun:       CONFIG.dryRun,
    })

    // 4. Log results
    logResults({ results, template: CONFIG.template, logFile: CONFIG.logFile })

  } catch (err) {
    console.error('[job] Fatal error:', err.message)
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log(`[job] Done in ${duration}s`)
  console.log('─'.repeat(60))
}

// ── Boot ──────────────────────────────────────────────────────────────────────
validateConfig()

const runNow = process.argv.includes('--run-now')

if (runNow) {
  // Fire immediately (used for testing / manual send)
  console.log('[boot] --run-now flag detected — running immediately')
  runJob()
} else {
  // Schedule daily job
  if (!cron.validate(CONFIG.cronSchedule)) {
    console.error('[boot] Invalid CRON_SCHEDULE:', CONFIG.cronSchedule)
    process.exit(1)
  }

  console.log(`[boot] Scheduler started. Job will run at cron: "${CONFIG.cronSchedule}"`)
  console.log(`[boot] Next run: ${getNextRun(CONFIG.cronSchedule)}`)

  cron.schedule(CONFIG.cronSchedule, runJob, {
    timezone: 'Asia/Kolkata',  // IST
  })

  console.log('[boot] Waiting... (Ctrl+C to stop)')
}

// ── Helper: show next run time ────────────────────────────────────────────────
function getNextRun(schedule) {
  try {
    // Basic display only — no extra lib needed
    const parts = schedule.split(' ')
    const [min, hour] = parts
    return `daily at ${hour.padStart(2,'0')}:${min.padStart(2,'0')} UTC` +
           ' (configured via CRON_SCHEDULE in .env)'
  } catch {
    return 'see CRON_SCHEDULE in .env'
  }
}
