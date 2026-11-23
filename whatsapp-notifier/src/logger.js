'use strict'
/**
 * logger.js
 * Appends send results to send_log.csv.
 * Creates the file with a header if it doesn't exist.
 */

const fs   = require('fs')
const path = require('path')

const HEADER = 'timestamp,phone,name,status,error,errCode,template,attempt\n'

function escapeCsv(val) {
  if (val == null) return ''
  const str = String(val)
  // Wrap in quotes if contains comma, quote, or newline
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"'
  }
  return str
}

function logResults({ results, template, logFile }) {
  const exists = fs.existsSync(logFile)
  const stream = fs.createWriteStream(logFile, { flags: 'a' })

  if (!exists) {
    stream.write(HEADER)
  }

  const timestamp = new Date().toISOString()

  for (const r of results) {
    const row = [
      timestamp,
      r.phone,
      r.name,
      r.status,
      r.error   || '',
      r.errCode || '',
      template,
      r.attempt,
    ].map(escapeCsv).join(',')

    stream.write(row + '\n')
  }

  stream.end()

  const sent   = results.filter(r => r.status === 'sent').length
  const failed = results.filter(r => r.status !== 'sent' && r.status !== 'dry_run').length
  const dryRun = results.filter(r => r.status === 'dry_run').length

  console.log(`\n[logger] Results logged to ${path.basename(logFile)}`)
  console.log(`  ✓ sent:    ${sent}`)
  if (failed) console.log(`  ✗ failed:  ${failed}`)
  if (dryRun) console.log(`  ~ dry-run: ${dryRun}`)
}

module.exports = { logResults }
