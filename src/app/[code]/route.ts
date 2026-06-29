import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const link = await prisma.link.findUnique({
    where: { code },
  });

  if (!link) {
    return new Response("Not found", { status: 404 });
  }

  if (link.expiresAt.getTime() <= Date.now()) {
    await prisma.link.delete({ where: { code } }).catch(() => undefined);
    return new Response("Expired", { status: 410 });
  }

  return Response.redirect(link.url, 307);
}
