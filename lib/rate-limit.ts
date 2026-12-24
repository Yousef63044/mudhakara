import { ApiError } from './http';

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

// Single-instance, in-memory limiter. Enough to blunt credential stuffing on a
// small deployment; a multi-instance setup would move this to Redis.
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, bucket] of buckets) if (bucket.resetAt < now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    throw new ApiError(429, 'محاولات كثيرة في وقت قصير. انتظر دقيقة ثم حاول مرة أخرى.');
  }
}

export function clientKey(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for');
  return (forwarded ? forwarded.split(',')[0].trim() : request.headers.get('x-real-ip')) || 'local';
}
