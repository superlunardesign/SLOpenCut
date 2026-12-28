import { NextResponse } from "next/server";
import { auth } from "@/auth/server";
import { db } from "@/db";
import { cloudProjects } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import type { SerializedProject } from "@/services/storage/types";

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const rows = await db
		.select()
		.from(cloudProjects)
		.where(and(eq(cloudProjects.id, id), eq(cloudProjects.userId, session.user.id)))
		.limit(1);

	if (!rows[0]) {
		return NextResponse.json({ error: "Not found" }, { status: 404 });
	}

	const project = JSON.parse(rows[0].data) as SerializedProject;
	return NextResponse.json({ project });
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

	const body = (await request.json()) as SerializedProject;

	await db
		.insert(cloudProjects)
		.values({
			id,
			userId: session.user.id,
			name: body.metadata.name,
			thumbnail: body.metadata.thumbnail ?? null,
			duration: body.metadata.duration ?? 0,
			data: JSON.stringify(body),
			createdAt: new Date(body.metadata.createdAt),
			updatedAt: new Date(body.metadata.updatedAt),
		})
		.onConflictDoUpdate({
			target: cloudProjects.id,
			set: {
				name: body.metadata.name,
				thumbnail: body.metadata.thumbnail ?? null,
				duration: body.metadata.duration ?? 0,
				data: JSON.stringify(body),
				updatedAt: new Date(body.metadata.updatedAt),
			},
		});

	return NextResponse.json({ ok: true });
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

	await db
		.delete(cloudProjects)
		.where(and(eq(cloudProjects.id, id), eq(cloudProjects.userId, session.user.id)));

	return NextResponse.json({ ok: true });
}
