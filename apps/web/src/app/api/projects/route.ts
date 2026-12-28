import { NextResponse } from "next/server";
import { auth } from "@/auth/server";
import { d1Query } from "@/lib/d1";

async function ensureTable() {
	await d1Query(`
		CREATE TABLE IF NOT EXISTS cloud_projects (
			id TEXT PRIMARY KEY NOT NULL,
			user_id TEXT NOT NULL,
			name TEXT NOT NULL,
			thumbnail TEXT,
			duration INTEGER DEFAULT 0 NOT NULL,
			data TEXT NOT NULL,
			created_at TEXT NOT NULL,
			updated_at TEXT NOT NULL
		)
	`);
}

export async function GET(request: Request) {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		await ensureTable();
		const projects = await d1Query<{
			id: string;
			name: string;
			thumbnail: string | null;
			duration: number;
			created_at: string;
			updated_at: string;
		}>(
			"SELECT id, name, thumbnail, duration, created_at, updated_at FROM cloud_projects WHERE user_id = ? ORDER BY updated_at DESC",
			[session.user.id],
		);

		return NextResponse.json({
			projects: projects.map((p) => ({
				id: p.id,
				name: p.name,
				thumbnail: p.thumbnail,
				duration: p.duration,
				createdAt: p.created_at,
				updatedAt: p.updated_at,
			})),
		});
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		console.error("[projects GET]", msg);
		return NextResponse.json({ error: msg }, { status: 500 });
	}
}
