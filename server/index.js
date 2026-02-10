import express from 'express'
import axios from 'axios'
import * as cheerio from 'cheerio'
import dotenv from 'dotenv'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

dotenv.config()

const app = express()
const port = process.env.PORT || 4000

const logDir = process.env.LOG_DIR || path.resolve(process.cwd(), '..', 'Dokumentation', 'Logs')
const logEntries = []
const pageScrapeLogFiles = new Set()
const playwrightLogFiles = new Set()
const logTimeZone = process.env.LOG_TIMEZONE || 'Europe/Berlin'

function getLocalTimestamp() {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: logTimeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
    .formatToParts(now)
    .reduce((acc, part) => {
      if (part.type !== 'literal') acc[part.type] = part.value
      return acc
    }, {})

  const tzName = new Intl.DateTimeFormat('en-US', {
    timeZone: logTimeZone,
    timeZoneName: 'shortOffset',
  })
    .formatToParts(now)
    .find((part) => part.type === 'timeZoneName')?.value || 'GMT+0'

  let offset = tzName.replace('GMT', '')
  if (!offset) offset = '+0'
  const sign = offset.startsWith('-') ? '-' : '+'
  const [rawHours, rawMinutes = '00'] = offset.replace(/[+-]/, '').split(':')
  const hours = rawHours.padStart(2, '0')
  const minutes = rawMinutes.padStart(2, '0')

  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${sign}${hours}:${minutes}`
}

function formatTimestampForFile() {
  return getLocalTimestamp().replace(/[:]/g, '-').replace(/\+/g, 'plus')
}

const logFile =
  process.env.LOG_FILE_PATH ||
  path.join(logDir, `runtime-${formatTimestampForFile()}.json`)

function initLogFile() {
  fs.mkdirSync(logDir, { recursive: true })
  fs.writeFileSync(logFile, JSON.stringify([], null, 2))
}

function appendLog(entry) {
  logEntries.push(entry)
  fs.writeFileSync(logFile, JSON.stringify(logEntries, null, 2))
}

function logEvent({ endpoint, query, url, status, resultCount, error }) {
  appendLog({
    timestamp: getLocalTimestamp(),
    timestampUtc: new Date().toISOString(),
    endpoint,
    query: query || null,
    url: url || null,
    status: status ?? null,
    resultCount: resultCount ?? null,
    error: error || null,
  })
}

function cleanupLogFile() {
  try {
    if (fs.existsSync(logFile)) fs.unlinkSync(logFile)
  } catch {
    // ignore cleanup errors
  }
  for (const file of pageScrapeLogFiles) {
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file)
    } catch {
      // ignore cleanup errors
    }
  }
  for (const file of playwrightLogFiles) {
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file)
    } catch {
      // ignore cleanup errors
    }
  }
}

initLogFile()
process.on('SIGINT', () => {
  cleanupLogFile()
  process.exit(0)
})
process.on('SIGTERM', () => {
  cleanupLogFile()
  process.exit(0)
})

const rateLimitConfig = {
  '/api/serp': { limit: 10, windowMs: 60_000 },
  '/api/scrape-page': { limit: 30, windowMs: 60_000 },
  '/api/globus-search': { limit: 20, windowMs: 60_000 },
  '/api/globus-product': { limit: 20, windowMs: 60_000 },
  '/api/preview': { limit: 20, windowMs: 60_000 },
  '/api/playwright': { limit: 6, windowMs: 60_000 },
  '/api/playwright-html': { limit: 6, windowMs: 60_000 },
  '/api/find-fields': { limit: 20, windowMs: 60_000 },
}

const rateStore = new Map()

function rateLimit(path) {
  const config = rateLimitConfig[path]
  if (!config) return (req, res, next) => next()

  return (req, res, next) => {
    const now = Date.now()
    const windowStart = now - config.windowMs
    const entries = rateStore.get(path) || []
    const recent = entries.filter((ts) => ts > windowStart)

    if (recent.length >= config.limit) {
      return res.status(429).json({
        error: 'Rate limit exceeded',
        retryAfterMs: config.windowMs - (now - recent[0]),
      })
    }

    recent.push(now)
    rateStore.set(path, recent)
    next()
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function requestWithRetry(requestFn, retries = 2) {
  let attempt = 0
  let lastError = null

  while (attempt <= retries) {
    try {
      return await requestFn()
    } catch (err) {
      lastError = err
      const status = err.response?.status
      if (![429, 500, 502, 503, 504].includes(status) || attempt === retries) {
        throw err
      }
      await sleep(500 * 2 ** attempt)
      attempt += 1
    }
  }

  throw lastError
}

function sanitizeUrl(value) {
  try {
    const url = new URL(value)
    return url.toString()
  } catch {
    return null
  }
}

function writePageScrapeLog(payload) {
  fs.mkdirSync(logDir, { recursive: true })
  const file = path.join(
    logDir,
    `page-scrape-${formatTimestampForFile()}.json`
  )
  fs.writeFileSync(file, JSON.stringify(payload, null, 2))
  pageScrapeLogFiles.add(file)
  return file
}

function writePlaywrightLog(payload) {
  fs.mkdirSync(logDir, { recursive: true })
  const file = path.join(
    logDir,
    `playwright-${formatTimestampForFile()}.json`
  )
  fs.writeFileSync(file, JSON.stringify(payload, null, 2))
  playwrightLogFiles.add(file)
  return file
}

function detectCaptcha(html = '') {
  return /captcha|verify you are human|robot/i.test(html)
}

function normalizeText(value = '') {
  return value.replace(/\s+/g, ' ').trim()
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildSnippet(text, term) {
  const lower = text.toLowerCase()
  const needle = term.toLowerCase()
  const index = lower.indexOf(needle)
  if (index === -1) return ''
  const start = Math.max(0, index - 90)
  const end = Math.min(text.length, index + term.length + 90)
  return text.slice(start, end).trim()
}

async function clickConsentIfPresent(page) {
  const selectors = [
    'button#onetrust-accept-btn-handler',
    'button:has-text("Alle akzeptieren")',
    'button:has-text("Akzeptieren")',
    'button:has-text("Zustimmen")',
    'button:has-text("Accept all")',
    'button:has-text("Accept")',
    'button:has-text("I agree")',
    'button:has-text("Agree")',
    '[data-testid*="accept"]',
    '[aria-label*="accept" i]',
  ]

  for (const selector of selectors) {
    const locator = page.locator(selector).first()
    try {
      if (await locator.isVisible({ timeout: 1000 })) {
        await locator.click({ timeout: 2000 })
        return selector
      }
    } catch {
      // ignore selector errors
    }
  }
  return null
}

app.get('/api/serp', rateLimit('/api/serp'), async (req, res) => {
  const q = (req.query.q || '').toString().trim()
  if (!q) return res.status(400).json({ error: 'Missing query' })

  const apiKey = process.env.SERPER_API_KEY
  if (!apiKey) {
    return res.status(400).json({ error: 'Missing SERPER_API_KEY' })
  }

  try {
    const response = await requestWithRetry(() =>
      axios.post(
        'https://google.serper.dev/search',
        { q, gl: 'de', hl: 'de', num: 10 },
        {
          headers: {
            'X-API-KEY': apiKey,
            'Content-Type': 'application/json',
          },
        }
      )
    )
    const organic = response.data?.organic || []
    const items = organic.map((item) => ({
      title: item.title,
      link: item.link,
      snippet: item.snippet,
    }))
    logEvent({ endpoint: '/api/serp', query: q, status: 200, resultCount: items.length })
    res.json({ items })
  } catch (err) {
    const status = err.response?.status || 500
    const apiError = err.response?.data
    const message = apiError?.message || apiError?.error || 'SERP request failed'
    logEvent({ endpoint: '/api/serp', query: q, status, error: message })
    res.status(status).json({
      error: message,
      status,
      reason: apiError?.code || null,
    })
  }
})

app.get('/api/preview', rateLimit('/api/preview'), async (req, res) => {
  const url = sanitizeUrl(req.query.url)
  if (!url) return res.status(400).json({ error: 'Invalid URL' })

  try {
    const response = await requestWithRetry(async () => {
      const resp = await axios.get(url, {
        headers: { 'User-Agent': 'WebscraperPresentation/1.0' },
        timeout: 15000,
        validateStatus: () => true,
      })
      if ([429, 500, 502, 503, 504].includes(resp.status)) {
        const err = new Error('Retryable status')
        err.response = resp
        throw err
      }
      return resp
    })

    const status = response.status
    const html = response.data || ''
    const blockedByStatus = status === 403 || status === 429
    const captcha = detectCaptcha(html)

    if (status >= 400) {
      logEvent({ endpoint: '/api/preview', url, status, error: 'Request failed' })
      return res.json({
        status,
        blocked: blockedByStatus,
        reason: blockedByStatus ? 'Blocked by status code' : 'Request failed',
      })
    }

    const $ = cheerio.load(html)
    const title = $('title').first().text().trim()
    const description = $('meta[name="description"]').attr('content')?.trim() || ''
    const h1 = $('h1').first().text().trim()

    res.json({
      status,
      blocked: blockedByStatus || captcha,
      reason: captcha ? 'Captcha detected' : null,
      title,
      description,
      h1,
      url,
    })
    logEvent({
      endpoint: '/api/preview',
      url,
      status,
      resultCount: 1,
      error: blockedByStatus || captcha ? 'Blocked or captcha' : null,
    })
  } catch (err) {
    logEvent({ endpoint: '/api/preview', url, status: 500, error: 'Preview failed' })
    res.status(500).json({ error: 'Preview failed (blocked, timeout, or invalid HTML)' })
  }
})

app.get('/api/playwright', rateLimit('/api/playwright'), async (req, res) => {
  const url = sanitizeUrl(req.query.url)
  if (!url) return res.status(400).json({ error: 'Invalid URL' })

  let browser
  try {
    browser = await chromium.launch({ headless: true })
    const page = await browser.newPage({
      userAgent: 'WebscraperPresentation/1.0',
      viewport: { width: 1280, height: 720 },
    })
    page.setDefaultTimeout(10000)

    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const before = await page.screenshot({ fullPage: true, type: 'png' })

    const clickedSelector = await clickConsentIfPresent(page)
    if (clickedSelector) {
      await page.waitForTimeout(800)
    }
    const after = await page.screenshot({ fullPage: true, type: 'png' })

    const title = await page.title()
    const h1 = await page.locator('h1').first().textContent().catch(() => '')
    const html = await page.content()
    const captcha = detectCaptcha(html)

    logEvent({
      endpoint: '/api/playwright',
      url,
      status: 200,
      resultCount: 1,
      error: captcha ? 'Captcha detected' : null,
    })

    const consentClicked = Boolean(clickedSelector)
    const logFilePath = writePlaywrightLog({
      timestamp: getLocalTimestamp(),
      timestampUtc: new Date().toISOString(),
      url,
      status: 200,
      title: title || '',
      h1: (h1 || '').trim(),
      clickedSelector,
      consentClicked,
      blocked: captcha,
      reason: captcha ? 'Captcha detected' : null,
      note: 'Respect robots.txt and ToS.',
    })

    res.json({
      url,
      status: 200,
      title: title || '',
      h1: (h1 || '').trim(),
      clickedSelector,
      consentClicked,
      blocked: captcha,
      reason: captcha ? 'Captcha detected' : null,
      logFile: logFilePath,
      before: before.toString('base64'),
      after: after.toString('base64'),
    })
  } catch (err) {
    logEvent({ endpoint: '/api/playwright', url, status: 500, error: 'Playwright failed' })
    const logFilePath = writePlaywrightLog({
      timestamp: getLocalTimestamp(),
      timestampUtc: new Date().toISOString(),
      url,
      status: 500,
      error: 'Playwright failed (blocked or browser not installed)',
    })
    res.status(500).json({
      error: 'Playwright failed (blocked or browser not installed)',
      logFile: logFilePath,
    })
  } finally {
    if (browser) await browser.close()
  }
})

app.get('/api/playwright-html', rateLimit('/api/playwright-html'), async (req, res) => {
  const url = sanitizeUrl(req.query.url)
  if (!url) return res.status(400).json({ error: 'Invalid URL' })

  let browser
  try {
    browser = await chromium.launch({ headless: true })
    const page = await browser.newPage({
      userAgent: 'WebscraperPresentation/1.0',
      viewport: { width: 1280, height: 720 },
    })
    page.setDefaultTimeout(10000)

    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const clickedSelector = await clickConsentIfPresent(page)
    if (clickedSelector) {
      await page.waitForTimeout(800)
    }

    const title = await page.title()
    const h1 = await page.locator('h1').first().textContent().catch(() => '')
    const html = await page.content()
    const captcha = detectCaptcha(html)

    const maxLength = 20000
    const truncated = html.length > maxLength
    const snippet = truncated ? html.slice(0, maxLength) : html

    const consentClicked = Boolean(clickedSelector)

    logEvent({
      endpoint: '/api/playwright-html',
      url,
      status: 200,
      resultCount: 1,
      error: captcha ? 'Captcha detected' : null,
    })

    res.json({
      url,
      status: 200,
      title: title || '',
      h1: (h1 || '').trim(),
      clickedSelector,
      consentClicked,
      blocked: captcha,
      reason: captcha ? 'Captcha detected' : null,
      html: snippet,
      truncated,
      totalLength: html.length,
      note: 'Respect robots.txt and ToS.',
    })
  } catch (err) {
    logEvent({
      endpoint: '/api/playwright-html',
      url,
      status: 500,
      error: 'Playwright HTML failed',
    })
    res.status(500).json({ error: 'Playwright HTML failed (blocked or browser not installed)' })
  } finally {
    if (browser) await browser.close()
  }
})

app.get('/api/find-fields', rateLimit('/api/find-fields'), async (req, res) => {
  const url = sanitizeUrl(req.query.url)
  if (!url) return res.status(400).json({ error: 'Invalid URL' })

  const rawTerms = (req.query.terms || '').toString()
  const terms = Array.from(
    new Set(
      rawTerms
        .split(',')
        .map((term) => term.trim())
        .filter(Boolean)
    )
  ).slice(0, 20)

  if (!terms.length) {
    return res.status(400).json({ error: 'Missing terms' })
  }

  try {
    const response = await requestWithRetry(async () => {
      const resp = await axios.get(url, {
        headers: { 'User-Agent': 'WebscraperPresentation/1.0' },
        timeout: 15000,
        validateStatus: () => true,
      })
      if ([429, 500, 502, 503, 504].includes(resp.status)) {
        const err = new Error('Retryable status')
        err.response = resp
        throw err
      }
      return resp
    })

    const status = response.status
    const html = response.data || ''
    const blockedByStatus = status === 403 || status === 429
    const captcha = detectCaptcha(html)

    if (status >= 400) {
      logEvent({
        endpoint: '/api/find-fields',
        query: terms.join(','),
        url,
        status,
        error: blockedByStatus ? 'Blocked by status code' : 'Request failed',
      })
      return res.status(status).json({
        error: 'Request failed',
        status,
        blocked: blockedByStatus || captcha,
        reason: blockedByStatus ? 'Blocked by status code' : 'Request failed',
      })
    }

    const $ = cheerio.load(html)
    const title = normalizeText($('title').first().text())
    const description = normalizeText($('meta[name="description"]').attr('content') || '')
    const h1 = normalizeText($('h1').first().text())
    const h2 = $('h2')
      .map((_, el) => normalizeText($(el).text()))
      .get()
      .filter(Boolean)
      .slice(0, 6)
      .join(' | ')
    const bodyText = normalizeText($('body').text())

    const results = terms.map((term) => {
      const sources = []
      const termLower = term.toLowerCase()
      if (title.toLowerCase().includes(termLower)) sources.push('title')
      if (description.toLowerCase().includes(termLower)) sources.push('description')
      if (h1.toLowerCase().includes(termLower)) sources.push('h1')
      if (h2.toLowerCase().includes(termLower)) sources.push('h2')
      if (bodyText.toLowerCase().includes(termLower)) sources.push('body')

      const regex = new RegExp(escapeRegExp(term), 'gi')
      const count = (bodyText.match(regex) || []).length
      const snippet =
        buildSnippet(bodyText, term) ||
        buildSnippet(`${title} ${description} ${h1} ${h2}`, term)

      return {
        term,
        found: sources.length > 0,
        count,
        sources,
        snippet,
      }
    })

    const foundCount = results.filter((item) => item.found).length

    logEvent({
      endpoint: '/api/find-fields',
      query: terms.join(','),
      url,
      status: 200,
      resultCount: results.length,
      error: captcha ? 'Captcha detected' : null,
    })

    res.json({
      url,
      status,
      blocked: blockedByStatus || captcha,
      reason: captcha ? 'Captcha detected' : null,
      summary: {
        total: results.length,
        found: foundCount,
      },
      results,
      note: 'Respect robots.txt and ToS.',
    })
  } catch (err) {
    logEvent({
      endpoint: '/api/find-fields',
      query: terms.join(','),
      url,
      status: 500,
      error: 'Find-fields failed',
    })
    res.status(500).json({ error: 'Find-fields failed (blocked, timeout, or invalid HTML)' })
  }
})

app.get('/api/scrape-page', rateLimit('/api/scrape-page'), async (req, res) => {
  const url = sanitizeUrl(req.query.url)
  if (!url) return res.status(400).json({ error: 'Invalid URL' })
  const createLog = req.query.log === '1'

  try {
    const response = await requestWithRetry(async () => {
      const resp = await axios.get(url, {
        headers: { 'User-Agent': 'WebscraperPresentation/1.0' },
        timeout: 15000,
        validateStatus: () => true,
      })
      if ([429, 500, 502, 503, 504].includes(resp.status)) {
        const err = new Error('Retryable status')
        err.response = resp
        throw err
      }
      return resp
    })
    const status = response.status
    const html = response.data || ''
    const blockedByStatus = status === 403 || status === 429
    const captcha = detectCaptcha(html)

    if (status >= 400) {
      logEvent({
        endpoint: '/api/scrape-page',
        url,
        status,
        error: blockedByStatus ? 'Blocked by status code' : 'Request failed',
      })
      if (createLog) {
        const logFilePath = writePageScrapeLog({
          timestamp: getLocalTimestamp(),
          timestampUtc: new Date().toISOString(),
          url,
          status,
          blocked: blockedByStatus,
          reason: blockedByStatus ? 'Blocked by status code' : 'Request failed',
        })
        return res.status(status).json({
          error: 'Request failed',
          status,
          blocked: blockedByStatus,
          reason: blockedByStatus ? 'Blocked by status code' : 'Request failed',
          logFile: logFilePath,
        })
      }
      return res.status(status).json({
        error: 'Request failed',
        status,
        blocked: blockedByStatus,
        reason: blockedByStatus ? 'Blocked by status code' : 'Request failed',
      })
    }
    const $ = cheerio.load(html)
    const title = $('title').first().text().trim()
    const description = $('meta[name="description"]').attr('content')?.trim() || ''
    const h1 = $('h1')
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean)
      .slice(0, 5)
    const links = $('a[href]')
      .map((_, el) => $(el).attr('href'))
      .get()
      .filter(Boolean)
      .slice(0, 5)
    logEvent({
      endpoint: '/api/scrape-page',
      url,
      status: 200,
      resultCount: links.length,
      error: captcha ? 'Captcha detected' : null,
    })
    const payload = {
      status,
      title,
      description,
      h1,
      links,
      blocked: blockedByStatus || captcha,
      reason: captcha ? 'Captcha detected' : null,
      note: 'Respect robots.txt and ToS.',
    }
    if (createLog) {
      const logFilePath = writePageScrapeLog({
        timestamp: getLocalTimestamp(),
        timestampUtc: new Date().toISOString(),
        url,
        ...payload,
      })
      payload.logFile = logFilePath
    }
    res.json(payload)
  } catch (err) {
    logEvent({ endpoint: '/api/scrape-page', url, status: 500, error: 'Scrape failed' })
    if (createLog) {
      const logFilePath = writePageScrapeLog({
        timestamp: getLocalTimestamp(),
        timestampUtc: new Date().toISOString(),
        url,
        status: 500,
        error: 'Scrape failed (blocked, timeout, or invalid HTML)',
      })
      return res.status(500).json({
        error: 'Scrape failed (blocked, timeout, or invalid HTML)',
        logFile: logFilePath,
      })
    }
    res.status(500).json({ error: 'Scrape failed (blocked, timeout, or invalid HTML)' })
  }
})

app.get('/api/globus-search', rateLimit('/api/globus-search'), async (req, res) => {
  const query = (req.query.query || '').toString().trim()
  if (!query) return res.status(400).json({ error: 'Missing query' })

  const template = process.env.GLOBUS_SEARCH_URL || 'https://www.globus.de/search/?q={query}'
  const searchUrl = template.replace('{query}', encodeURIComponent(query))

  try {
    const response = await requestWithRetry(() =>
      axios.get(searchUrl, {
        headers: { 'User-Agent': 'WebscraperPresentation/1.0' },
        timeout: 15000,
      })
    )
    const $ = cheerio.load(response.data)
    const items = $('a[href]')
      .map((_, el) => {
        const href = $(el).attr('href')
        if (!href) return null
        if (!href.includes('produkt') && !href.includes('product')) return null
        const title = $(el).text().trim() || href
        const url = href.startsWith('http') ? href : `https://www.globus.de${href}`
        return { title, url }
      })
      .get()
      .filter(Boolean)
      .slice(0, 6)

    logEvent({ endpoint: '/api/globus-search', query, status: 200, resultCount: items.length })
    res.json({ items, searchUrl })
  } catch (err) {
    logEvent({ endpoint: '/api/globus-search', query, status: 500, error: 'Search scrape failed' })
    res.status(500).json({ error: 'Search scrape failed (blocked or structure changed)' })
  }
})

