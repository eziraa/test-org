"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { LogOut } from "lucide-react"

interface Organization {
  id: string
  name: string
  slug: string
  role: string
}

export default function WorkspacePage() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const { toast } = useToast()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false)
  const [newOrgName, setNewOrgName] = useState("")
  const [joinOrgSlug, setJoinOrgSlug] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isJoining, setIsJoining] = useState(false)

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/auth/signin")
    } else if (session) {
      fetchOrganizations()
    }
  }, [session, isPending, router])

  const fetchOrganizations = async () => {
    setIsLoading(true)
    try {
      const response =await fetch("/api/org/list", {
          method: "GET",
          credentials: "include",
        })
      if (response.ok) {
        const data = await response.json()
        setOrganizations(data.organizations)
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch organizations",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching organizations:", error)
      toast({
        title: "Error",
        description: "An error occurred while fetching organizations",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateOrganization = async () => {
    if (!newOrgName.trim()) {
      toast({
        title: "Error",
        description: "Organization name is required",
        variant: "destructive",
      })
      return
    }

    setIsCreating(true)
    try {
      const response = await fetch("/api/org/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newOrgName }),
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()
        const newOrg: Organization = {
          ...data.organization,
          role: "owner",
        }
        setOrganizations([...organizations, newOrg])
        setNewOrgName("")
        setIsCreateDialogOpen(false)
        toast({
          title: "Success",
          description: "Organization created successfully",
        })
        // Optionally navigate to the new organization
        router.push(`/workspace/${data.organization.id}`)
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to create organization")
      }
    } catch (error) {
      console.error("Error creating organization:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create organization",
        variant: "destructive",
      })
    } finally {
      setIsCreating(false)
    }
  }

  const handleJoinOrganization = async () => {
    if (!joinOrgSlug.trim()) {
      toast({
        title: "Error",
        description: "Organization slug is required",
        variant: "destructive",
      })
      return
    }

    setIsJoining(true)
    try {
      const response = await fetch("/api/org/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: joinOrgSlug }),
      })

      if (response.ok) {
        const data = await response.json()
        const newOrg: Organization = {
          ...data.organization,
          role: "member",
        }
        setOrganizations([...organizations, newOrg])
        setJoinOrgSlug("")
        setIsJoinDialogOpen(false)
        toast({
          title: "Success",
          description: "Successfully joined organization",
        })
        // Optionally navigate to the organization
        router.push(`/workspace/${data.organization.id}`)
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to join organization")
      }
    } catch (error) {
      console.error("Error joining organization:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to join organization",
        variant: "destructive",
      })
    } finally {
      setIsJoining(false)
    }
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/sign-out", { method: "POST" })
      router.push("/auth/signin")
    } catch (error) {
      console.error("Error logging out:", error)
      toast({
        title: "Error",
        description: "Failed to sign out",
        variant: "destructive",
      })
    }
  }

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="text-lg font-medium">Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Workspaces</h1>
            <p className="text-muted-foreground mt-2">Manage your organizations and teams</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{session?.user.email}</span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>

        <div className="flex gap-2 mb-8">
          <Button onClick={() => setIsCreateDialogOpen(true)}>Create Organization</Button>
          <Button variant="outline" onClick={() => setIsJoinDialogOpen(true)}>
            Join Organization
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Loading organizations...</div>
          </div>
        ) : organizations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">You don't have any organizations yet</p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>Create Your First Organization</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {organizations.map((org) => (
              <Link key={org.id} href={`/workspace/${org.id}`}>
                <Card className="cursor-pointer hover:shadow-md transition-shadow h-full">
                  <CardHeader>
                    <CardTitle>{org.name}</CardTitle>
                    <CardDescription className="text-xs flex items-center gap-2">
                      <span>{org.slug}</span>
                      <span className="px-2 py-1 rounded bg-blue-50 text-blue-600 text-xs font-medium">
                        {org.role === "owner" ? "Owner" : "Member"}
                      </span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button variant="ghost" className="w-full">
                      Open Workspace
                    </Button>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Create Organization Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Organization</DialogTitle>
            <DialogDescription>Create a new organization to collaborate with your team</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Organization Name</label>
              <Input
                placeholder="My Organization"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                disabled={isCreating}
              />
            </div>
            <Button onClick={handleCreateOrganization} disabled={isCreating} className="w-full">
              {isCreating ? "Creating..." : "Create"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Join Organization Dialog */}
      <Dialog open={isJoinDialogOpen} onOpenChange={setIsJoinDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Join Organization</DialogTitle>
            <DialogDescription>Enter the slug of the organization you want to join</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Organization Slug</label>
              <Input
                placeholder="organization-slug"
                value={joinOrgSlug}
                onChange={(e) => setJoinOrgSlug(e.target.value)}
                disabled={isJoining}
              />
            </div>
            <Button onClick={handleJoinOrganization} disabled={isJoining} className="w-full">
              {isJoining ? "Joining..." : "Join"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
