import { pool } from "@/core/db";

export type UserReviewRecord = {
  id: string;
  type: "product" | "recipe";
  product_id: string | null;
  recipe_id: string | null;
  rating: number;
  title: string | null;
  comment: string | null;
  status: string;
  created_at: string;
  item_name: string | null;
  item_slug: string | null;
  item_image: string | null;
};

type CustomerIdentity = {
  userId: string | null;
  customerId: string | null;
  email: string | null;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeUuid(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed || !UUID_REGEX.test(trimmed)) return null;
  return trimmed;
}

/** Resolves a requester's user ID, store customer ID, and email. */
export async function resolveCustomerIdentity(
  requesterId?: string | null,
): Promise<CustomerIdentity> {
  const id = normalizeUuid(requesterId);
  if (!id) {
    return { userId: null, customerId: null, email: null };
  }

  const { rows } = await pool.query<{
    user_id: string | null;
    customer_id: string | null;
    email: string | null;
  }>(
    `SELECT
       u.id AS user_id,
       c.id AS customer_id,
       COALESCE(NULLIF(TRIM(u.email), ''), NULLIF(TRIM(c.email), '')) AS email
     FROM users u
     LEFT JOIN store_customers c ON c.user_id = u.id
     WHERE u.id = $1 OR c.id = $1
     LIMIT 1`,
    [id],
  );

  if (rows[0]) {
    return {
      userId: rows[0].user_id ?? id,
      customerId: rows[0].customer_id,
      email: rows[0].email ?? null,
    };
  }

  const customerOnly = await pool.query<{
    customer_id: string;
    user_id: string | null;
    email: string | null;
  }>(
    `SELECT id AS customer_id, user_id, NULLIF(TRIM(email), '') AS email
     FROM store_customers
     WHERE id = $1
     LIMIT 1`,
    [id],
  );

  if (customerOnly.rows[0]) {
    return {
      userId: customerOnly.rows[0].user_id,
      customerId: customerOnly.rows[0].customer_id,
      email: customerOnly.rows[0].email ?? null,
    };
  }

  return { userId: id, customerId: null, email: null };
}

function buildReviewOwnershipWhere(identity: CustomerIdentity): {
  whereSql: string;
  values: unknown[];
} {
  const conditions: string[] = [];
  const values: unknown[] = [];

  const customerIds = Array.from(
    new Set([identity.customerId, identity.userId].filter((v): v is string => Boolean(v))),
  );

  if (customerIds.length > 0) {
    values.push(customerIds);
    conditions.push(`r.customer_id = ANY($${values.length}::uuid[])`);
  }

  if (identity.email) {
    values.push(identity.email.trim().toLowerCase());
    conditions.push(`LOWER(TRIM(COALESCE(r.guest_email, ''))) = $${values.length}`);
  }

  if (conditions.length === 0) {
    return { whereSql: "1 = 0", values: [] };
  }

  return {
    whereSql: `(${conditions.join(" OR ")}) AND (r.product_id IS NOT NULL OR r.recipe_id IS NOT NULL)`,
    values,
  };
}

/** Returns total review count authored by the given user/customer. */
export async function getUserReviewCount(requesterId?: string | null): Promise<number> {
  const identity = await resolveCustomerIdentity(requesterId);
  const { whereSql, values } = buildReviewOwnershipWhere(identity);
  if (whereSql === "1 = 0") return 0;

  const { rows } = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total
     FROM store_product_reviews r
     WHERE ${whereSql}`,
    values,
  );

  return Number(rows[0]?.total ?? 0);
}

/** Returns paginated reviews (product + recipe) authored by the given user/customer. */
export async function getUserReviews(
  requesterId?: string | null,
  page = 1,
  limit = 50,
): Promise<{ reviews: UserReviewRecord[]; total: number }> {
  const identity = await resolveCustomerIdentity(requesterId);
  const { whereSql, values } = buildReviewOwnershipWhere(identity);
  if (whereSql === "1 = 0") {
    return { reviews: [], total: 0 };
  }

  const safeLimit = Math.max(1, Math.min(100, limit));
  const safeOffset = Math.max(0, (Math.max(1, page) - 1) * safeLimit);

  const countQuery = `
    SELECT COUNT(*)::int AS total
    FROM store_product_reviews r
    WHERE ${whereSql}
  `;

  const dataValues = [...values, safeLimit, safeOffset];
  const dataQuery = `
    SELECT
      r.id,
      CASE WHEN r.recipe_id IS NOT NULL AND r.product_id IS NULL THEN 'recipe' ELSE 'product' END AS type,
      r.product_id,
      r.recipe_id,
      r.rating,
      r.title,
      r.comment,
      COALESCE(NULLIF(TRIM(r.status), ''), 'pending') AS status,
      r.created_at,
      COALESCE(p.name, rec.title) AS item_name,
      COALESCE(p.slug, rec.slug) AS item_slug,
      COALESCE(img.file_url, rec.thumbnail_url) AS item_image
    FROM store_product_reviews r
    LEFT JOIN store_products p ON p.id = r.product_id
    LEFT JOIN (
      SELECT DISTINCT ON (pi.product_id)
        pi.product_id,
        md.file_url
      FROM store_product_images pi
      LEFT JOIN media md ON md.media_id = pi.url::int
      ORDER BY pi.product_id, pi.is_primary DESC, pi.id ASC
    ) img ON img.product_id = p.id
    LEFT JOIN recipes rec ON rec.id = r.recipe_id
    WHERE ${whereSql}
    ORDER BY r.created_at DESC NULLS LAST
    LIMIT $${values.length + 1} OFFSET $${values.length + 2}
  `;

  const [countRes, dataRes] = await Promise.all([
    pool.query<{ total: number }>(countQuery, values),
    pool.query<UserReviewRecord>(dataQuery, dataValues),
  ]);

  return {
    reviews: dataRes.rows,
    total: Number(countRes.rows[0]?.total ?? 0),
  };
}
