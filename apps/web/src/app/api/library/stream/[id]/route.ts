import { GetObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { getR2Client, R2_BUCKET } from "@/lib/r2";
import { d1Query } from "@/lib/d1";
import type { LibraryAsset } from "@/app/api/library/assets/route";

export async function GET(
	req: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;

	const assets = await d1Query<LibraryAsset>(
		"SELECT * FROM library_assets WHERE id = ? LIMIT 1",
		[id],
	);
	const asset = assets[0];
	if (!asset) {
		return NextResponse.json({ error: "Not found" }, { status: 404 });
	}

	const rangeHeader = req.headers.get("Range") ?? undefined;

	const client = getR2Client();
	const command = new GetObjectCommand({
		Bucket: R2_BUCKET,
		Key: asset.r2_key,
		...(rangeHeader ? { Range: rangeHeader } : {}),
	});

	const r2Res = await client.send(command);

	const body = r2Res.Body;
	if (!body) {
		return NextResponse.json({ error: "Empty body from R2" }, { status: 502 });
	}

	const contentType = r2Res.ContentType ?? asset.mime_type ?? "application/octet-stream";
	const contentLength = r2Res.ContentLength;
	const contentRange = r2Res.ContentRange;
	const statusCode = rangeHeader && contentRange ? 206 : 200;

	const headers: Record<string, string> = {
		"Content-Type": contentType,
		"Accept-Ranges": "bytes",
		"Cache-Control": "public, max-age=3600",
	};
	if (contentLength != null) headers["Content-Length"] = String(contentLength);
	if (contentRange) headers["Content-Range"] = contentRange;

	const readable = body.transformToWebStream();
	return new Response(readable, { status: statusCode, headers });
}
