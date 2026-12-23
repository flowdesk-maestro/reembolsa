import type { Env } from './env'
import { listExpiredReceipts, markReceiptDeleted } from './retentionDb'

export type RetentionResult = {
  processed: number
  deleted: number
  failed: number
  errors: string[]
}

export async function runRetentionSweep(env: Env): Promise<RetentionResult> {
  const result: RetentionResult = { processed: 0, deleted: 0, failed: 0, errors: [] }

  const expired = await listExpiredReceipts(env)
  result.processed = expired.length

  for (const receipt of expired) {
    try {
      await env.RECEIPTS_BUCKET.delete(receipt.storage_path)
      await markReceiptDeleted(env, receipt.id)
      result.deleted += 1
    } catch (error) {
      result.failed += 1
      result.errors.push(
        `Comprovante ${receipt.id}: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }

  return result
}
