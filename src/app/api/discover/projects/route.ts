import { NextRequest, NextResponse } from "next/server";
import { searchProjects } from "@/services/discovery";
import { handleRouteError } from "@/lib/auth/guards";

/** Public project directory search. Only public projects are returned. */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1);
    const result = await searchProjects(
      {
        q: sp.get("q") ?? undefined,
        industry: sp.get("industry") ?? undefined,
        stage: sp.get("stage") ?? undefined,
        ecosystem: sp.get("ecosystem") ?? undefined,
        category: sp.get("category") ?? undefined,
        technology: sp.get("technology") ?? undefined,
        launchStatus: sp.get("launchStatus") ?? undefined,
      },
      page,
    );
    return NextResponse.json(result);
  } catch (e) {
    return handleRouteError(e);
  }
}
