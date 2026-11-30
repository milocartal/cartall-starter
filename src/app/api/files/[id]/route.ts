import { NextResponse } from "next/server";
import { getSession } from "@/auth";
import { createDownloadUrl } from "@/modules/storage/server/storage.service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });
  try {
    const { id } = await params;
    const url = await createDownloadUrl(session.user.id, id);
    return NextResponse.redirect(url, 307);
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
