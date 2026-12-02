import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { PrismaClient } from '@prisma/client'

// V2 Middlewares
import { requireAuth, requireBrandAccess } from './middleware/auth.js'

// V2 Routers
import authRouter from './routes/v2/auth.js'
import brandsRouter from './routes/v2/brands.js'
import connectionsRouter from './routes/v2/connections.js'
import jobsRouter from './routes/v2/jobs.js'
import { brandContentRouter, globalContentRouter } from './routes/v2/content.js'
import { brandPatternsRouter, patternDetailRouter } from './routes/v2/patterns.js'
import strategyRoutes from './routes/v2/strategy.js'
import ideaRoutes from './routes/v2/ideas.js'
import { brandMemoryRouter } from './routes/v2/memory.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const prisma = new PrismaClient()
const app = express()
const PORT = Number(process.env.PORT) || 3001
const isProduction = process.env.NODE_ENV === 'production'
const enableEmbeddedWorker = process.env.ENABLE_EMBEDDED_WORKER === 'true'
const shouldServeFrontend = isProduction || process.env.SERVE_FRONTEND === 'true'

// Hide Express server signature from response headers
app.disable('x-powered-by')

// Trust 1 hop reverse proxy (Render / Cloudflare / Nginx / ngrok) for accurate req.ip and secure cookies
app.set('trust proxy', 1)

// Enterprise HTTP Security Headers (Clickjacking, MIME-Sniffing, HSTS, Referrer, Google OAuth Popup)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
  if (isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }
  next()
})

// Normalize configured origins (strip trailing slashes)
// Normalize configured origins (strip trailing slashes)
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
  process.env.FRONTEND_URL?.replace(/\/$/, ''),
  process.env.RENDER_EXTERNAL_URL?.replace(/\/$/, '')
].filter(Boolean)

const isAllowedOrigin = (origin, req) => {
  if (!origin) return true
  const normalized = origin.replace(/\/$/, '')

  // Always allow strict same-origin requests (localhost:3001, Render HTTPS, or custom domain)
  const host = req.get('host')
  if (host && normalized === `${req.protocol}://${host}`) return true

  if (allowedOrigins.includes(normalized)) return true

  // Allow active tunnels during local development
  if (!isProduction) {
    if (
      normalized.endsWith('.ngrok-free.dev') ||
      normalized.endsWith('.ngrok-free.app') ||
      normalized.endsWith('.ngrok.io')
    ) {
      return true
    }
  }
  return false
}

app.use(cors((req, callback) => {
  const origin = req.header('Origin')
  if (isAllowedOrigin(origin, req)) {
    callback(null, { origin: true, credentials: true })
  } else {
    console.warn(`[Klarix CORS] Blocked request from unauthorized origin: ${origin}`)
    callback(null, { origin: false })
  }
}))

app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true, limit: '2mb' }))
app.use(cookieParser())

let embeddedWorkerHandle = null

// ─── Health Check (Verifies PostgreSQL connectivity for cloud zero-downtime checks) ───
app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.status(200).json({
      status: 'Klarix V2 Engine Operational',
      version: '2.0.0',
      database: 'connected',
      workerMode: embeddedWorkerHandle ? 'embedded' : 'standalone',
      timestamp: new Date().toISOString()
    })
  } catch (err) {
    console.error('[Klarix Health] Database check failed:', err.message)
    res.status(503).json({
      status: 'degraded',
      database: 'unreachable',
      timestamp: new Date().toISOString()
    })
  }
})

// ─── Public V2 Authentication Routes ───
app.use('/api/v2/auth', authRouter)

// ─── Protected V2 Global Routes (Require Valid Session) ───
app.use('/api/v2/brands', requireAuth, brandsRouter)
app.use('/api/v2/patterns', requireAuth, patternDetailRouter)
app.use('/api/v2/content', requireAuth, globalContentRouter)
app.use('/api/v2/ideas', requireAuth, ideaRoutes)

