import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { webAuthOptions } from "@/core/auth";
import { resolveCustomerIdentity } from "@/lib/dbactions/accountReviews";
import { testimonials } from "@/lib/dbactions/testimionial";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(webAuthOptions);
    const { email, comment, name, rating, product_id, customer_id } = await req.json();

    if (
      email == undefined ||
      comment == undefined ||
      name == undefined ||
      rating == undefined ||
      product_id == undefined
    ) {
      return NextResponse.json(
        { success: false, message: "All fields are required" },
        { status: 400 },
      );
    }

    const requesterId =
      session?.user?.id ||
      req.headers.get("x-customer-id") ||
      (typeof customer_id === "string" ? customer_id : null);
    const identity = await resolveCustomerIdentity(requesterId);
    const resolvedCustomerId = identity.customerId ?? identity.userId ?? null;

    const result = await testimonials(
      name,
      email,
      comment,
      rating,
      product_id,
      resolvedCustomerId,
    );

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 },
    );
  }
}
