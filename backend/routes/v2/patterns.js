import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { requireBrandAccess } from '../../middleware/brandContext.js';
import { createAndEnqueueJob } from '../../jobs/jobService.js';
import { toPublicJob } from '../../lib/publicJob.js';
import {
  getPatternCatalogueVersion,
  getPatternDiscoverySummary,
  getPatternDetail,
  listPatterns
} from '../../services/patternService.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const brandPatternsRouter = express.Router({ mergeParams: true });
const patternDetailRouter = express.Router({ mergeParams: true });

const listQuerySchema = z.object({
  status: z.enum(['ACTIVE', 'SUPERSEDED']).default('ACTIVE'),
  category: z.string().trim().min(1).max(80).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});

const discoverBodySchema = z.object({
  force: z.boolean().default(false)
});

// Helper: Verify that the logged-in user owns or is a member of the pattern's brand
async function getAuthorizedPattern(patternId, userId) {
  if (!patternId || !userId) return null;

  return prisma.pattern.findFirst({
    where: {
      id: patternId,
      brand: {
        OR: [
          { ownerUserId: userId },
          { members: { some: { userId } } }
        ]
      }
    }
  });
}

// GET /api/v2/brands/:brandId/patterns
brandPatternsRouter.get('/', requireBrandAccess, async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  try {
    const [items, activeMemories] = await Promise.all([
      listPatterns(req.brand.id, parsed.data),
      prisma.brandMemoryEntry.findMany({
        where: { brandId: req.brand.id, status: 'ACTIVE' },
        select: { statement: true }
      })
    ]);

    const activeStatements = new Set(activeMemories.map((m) => m.statement));

    // Hydrate true supporting post count and promotion state on every signal card
    const enrichedItems = await Promise.all(
      items.map(async (item) => {
        let evidenceCount =
          item.evidenceCount ??
          item.evidence?.length ??
          item._count?.evidence ??
          item.impact?.sampleSize ??
          null;

        if (!evidenceCount) {
          const detail = await getPatternDetail(item.id, req.user.id).catch(() => null);
          evidenceCount = detail?.evidence?.length ?? detail?.impact?.sampleSize ?? 0;
        }

        return {
          ...item,
          evidenceCount,
          isPromoted: Boolean(item.isPromoted || activeStatements.has(item.claim))
        };
      })
    );

    return res.json({ success: true, data: { items: enrichedItems } });
  } catch (error) {
    console.error('[Patterns Route] List error:', error.name);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR', message: 'Error retrieving patterns' });
  }
});

// POST /api/v2/brands/:brandId/patterns/discover
brandPatternsRouter.post('/discover', requireBrandAccess, async (req, res) => {
  const parsed = discoverBodySchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const idempotencyHeader = req.get('Idempotency-Key');
  if (!idempotencyHeader || idempotencyHeader.length > 200) {
    return res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Idempotency-Key header is required' });
  }

  try {
    const summary = await getPatternDiscoverySummary(req.brand.id);
    if (summary.status === 'INSUFFICIENT_DATA') {
      const sampleSize =
        summary.sampleSize ??
        summary.analyzedCount ??
        summary.analysedCount ??
        summary.qualifiedCount ??
        0;
      const minimumSampleSize =
        summary.minimumSampleSize ??
        summary.requiredCount ??
        summary.minimumRequired ??
        10;

      return res.status(422).json({
        success: false,
        error: 'INSUFFICIENT_DATA',
        message: `Pattern discovery needs at least ${minimumSampleSize} analysed content items with derived interaction metrics.`,
        data: {
          ...summary,
          sampleSize,
          minimumSampleSize
        }
      });
    }

    const catalogueVersion = await getPatternCatalogueVersion(req.brand.id);
    const job = await createAndEnqueueJob({
      brandId: req.brand.id,
      type: 'DISCOVER_PATTERNS',
      idempotencyKey: `patterns:${req.brand.id}:${catalogueVersion}`,
      input: { force: parsed.data.force, catalogueVersion, requestIdempotencyKey: idempotencyHeader }
    });

    return res.status(202).json({ success: true, data: { job: toPublicJob(job) } });
  } catch (error) {
    console.error('[Patterns Route] Discovery error:', error.name);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR', message: 'Error starting pattern discovery' });
  }
});

// GET /api/v2/patterns/:patternId
patternDetailRouter.get('/:patternId', requireAuth, async (req, res) => {
  try {
    const pattern = await getAuthorizedPattern(req.params.patternId, req.user.id);
    if (!pattern) {
      return res.status(404).json({ success: false, error: 'NOT_FOUND', message: 'Pattern not found' });
    }

    const result = await getPatternDetail(pattern.id, req.user.id);
    if (!result || result.evidence.length < 1) {
      return res.status(404).json({ success: false, error: 'NOT_FOUND', message: 'Pattern not found' });
    }

    const existingMemory = await prisma.brandMemoryEntry.findFirst({
      where: { brandId: pattern.brandId, statement: pattern.claim, status: 'ACTIVE' }
    });
    result.isPromoted = !!existingMemory;

    return res.json({ success: true, data: result });
  } catch (error) {
    console.error('[Patterns Route] Detail error:', error.name);
    return res.status(500).json({ success: false, error: 'INTERNAL_ERROR', message: 'Error retrieving pattern' });
  }
});

// POST /api/v2/patterns/:patternId/promote
patternDetailRouter.post('/:patternId/promote', requireAuth, async (req, res) => {
  try {
    const { patternId } = req.params;

    const pattern = await getAuthorizedPattern(patternId, req.user.id);
    if (!pattern) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Pattern not found' }
      });
    }

    const existingMemory = await prisma.brandMemoryEntry.findFirst({
      where: { brandId: pattern.brandId, statement: pattern.claim, status: 'ACTIVE' }
    });

    if (existingMemory) {
      return res.status(200).json({ success: true, data: { memory: existingMemory } });
    }

    const memory = await prisma.brandMemoryEntry.create({
      data: {
        brandId: pattern.brandId,
        domain: 'Content Intelligence',
        statement: pattern.claim,
        status: 'ACTIVE'
      }
    });

    res.status(200).json({ success: true, data: { memory } });
  } catch (error) {
    console.error('[API] Error promoting pattern to memory:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Failed to promote pattern to memory' }
    });
  }
});

export { brandPatternsRouter, patternDetailRouter };