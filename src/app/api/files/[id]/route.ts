import { NextResponse } from "next/server";
import { getSession } from "@/auth";
import {
  createDownloadUrl,
  createPublicArticleImageUrl
} from "@/modules/storage/server/storage.service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();
    const url = session
      ? await createDownloadUrl(session.user.id, id)
      : await createPublicArticleImageUrl(id);
    return NextResponse.redirect(url, 307);
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
