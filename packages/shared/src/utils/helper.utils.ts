import slugify from 'slugify';

/**
 * Generate URL-safe slug from string
 */
export function generateSlug(text: string): string {
    return slugify(text, {
        lower: true,
        strict: true,
        trim: true,
    });
}

/**
 * Generate unique slug by appending number if collision
 */
export async function generateUniqueSlug(
    text: string,
    checkExists: (slug: string) => Promise<boolean>,
): Promise<string> {
    let slug = generateSlug(text);
    let counter = 1;

    while (await checkExists(slug)) {
        slug = `${generateSlug(text)}-${counter}`;
        counter++;
    }

    return slug;
}

/**
 * Generate order number: ORD-0001
 */
export function formatOrderNumber(counter: number): string {
    return `ORD-${String(counter).padStart(4, '0')}`;
}

/**
 * Generate receipt number: INV-2024-0001
 */
export function formatReceiptNumber(counter: number, year?: number): string {
    const y = year || new Date().getFullYear();
    return `INV-${y}-${String(counter).padStart(4, '0')}`;
}

/**
 * Pick only specified keys from an object
 */
export function pick<T extends Record<string, unknown>, K extends keyof T>(
    obj: T,
    keys: K[],
): Pick<T, K> {
    const result = {} as Pick<T, K>;
    for (const key of keys) {
        if (key in obj) {
            result[key] = obj[key];
        }
    }
    return result;
}

/**
 * Omit specified keys from an object
 */
export function omit<T extends Record<string, unknown>, K extends keyof T>(
    obj: T,
    keys: K[],
): Omit<T, K> {
    const result = { ...obj };
    for (const key of keys) {
        delete result[key];
    }
    return result as Omit<T, K>;
}

/**
 * Sleep for ms (for testing/retry logic)
 */
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export const RATE_LIMIT_SCRIPT = `
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])

local current = redis.call('INCR', key)

if current == 1 then
  redis.call('EXPIRE', key, window)
end

local ttl = redis.call('TTL', key)

if current > limit then
  return {0, ttl}
end

return {1, ttl}
`;