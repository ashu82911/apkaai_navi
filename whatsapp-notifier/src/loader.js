'use strict'
/**
 * loader.js
 * Reads numbers.csv + optout.csv, normalizes numbers, returns clean list.
 */

const fs   = require('fs')
const path = require('path')
const { parse } = require('csv-parse/sync')

// ── Normalize a phone number to 91XXXXXXXXXX ─────────────────────────────────
function normalize(raw) {
  if (!raw) return null

  // Strip everything except digits
  let digits = String(raw).replace(/\D/g, '')

  // Remove leading zeros
  digits = digits.replace(/^0+/, '')

  // If 10 digits → assume India → prepend 91
  if (digits.length === 10) {
    digits = '91' + digits
  }

  // If 12 digits starting with 91 → Indian mobile
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits
  }

  // Other country codes: accept if 7–15 digits total (E.164 range)
  if (digits.length >= 7 && digits.length <= 15) {
    return digits
  }

  return null  // invalid
}

// ── Load opt-out list ─────────────────────────────────────────────────────────
function loadOptouts(optoutFile) {
  const set = new Set()
  if (!fs.existsSync(optoutFile)) return set

  const raw = fs.readFileSync(optoutFile, 'utf8')
  for (const line of raw.split('\n')) {
    const n = normalize(line.trim())
    if (n) set.add(n)
  }
  return set
}

// ── Add a number to opt-out file ──────────────────────────────────────────────
function addOptout(number, optoutFile) {
  const normalized = normalize(number)
  if (!normalized) return
  fs.appendFileSync(optoutFile, normalized + '\n', 'utf8')
  console.log(`[optout] Added ${normalized} to ${optoutFile}`)
}

// ── Main: load + validate + filter numbers.csv ────────────────────────────────
function loadNumbers(numbersFile, optoutFile) {
  if (!fs.existsSync(numbersFile)) {
    throw new Error(`numbers.csv not found at: ${numbersFile}`)
  }

  const raw = fs.readFileSync(numbersFile, 'utf8')

  // Try CSV parse; fallback to one-per-line
  let rows = []
  try {
    rows = parse(raw, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    })
  } catch {
    // Plain list (one number per line, no header)
    rows = raw
      .split('\n')
      .filter(l => l.trim())
      .map(l => ({ phone: l.trim(), name: '' }))
  }

  const optouts  = loadOptouts(optoutFile)
  const seen     = new Set()
  const valid    = []
  const skipped  = []

  for (const row of rows) {
    const rawPhone = row.phone || row.Phone || row.number || row.Number || Object.values(row)[0]
    const rawName  = row.name  || row.Name  || ''

    const normalized = normalize(rawPhone)

    if (!normalized) {
      skipped.push({ raw: rawPhone, reason: 'invalid_format' })
      continue
    }

    if (seen.has(normalized)) {
      skipped.push({ raw: rawPhone, reason: 'duplicate' })
      continue
    }

    if (optouts.has(normalized)) {
      skipped.push({ raw: rawPhone, reason: 'opted_out' })
      continue
    }

    seen.add(normalized)
    valid.push({
      phone: normalized,
      name:  (rawName || 'there').trim(),
    })
  }

  if (skipped.length) {
    console.log(`[loader] Skipped ${skipped.length} number(s):`)
    skipped.forEach(s => console.log(`  ✗ ${s.raw}  (${s.reason})`))
  }

  console.log(`[loader] Loaded ${valid.length} valid number(s) from ${path.basename(numbersFile)}`)
  return valid
}

module.exports = { loadNumbers, loadOptouts, addOptout, normalize }
