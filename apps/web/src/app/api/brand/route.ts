import { NextResponse } from "next/server";
import { auth } from "@/auth/server";
import { d1Query } from "@/lib/d1";
import { randomUUID } from "crypto";

const ENSURE_TABLE = `
CREATE TABLE IF NOT EXISTS brand_assets (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  r2_key TEXT NOT NULL,
  url TEXT NOT NULL,
  width INTEGER,
  height INTEGER,
  duration_seconds REAL,
  created_at TEXT NOT NULL
)`;

export interface BrandAsset {
	id: string;
	user_id: string;
	name: string;
	type: string;
	mime_type: string;
	size_bytes: number;
	r2_key: string;
	url: string;
	width: number | null;
	height: number | null;
	duration_seconds: number | null;
	created_at: string;
}

export async function GET(request: Request) {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		await d1Query(ENSURE_TABLE);
		const assets = await d1Query<BrandAsset>(
			"SELECT * FROM brand_assets WHERE user_id = ? ORDER BY created_at DESC",
			[session.user.id],
		);
		return NextResponse.json({ assets });
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		console.error("[brand GET]", msg);
		return NextResponse.json({ error: msg }, { status: 500 });
	}
}

export async function POST(request: Request) {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		await d1Query(ENSURE_TABLE);
		const body = (await request.json()) as Omit<BrandAsset, "id" | "user_id" | "created_at">;
		const id = randomUUID();
		const now = new Date().toISOString();

		await d1Query(
			`INSERT INTO brand_assets (id, user_id, name, type, mime_type, size_bytes, r2_key, url, width, height, duration_seconds, created_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			[
				id,
				session.user.id,
				body.name,
				body.type,
				body.mime_type,
				body.size_bytes,
				body.r2_key,
				body.url,
				body.width ?? null,
				body.height ?? null,
				body.duration_seconds ?? null,
				now,
			],
		);

		return NextResponse.json({ id });
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		console.error("[brand POST]", msg);
		return NextResponse.json({ error: msg }, { status: 500 });
	}
}