// ─── Protected V2 Brand-Scoped Routes (Require Session + Brand Ownership) ───
app.use('/api/v2/brands/:brandId', requireAuth, requireBrandAccess, connectionsRouter)
app.use('/api/v2/brands/:brandId/jobs', requireAuth, requireBrandAccess, jobsRouter)
app.use('/api/v2/brands/:brandId/content', requireAuth, requireBrandAccess, brandContentRouter)
app.use('/api/v2/brands/:brandId/patterns', requireAuth, requireBrandAccess, brandPatternsRouter)
app.use('/api/v2/brands/:brandId/strategy', requireAuth, requireBrandAccess, strategyRoutes)
app.use('/api/v2/brands/:brandId', requireAuth, requireBrandAccess, ideaRoutes)
app.use('/api/v2/brands/:brandId/memory', requireAuth, requireBrandAccess, brandMemoryRouter)

// ─── 404 Handler for Unknown API Routes ───
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'NOT_FOUND',
    message: 'API endpoint not found'
  })
})

// ─── Single-Origin Production SPA Serving (frontend/dist) ───
const frontendDistDir = path.resolve(__dirname, '../frontend/dist')
const frontendIndexFile = path.join(frontendDistDir, 'index.html')

if (shouldServeFrontend && fs.existsSync(frontendIndexFile)) {
  // Hashed Vite assets can be cached aggressively; HTML stays fresh
  app.use(
    '/assets',
    express.static(path.join(frontendDistDir, 'assets'), {
      maxAge: '1y',
      immutable: true
    })
  )

  app.use(
    express.static(frontendDistDir, {
      index: false,
      maxAge: '1h'
    })
  )

  // Vue Router History Fallback for all non-API GET routes
  app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
    res.setHeader('Cache-Control', 'no-cache')
    res.sendFile(frontendIndexFile)
  })
} else if (shouldServeFrontend) {
  console.warn(`[Klarix] frontend/dist not found at ${frontendDistDir}. Run "npm run build" in frontend first.`)
}

// ─── Global JSON Error Handler (Never Leak HTML Stack Traces) ───
app.use((err, req, res, next) => {
  console.error('[Klarix Unhandled Error]', err?.message || err)
  if (res.headersSent) return next(err)
  res.status(err?.status || 500).json({
    success: false,
    error: err?.code || 'INTERNAL_ERROR',
    message: isProduction ? 'Internal server error' : (err?.message || 'Internal server error')
  })
})

const server = app.listen(PORT, '0.0.0.0', async () => {
  console.log(`\n======================================================`)
  console.log(`🚀 Klarix V2 Engine live on port ${PORT} (${process.env.NODE_ENV || 'development'})`)
  console.log(`🛡️  Zero-Trust Auth & Brand Isolation Middleware Active`)
  if (shouldServeFrontend && fs.existsSync(frontendIndexFile)) {
    console.log(`📦 Serving Single-Origin Vue SPA from ${frontendDistDir}`)
  }
  console.log(`======================================================\n`)

  if (enableEmbeddedWorker) {
    try {
      const { startWorker } = await import('./worker.js')
      embeddedWorkerHandle = startWorker()
      console.log('⚙️  Embedded BullMQ Worker + Outbox Dispatcher Active')
    } catch (err) {
      console.error('❌ Failed to start embedded worker:', err.message)
    }
  }
})

let shuttingDown = false
async function gracefulShutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log(`\n[Klarix] Received ${signal}. Shutting down gracefully...`)

  server.close(async () => {
    try {
      if (embeddedWorkerHandle) {
        await embeddedWorkerHandle.stop()
      }
      await prisma.$disconnect()
    } catch (err) {
      console.error('[Klarix] Shutdown cleanup error:', err.message)
    } finally {
      process.exit(0)
    }
  })

  // Safety exit if an open keep-alive socket stalls shutdown
  setTimeout(() => process.exit(1), 10_000).unref()
}

process.once('SIGTERM', () => gracefulShutdown('SIGTERM'))
process.once('SIGINT', () => gracefulShutdown('SIGINT'))