app.get('/api/globus-product', rateLimit('/api/globus-product'), async (req, res) => {
  const url = sanitizeUrl(req.query.url)
  if (!url) return res.status(400).json({ error: 'Invalid URL' })

  try {
    const response = await requestWithRetry(() =>
      axios.get(url, {
        headers: { 'User-Agent': 'WebscraperPresentation/1.0' },
        timeout: 15000,
      })
    )
    const $ = cheerio.load(response.data)
    const title =
      $('h1').first().text().trim() ||
      $('title').first().text().trim()
    const price =
      $('[class*="price"]').first().text().trim() ||
      $('[data-testid*="price"]').first().text().trim()
    const description =
      $('meta[name="description"]').attr('content') ||
      $('p').first().text().trim()
    logEvent({ endpoint: '/api/globus-product', url, status: 200, resultCount: 1 })
    res.json({ title, price, description, url })
  } catch (err) {
    logEvent({ endpoint: '/api/globus-product', url, status: 500, error: 'Product scrape failed' })
    res.status(500).json({ error: 'Product scrape failed (blocked or structure changed)' })
  }
})

app.get('/api/logs', (req, res) => {
  res.json({ logFile, entries: logEntries })
})

app.listen(port, () => {
  console.log(`Scraper service running on http://localhost:${port}`)
})
