import { pool } from "@/core/db";

export const testimonials = async (
  name: string,
  email: string,
  comment: string,
  rating: number,
  product_id: string,
  customerId?: string | null,
) => {
  try {
    const query = `
      INSERT INTO store_product_reviews (
        product_id,
        customer_id,
        rating,
        comment,
        guest_name,
        guest_email,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'pending')
      RETURNING *;
    `;

    const normalizedEmail = email.trim().toLowerCase();
    const values = [
      product_id,
      customerId ?? null,
      Math.max(1, Math.min(5, Math.round(Number(rating) || 0))),
      comment.trim(),
      name.trim() || normalizedEmail || "Anonymous",
      normalizedEmail || null,
    ];

    const result = await pool.query(query, values);

    return { success: true, data: result.rows[0] };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
};
