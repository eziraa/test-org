"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { useSession } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Trash2, Plus, Crown } from "lucide-react"

interface TeamMember {
  id: string
  role: string
  user: {
    id: string
    name: string | null
    email: string
    image: string | null
  }
}

interface Organization {
  id: string
  name: string
  ownerId: string
}

export default function TeamPage() {
  const params = useParams()
  const orgId = params.orgId as string
  const { data: session } = useSession()
  const { toast } = useToast()
  const [members, setMembers] = useState<TeamMember[]>([])
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [isInviting, setIsInviting] = useState(false)

  const isOrgOwner = session && organization && session.user.id === organization.ownerId

  useEffect(() => {
    fetchTeamData()
  }, [orgId])

  const fetchTeamData = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/org/members?orgId=${orgId}`)
      if (response.ok) {
        const data = await response.json()
        setMembers(data.members)
        // In a real implementation, you'd fetch organization data separately
        setOrganization({
          id: orgId,
          name: "Organization Name",
          ownerId: data.members[0]?.user.id || "",
        })
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch team members",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching team:", error)
      toast({
        title: "Error",
        description: "An error occurred while fetching team members",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleInviteMember = async () => {
    if (!inviteEmail.trim()) {
      toast({
        title: "Error",
        description: "Email is required",
        variant: "destructive",
      })
      return
    }

    setIsInviting(true)
    try {
      const response = await fetch("/api/org/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgId,
          email: inviteEmail,
          role: "member",
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setMembers([...members, data.member])
        setInviteEmail("")
        setIsOpen(false)
        toast({
          title: "Success",
          description: "Member invited successfully",
        })
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to invite member")
      }
    } catch (error) {
      console.error("Error inviting member:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to invite member",
        variant: "destructive",
      })
    } finally {
      setIsInviting(false)
    }
  }

  const handleRemoveMember = async (userId: string) => {
    if (!confirm("Are you sure you want to remove this member?")) return

    try {
      const response = await fetch(`/api/org/members?orgId=${orgId}&userId=${userId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setMembers(members.filter((m) => m.user.id !== userId))
        toast({
          title: "Success",
          description: "Member removed successfully",
        })
      } else {
        throw new Error("Failed to remove member")
      }
    } catch (error) {
      console.error("Error removing member:", error)
      toast({
        title: "Error",
        description: "Failed to remove member",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="flex-1 p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Team</h1>
          <p className="text-muted-foreground mt-2">Manage your organization members</p>
        </div>
        {isOrgOwner && (
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Invite Member
              </Button>
            </SheetTrigger>
            <SheetContent className="w-[400px]">
              <SheetHeader>
                <SheetTitle>Invite Team Member</SheetTitle>
                <SheetDescription>Invite a new member to your organization</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 mt-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <Input
                    type="email"
                    placeholder="member@example.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    disabled={isInviting}
                  />
                </div>
                <Button onClick={handleInviteMember} disabled={isInviting} className="w-full">
                  {isInviting ? "Inviting..." : "Send Invite"}
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading team members...</div>
        </div>
      ) : members.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-muted-foreground">No team members yet</p>
        </div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                {isOrgOwner && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {member.user.name}
                      {member.role === "owner" && <Crown className="w-4 h-4 text-yellow-600" />}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{member.user.email}</TableCell>
                  <TableCell>
                    <span className="text-xs font-medium px-2 py-1 rounded bg-blue-50 text-blue-600">
                      {member.role === "owner" ? "Owner" : "Member"}
                    </span>
                  </TableCell>
                  {isOrgOwner && (
                    <TableCell className="text-right">
                      {member.role !== "owner" && (
                        <Button variant="ghost" size="sm" onClick={() => handleRemoveMember(member.user.id)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
