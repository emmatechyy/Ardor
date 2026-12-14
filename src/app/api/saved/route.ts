import { NextRequest, NextResponse } from "next/server";
import { requireUser, handleRouteError, parseBody, HttpError } from "@/lib/auth/guards";
import { saveItemInput } from "@/lib/validation";
import { saveItem, unsaveItem, isSaved, listSaved } from "@/services/saved";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    return NextResponse.json({ items: await listSaved(user.id) });
  } catch (e) {
    return handleRouteError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const limited = rateLimit(`save:${user.id}`, 60, 60_000);
    if (limited !== null) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    const input = await parseBody(req, saveItemInput);
    const item = await saveItem(user.id, input.itemType, input.refId, input.note || undefined);
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    return handleRouteError(e);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const sp = req.nextUrl.searchParams;
    const itemType = sp.get("itemType");
    const refId = sp.get("refId");
    if (!itemType || !refId) throw new HttpError(400, "itemType and refId are required.");
    await unsaveItem(user.id, itemType, refId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleRouteError(e);
  }
}

/** HEAD-style check via GET params: ?check=itemType:refId */
export async function PUT(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const body = (await req.json()) as { itemType?: string; refId?: string };
    if (!body.itemType || !body.refId) throw new HttpError(400, "itemType and refId required.");
    const saved = await isSaved(user.id, body.itemType, body.refId);
    return NextResponse.json({ saved });
  } catch (e) {
    return handleRouteError(e);
  }
}
