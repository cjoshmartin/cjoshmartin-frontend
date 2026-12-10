/*
 * Placeholder public Sanity settings for tests that load sanity/env.ts (through sanity/lib/image,
 * for example), which throws when they are missing. Import it before those modules. Nothing reads
 * Sanity with them.
 */
process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ??= 'abc123'
process.env.NEXT_PUBLIC_SANITY_DATASET ??= 'production'
process.env.NEXT_PUBLIC_SANITY_STUDIO_URL ??= 'https://example.sanity.studio'
