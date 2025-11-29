import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { organization } from "better-auth/plugins"
import { PrismaClient } from "@prisma/client"
import { headers } from "next/headers"
import type { NextRequest } from "next/server"
import nodemailer from "nodemailer"

const prisma = new PrismaClient()


export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
  },
  plugins: [
    organization({
      async sendInvitationEmail(data) {
        const to = data.email
        const organizationName = data.organization.name
        const invitationLink = `${process.env.BETTER_AUTH_URL || "http://localhost:3000"}/auth/invite/${data.invitation.id}`

        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 587,
          secure: process.env.SMTP_SECURE === "true",
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        })

        const subject = `You have been invited to join ${organizationName}`
        const text = `Hi,

You have been invited to join the organization "${organizationName}".

Click the link below to accept the invitation:
${invitationLink}

If you did not expect this email, you can safely ignore it.

Thanks.\n`

        await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to,
          subject,
          text,
        })
      },
    }),
  ],

  session: {
    expirationTime: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // Update age: 24 hours
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes
    },
  },
  callbacks: {
    async authorized(request: NextRequest) {
      const pathname = new URL(request.url).pathname

      // Public routes
      if (pathname.startsWith("/auth") || pathname.startsWith("/api/auth") || pathname === "/") {
        return true
      }

      // Protected routes - check for valid session
      const headersList = await headers()
      const cookieHeader = headersList.get("cookie")

      if (!cookieHeader) {
        console.log("No cookies header")
        return false
      }

      return true
    },
  },
})

export async function getSessionUser(request: Request) {
  const headersList = await headers()
  const cookieHeader = headersList.get("cookie")

  if (!cookieHeader) {
    return null
  }

  const sessionToken = cookieHeader
    .split("; ")
    .find((c) => c.startsWith("better-auth.session_token="))
    ?.split("=")[1]

  if (!sessionToken) {
    return null
  }

     const session = await auth.api.getSession({ headers: request.headers })


  return session?.user || null
}
export type Session = typeof auth.$Infer.Session
