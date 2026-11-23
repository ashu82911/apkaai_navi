'use strict'
/**
 * sender.js
 * Sends WhatsApp messages via Meta Cloud API with retry + backoff.
 * Handles batch rate limiting.
 */

const axios = require('axios')
const { addOptout } = require('./loader')

const BASE_URL = 'https://graph.facebook.com/v19.0'

// Error codes that mean "this number should never be retried"
const PERMANENT_FAIL_CODES = new Set([
  131047,  // Recipient phone number not in allowed list (sandbox) / not on WhatsApp
  131051,  // User has opted out
  131026,  // Message undeliverable — recipient not reachable
  131000,  // Recipient opted out
])

// Error codes that indicate rate limiting → wait longer
const RATE_LIMIT_CODES = new Set([
  130429,  // Rate limit hit
  131048,  // Spam rate limit
])

// ── Delay helper ──────────────────────────────────────────────────────────────
const sleep = ms => new Promise(r => setTimeout(r, ms))

// ── Single send attempt ───────────────────────────────────────────────────────
async function sendOne({ phone, name, planText, template, templateLang, token, phoneId }) {
  const url  = `${BASE_URL}/${phoneId}/messages`
  const body = {
    messaging_product: 'whatsapp',
    to:                phone,
    type:              'template',
    template: {
      name:      template,
      language:  { code: templateLang },
      components: [
        {
          type:       'body',
          parameters: [
            { type: 'text', text: name     },  // {{1}}
            { type: 'text', text: planText },  // {{2}}
          ]
        }
      ]
    }
  }

  const resp = await axios.post(url, body, {
    headers: {
      Authorization:  `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    timeout: 15000,
  })

  return resp.data  // { messages: [{ id: '...' }] }
}

// ── Send with retry + exponential backoff ─────────────────────────────────────
async function sendWithRetry(params, maxRetries, optoutFile) {
  let lastError = null

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await sendOne(params)
      return { status: 'sent', messageId: result?.messages?.[0]?.id, attempt }
    } catch (err) {
      lastError = err

      const apiErr   = err?.response?.data?.error
      const errCode  = apiErr?.code
      const subCode  = apiErr?.error_subcode
      const errMsg   = apiErr?.message || err.message

      console.warn(`[sender] Attempt ${attempt}/${maxRetries} failed for ${params.phone}: ${errMsg}`)

      // Permanent failure — add to opt-out and stop
      if (PERMANENT_FAIL_CODES.has(errCode) || PERMANENT_FAIL_CODES.has(subCode)) {
        addOptout(params.phone, optoutFile)
        return {
          status:  'permanent_fail',
          error:   errMsg,
          errCode: errCode || subCode,
          attempt,
        }
      }

      // Rate limit — wait longer before retrying
      if (RATE_LIMIT_CODES.has(errCode)) {
        const waitMs = Math.pow(2, attempt) * 5000  // 10s, 20s, 40s
        console.log(`[sender] Rate limited — waiting ${waitMs}ms`)
        await sleep(waitMs)
        continue
      }

      // Transient error — exponential backoff (2s, 4s, 8s)
      if (attempt < maxRetries) {
        const waitMs = Math.pow(2, attempt) * 1000
        await sleep(waitMs)
      }
    }
  }

  const apiErr = lastError?.response?.data?.error
  return {
    status:  'failed',
    error:   apiErr?.message || lastError?.message || 'unknown',
    errCode: apiErr?.code,
    attempt: maxRetries,
  }
}

// ── Send a batch ──────────────────────────────────────────────────────────────
async function sendBatch({ recipients, planText, template, templateLang, token,
                           phoneId, batchSize, batchDelayMs, maxRetries,
                           optoutFile, dryRun }) {
  const results = []

  for (let i = 0; i < recipients.length; i += batchSize) {
    const batch = recipients.slice(i, i + batchSize)

    console.log(`\n[sender] Batch ${Math.floor(i / batchSize) + 1} — ${batch.length} message(s)`)

    for (const { phone, name } of batch) {
      if (dryRun) {
        console.log(`  [DRY-RUN] Would send to ${phone} (${name})`)
        results.push({ phone, name, status: 'dry_run', attempt: 0 })
        continue
      }

      const result = await sendWithRetry(
        { phone, name, planText, template, templateLang, token, phoneId },
        maxRetries,
        optoutFile
      )

      const icon = result.status === 'sent' ? '✓' : '✗'
      console.log(`  ${icon} ${phone} (${name})  →  ${result.status}${result.error ? '  ' + result.error : ''}`)
      results.push({ phone, name, ...result })
    }

    // Delay between batches (skip after last batch)
    if (i + batchSize < recipients.length && !dryRun) {
      await sleep(batchDelayMs)
    }
  }

  return results
}

module.exports = { sendBatch }
