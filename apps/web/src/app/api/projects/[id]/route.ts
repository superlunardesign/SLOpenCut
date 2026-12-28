import { NextResponse } from "next/server";
import { auth } from "@/auth/server";
import { d1Query } from "@/lib/d1";
import type { SerializedProject } from "@/services/storage/types";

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

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		await ensureTable();
		const rows = await d1Query<{ data: string }>(
			"SELECT data FROM cloud_projects WHERE id = ? AND user_id = ? LIMIT 1",
			[id, session.user.id],
		);

		if (!rows[0]) {
			return NextResponse.json({ error: "Not found" }, { status: 404 });
		}

		const project = JSON.parse(rows[0].data) as SerializedProject;
		return NextResponse.json({ project });
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		console.error("[projects/:id GET]", msg);
		return NextResponse.json({ error: msg }, { status: 500 });
	}
}

export async function PUT(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		await ensureTable();
		const body = (await request.json()) as SerializedProject;
		const now = new Date().toISOString();

		await d1Query(
			`INSERT INTO cloud_projects (id, user_id, name, thumbnail, duration, data, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
			   name = excluded.name,
			   thumbnail = excluded.thumbnail,
			   duration = excluded.duration,
			   data = excluded.data,
			   updated_at = excluded.updated_at`,
			[
				id,
				session.user.id,
				body.metadata.name,
				body.metadata.thumbnail ?? null,
				body.metadata.duration ?? 0,
				JSON.stringify(body),
				body.metadata.createdAt ?? now,
				body.metadata.updatedAt ?? now,
			],
		);

		return NextResponse.json({ ok: true });
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		console.error("[projects/:id PUT]", msg);
		return NextResponse.json({ error: msg }, { status: 500 });
	}
}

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
		await ensureTable();
		await d1Query(
			"DELETE FROM cloud_projects WHERE id = ? AND user_id = ?",
			[id, session.user.id],
		);
		return NextResponse.json({ ok: true });
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		console.error("[projects/:id DELETE]", msg);
		return NextResponse.json({ error: msg }, { status: 500 });
	}
}
