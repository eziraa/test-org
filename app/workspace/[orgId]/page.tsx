"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { useSession } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Trash2, Edit2, Plus } from "lucide-react"

interface Outline {
  id: string
  header: string
  sectionType: string
  status: string
  target: number
  limit: number
  reviewer: string
}

const SECTION_TYPES = [
  "Table of Contents",
  "Executive Summary",
  "Technical Approach",
  "Design",
  "Capabilities",
  "Focus Document",
  "Narrative",
]

const STATUS_OPTIONS = ["Pending", "In-Progress", "Completed"]
const REVIEWER_OPTIONS = ["Assim", "Bini", "Mami"]

export default function OutlineTablePage() {
  const params = useParams()
  const orgId = params.orgId as string
  const { data: session } = useSession()
  const { toast } = useToast()
  const [outlines, setOutlines] = useState<Outline[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    header: "",
    sectionType: SECTION_TYPES[0],
    status: STATUS_OPTIONS[0],
    target: 0,
    limit: 0,
    reviewer: REVIEWER_OPTIONS[0],
  })

  useEffect(() => {
    fetchOutlines()
  }, [orgId])

  const fetchOutlines = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/outlines?orgId=${orgId}`)
      if (response.ok) {
        const data = await response.json()
        setOutlines(data.outlines)
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch outlines",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching outlines:", error)
      toast({
        title: "Error",
        description: "An error occurred while fetching outlines",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenSheet = (outline?: Outline) => {
    if (outline) {
      setEditingId(outline.id)
      setFormData({
        header: outline.header,
        sectionType: outline.sectionType,
        status: outline.status,
        target: outline.target,
        limit: outline.limit,
        reviewer: outline.reviewer,
      })
    } else {
      setEditingId(null)
      setFormData({
        header: "",
        sectionType: SECTION_TYPES[0],
        status: STATUS_OPTIONS[0],
        target: 0,
        limit: 0,
        reviewer: REVIEWER_OPTIONS[0],
      })
    }
    setIsOpen(true)
  }

  const handleSaveOutline = async () => {
    if (!formData.header.trim()) {
      toast({
        title: "Error",
        description: "Header is required",
        variant: "destructive",
      })
      return
    }

    try {
      if (editingId) {
        // Update
        const response = await fetch(`/api/outlines/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orgId,
            ...formData,
          }),
        })

        if (response.ok) {
          const data = await response.json()
          setOutlines(outlines.map((o) => (o.id === editingId ? data.outline : o)))
          toast({
            title: "Success",
            description: "Outline updated successfully",
          })
        } else {
          throw new Error("Failed to update outline")
        }
      } else {
        // Create
        const response = await fetch("/api/outlines", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orgId,
            ...formData,
          }),
        })

        if (response.ok) {
          const data = await response.json()
          setOutlines([...outlines, data.outline])
          toast({
            title: "Success",
            description: "Outline created successfully",
          })
        } else {
          throw new Error("Failed to create outline")
        }
      }

      setIsOpen(false)
    } catch (error) {
      console.error("Error saving outline:", error)
      toast({
        title: "Error",
        description: "Failed to save outline",
        variant: "destructive",
      })
    }
  }

  const handleDeleteOutline = async (id: string) => {
    if (!confirm("Are you sure you want to delete this outline?")) return

    try {
      const response = await fetch(`/api/outlines/${id}?orgId=${orgId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setOutlines(outlines.filter((o) => o.id !== id))
        toast({
          title: "Success",
          description: "Outline deleted successfully",
        })
      } else {
        throw new Error("Failed to delete outline")
      }
    } catch (error) {
      console.error("Error deleting outline:", error)
      toast({
        title: "Error",
        description: "Failed to delete outline",
        variant: "destructive",
      })
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Completed":
        return "text-green-600 bg-green-50"
      case "In-Progress":
        return "text-blue-600 bg-blue-50"
      default:
        return "text-yellow-600 bg-yellow-50"
    }
  }

  return (
    <div className="flex-1 p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Outlines</h1>
          <p className="text-muted-foreground mt-2">Manage your project outlines</p>
        </div>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button onClick={() => handleOpenSheet()}>
              <Plus className="w-4 h-4 mr-2" />
              Add Outline
            </Button>
          </SheetTrigger>
          <SheetContent className="w-[400px] px-4 sm:w-[500px] sm:px-6">
            <SheetHeader>
              <SheetTitle>{editingId ? "Edit Outline" : "Add New Outline"}</SheetTitle>
              <SheetDescription>
                {editingId ? "Update the outline details" : "Create a new outline for your project"}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-4 mt-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Header</label>
                <Input
                  placeholder="Outline title"
                  value={formData.header}
                  onChange={(e) => setFormData({ ...formData, header: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Section Type</label>
                <Select
                  value={formData.sectionType}
                  onValueChange={(value) => setFormData({ ...formData, sectionType: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SECTION_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Target</label>
                  <Input
                    type="number"
                    value={formData.target}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        target: Number.parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Limit</label>
                  <Input
                    type="number"
                    value={formData.limit}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        limit: Number.parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Reviewer</label>
                <Select
                  value={formData.reviewer}
                  onValueChange={(value) => setFormData({ ...formData, reviewer: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REVIEWER_OPTIONS.map((reviewer) => (
                      <SelectItem key={reviewer} value={reviewer}>
                        {reviewer}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={handleSaveOutline} className="w-full">
                {editingId ? "Update Outline" : "Create Outline"}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading outlines...</div>
        </div>
      ) : outlines.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-muted-foreground mb-4">No outlines yet</p>
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button onClick={() => handleOpenSheet()}>Create your first outline</Button>
            </SheetTrigger>
          </Sheet>
        </div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Header</TableHead>
                <TableHead>Section Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Limit</TableHead>
                <TableHead>Reviewer</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {outlines.map((outline) => (
                <TableRow key={outline.id}>
                  <TableCell className="font-medium">{outline.header}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{outline.sectionType}</TableCell>
                  <TableCell>
                    <span className={`text-xs font-medium px-2 py-1 rounded ${getStatusColor(outline.status)}`}>
                      {outline.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">{outline.target}</TableCell>
                  <TableCell className="text-right">{outline.limit}</TableCell>
                  <TableCell className="text-sm">{outline.reviewer}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleOpenSheet(outline)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteOutline(outline.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
