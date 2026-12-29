import { NextResponse } from "next/server";
import { auth } from "@/auth/server";
import { d1Query } from "@/lib/d1";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client, R2_BUCKET } from "@/lib/r2";

export async function DELETE(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const rows = await d1Query<{ r2_key: string }>(
			"SELECT r2_key FROM brand_assets WHERE id = ? AND user_id = ? LIMIT 1",
			[id, session.user.id],
		);

		if (!rows[0]) {
			return NextResponse.json({ error: "Not found" }, { status: 404 });
		}

		// Delete from R2
		try {
			const client = getR2Client();
			await client.send(
				new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: rows[0].r2_key }),
			);
		} catch (r2err) {
			console.error("[brand DELETE] R2 delete failed", r2err);
		}

		await d1Query(
			"DELETE FROM brand_assets WHERE id = ? AND user_id = ?",
			[id, session.user.id],
		);

		return NextResponse.json({ ok: true });
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		console.error("[brand/:id DELETE]", msg);
		return NextResponse.json({ error: msg }, { status: 500 });
	}
}
