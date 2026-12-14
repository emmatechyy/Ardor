import { NextRequest, NextResponse } from "next/server";
import { requireUser, parseBody, handleRouteError } from "@/lib/auth/guards";
import { opportunityInput } from "@/lib/validation";
import { prisma } from "@/lib/prisma";
import { uniqueSlug } from "@/lib/utils";
import { audit } from "@/lib/audit";
import { searchOpportunities } from "@/services/discovery";

/** GET: search opportunities (public discovery). */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get("q") ?? undefined;
    const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1);
    const result = await searchOpportunities(
      {
        q,
        type: sp.get("type") ?? undefined,
        industry: sp.get("industry") ?? undefined,
        ecosystem: sp.get("ecosystem") ?? undefined,
        category: sp.get("category") ?? undefined,
        status: sp.get("status") ?? undefined,
      },
      page,
    );
    return NextResponse.json(result);
  } catch (e) {
    return handleRouteError(e);
  }
}

/** POST: manually submit an opportunity (must include source provenance). */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const input = await parseBody(req, opportunityInput);

    let source = await prisma.source.findFirst({
      where: { url: input.sourceUrl },
    });
    if (!source) {
      const host = new URL(input.sourceUrl).hostname.replace(/^www\./, "");
      source = await prisma.source.upsert({
        where: { name: host },
        create: { name: host, url: input.sourceUrl, kind: "manual" },
        update: {},
      });
    }

    const opp = await prisma.opportunity.create({
      data: {
        slug: uniqueSlug(input.title),
        title: input.title,
        organizer: input.organizer,
        description: input.description,
        type: input.type,
        eligibility: input.eligibility || null,
        industries: input.industries,
        technologies: input.technologies,
        deadline: input.deadline ? new Date(input.deadline) : null,
        applicationStatus: input.applicationStatus,
        applyUrl: input.applyUrl || null,
        sourceId: source.id,
        dataOrigin: "USER_SUBMITTED",
        freshness: "UNVERIFIED",
        verification: "UNVERIFIED",
        sourceUrl: input.sourceUrl,
        sourceRetrievedAt: new Date(),
        lastCheckedAt: new Date(),
        categories: { create: input.categories.map((category) => ({ category })) },
        ecosystems: {
          create: input.ecosystems.length
            ? await Promise.all(
                input.ecosystems.map(async (name) => {
                  const eco =
                    (await prisma.ecosystem.findFirst({ where: { name: { equals: name, mode: "insensitive" } } })) ??
                    (await prisma.ecosystem.create({ data: { name, slug: uniqueSlug(name), kind: "technology" } }));
                  return { ecosystemId: eco.id };
                }),
              )
            : [],
        },
      },
    });
    await audit({ userId: user.id, action: "opportunity.submit", entityType: "opportunity", entityId: opp.id, metadata: { title: input.title } });
    return NextResponse.json({ opportunity: opp }, { status: 201 });
  } catch (e) {
    return handleRouteError(e);
  }
}
