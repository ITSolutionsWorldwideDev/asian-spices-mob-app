import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { webAuthOptions } from "@/core/auth";
import { getUserReviews } from "@/lib/dbactions/accountReviews";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(webAuthOptions);
    const requesterId =
      session?.user?.id ||
      req.headers.get("x-customer-id") ||
      req.nextUrl.searchParams.get("customerId");

    if (!requesterId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "50");

    const { reviews, total } = await getUserReviews(requesterId, page, limit);

    return NextResponse.json({
      success: true,
      reviews,
      total,
    });
  } catch (error) {
    console.error("ACCOUNT REVIEWS GET ERROR:", error);
    return NextResponse.json(
      {
        success: false,
        reviews: [],
        total: 0,
        error: error instanceof Error ? error.message : "Failed to fetch reviews",
      },
      { status: 500 },
    );
  }
}
