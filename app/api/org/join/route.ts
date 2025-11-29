import { getSessionUser } from "@/lib/auth"
import { PrismaClient } from "@prisma/client"
import { z } from "zod"

const prisma = new PrismaClient()


const joinOrgSchema = z.object({
  slug: z.string().min(1, "Organization slug is required"),
})

// POST /api/org/join
export async function POST(request: Request) {
  try {
    const user = await getSessionUser(request)
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 })
    }

    const data = joinOrgSchema.parse(await request.json())

    // Find organization by slug
    const org = await prisma.organization.findUnique({
      where: { slug: data.slug },
    })

    if (!org) {
      return Response.json({ error: "Organization not found" }, { status: 404 })
    }

    // Check if already a member
    const existingMember = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: org.id,
          userId: user.id,
        },
      },
    })

    if (existingMember) {
      return Response.json({ error: "You are already a member of this organization" }, { status: 400 })
    }

    // Add user as member
    const member = await prisma.organizationMember.create({
      data: {
        organizationId: org.id,
        userId: user.id,
        role: "member",
      },
    })

    return Response.json({ organization: org, member })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("POST /api/org/join error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}
