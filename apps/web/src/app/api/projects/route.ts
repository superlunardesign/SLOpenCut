import { NextResponse } from "next/server";
import { auth } from "@/auth/server";
import { db } from "@/db";
import { cloudProjects } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(request: Request) {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const projects = await db
		.select({
			id: cloudProjects.id,
			name: cloudProjects.name,
			thumbnail: cloudProjects.thumbnail,
			duration: cloudProjects.duration,
			createdAt: cloudProjects.createdAt,
			updatedAt: cloudProjects.updatedAt,
		})
		.from(cloudProjects)
		.where(eq(cloudProjects.userId, session.user.id))
		.orderBy(desc(cloudProjects.updatedAt));

	return NextResponse.json({ projects });
}
