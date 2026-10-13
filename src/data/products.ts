/**
 * DEPRECATED — REMOVED.
 *
 * All hard-coded product, category and demo data previously in this file has
 * been deleted. Every product, category, collection, price, stock level and
 * image now comes from the live KIEN Sports API:
 *
 *   GET /api/v1/products
 *   GET /api/v1/products/:slug
 *   GET /api/v1/categories
 *   GET /api/v1/collections
 *   GET /api/v1/search
 *
 * See src/services/api.ts for the typed API client and src/hooks/useApi.ts
 * for the data hooks used by pages and components.
 *
 * Do NOT re-add mock products, fake prices or demo inventory here. If the API
 * returns an empty catalog, show the empty state — never fabricate data.
 *
 * This file can be deleted entirely (git rm) once no references remain.
 */
export {};
