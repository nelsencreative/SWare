import { Pencil, RocketLaunch, Trash } from "@medusajs/icons"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import {
  Badge,
  Button,
  Container,
  Heading,
  Prompt,
  Switch,
  Table,
  Text,
  toast,
} from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import {
  adminHubFetch,
  formatHubDate,
  type AdminHubProject,
} from "../../lib/hub-api"
import HubProjectFormModal from "../../components/hub/hub-project-form-modal"

const statusColor = (status: string) => {
  const normalized = status.toLowerCase()
  if (normalized === "live") return "green" as const
  if (normalized === "beta") return "blue" as const
  if (normalized.includes("development") || normalized.includes("soon")) {
    return "orange" as const
  }
  return "grey" as const
}

const HubPage = () => {
  const [loading, setLoading] = useState(true)
  const [projects, setProjects] = useState<AdminHubProject[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<AdminHubProject | null>(null)
  const [deletingProject, setDeletingProject] = useState<AdminHubProject | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    try {
      const data = await adminHubFetch<{ projects: AdminHubProject[] }>(
        "/admin/hub/projects"
      )
      setProjects(data.projects ?? [])
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memuat SWare Hub."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleToggle = async (project: AdminHubProject, next: boolean) => {
    setTogglingId(project.id)
    try {
      const formData = new FormData()
      formData.append("is_active", String(next))
      await adminHubFetch(`/admin/hub/projects/${project.id}`, {
        method: "POST",
        body: formData,
      })
      toast.success(
        next ? "Projek ditampilkan di storefront." : "Projek disembunyikan."
      )
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengubah status projek."
      )
    } finally {
      setTogglingId(null)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingProject) return
    setDeleting(true)
    try {
      await adminHubFetch(`/admin/hub/projects/${deletingProject.id}`, {
        method: "DELETE",
      })
      toast.success("Projek SWare Hub dihapus.")
      setDeletingProject(null)
      await loadData()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus projek."
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-y-4" data-testid="hub-page">
      <Container className="divide-y p-0">
        <div className="flex flex-col gap-3 px-6 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <Heading level="h1">SWare Hub</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              Kelola daftar projek SWare yang tampil di halaman SWare Hub pada
              storefront: judul, deskripsi, status, tanggal, tautan, icon, dan
              image preview.
            </Text>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setEditingProject(null)
              setFormOpen(true)
            }}
            data-testid="hub-create-button"
          >
            Tambah Projek
          </Button>
        </div>

        <div className="border-b border-ui-border-base px-6 py-3 md:hidden">
          <Text size="small" className="text-ui-fg-subtle">
            Geser tabel ke kiri atau kanan untuk melihat semua kolom.
          </Text>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6">
              <Text size="small">Memuat projek...</Text>
            </div>
          ) : projects.length === 0 ? (
            <div className="p-6">
              <Text size="small" className="text-ui-fg-subtle">
                Belum ada projek. Klik Tambah Projek untuk mulai.
              </Text>
            </div>
          ) : (
            <Table className="min-w-[960px]" data-testid="hub-projects-table">
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell className="whitespace-nowrap">Icon</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Nama</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Slug</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Status</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Platform</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Rilis</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Urutan</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Aktif</Table.HeaderCell>
                  <Table.HeaderCell className="whitespace-nowrap">Actions</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {projects.map((project) => (
                  <Table.Row key={project.id} data-testid={`hub-project-row-${project.id}`}>
                    <Table.Cell className="whitespace-nowrap">
                      {project.icon_url ? (
                        <img
                          src={project.icon_url}
                          alt={project.name}
                          className="h-10 w-10 rounded-md border border-ui-border-base bg-ui-bg-subtle object-contain"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-md border border-dashed border-ui-border-strong text-[10px] uppercase text-ui-fg-subtle">
                          {project.name.slice(0, 2)}
                        </div>
                      )}
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="font-medium whitespace-nowrap">
                        {project.name}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="whitespace-nowrap">
                        /hub/{project.slug}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Badge color={statusColor(project.status)} size="small">
                        {project.status}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="whitespace-nowrap">
                        {project.platform || "-"}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small" className="whitespace-nowrap">
                        {project.release_date
                          ? formatHubDate(project.release_date)
                          : project.release_label || "-"}
                      </Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Text size="small">{project.sort_order}</Text>
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <Switch
                        checked={project.is_active}
                        disabled={togglingId === project.id}
                        onCheckedChange={(checked) => handleToggle(project, checked)}
                        data-testid={`hub-active-toggle-${project.id}`}
                      />
                    </Table.Cell>
                    <Table.Cell className="whitespace-nowrap">
                      <div className="flex items-center gap-x-1 whitespace-nowrap">
                        <Button
                          size="small"
                          variant="transparent"
                          onClick={() => {
                            setEditingProject(project)
                            setFormOpen(true)
                          }}
                          data-testid={`hub-edit-${project.id}`}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          size="small"
                          variant="transparent"
                          onClick={() => setDeletingProject(project)}
                          data-testid={`hub-delete-${project.id}`}
                        >
                          <Trash />
                        </Button>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </div>
      </Container>

      {formOpen && (
        <HubProjectFormModal
          mode={editingProject ? "edit" : "create"}
          project={editingProject}
          onClose={() => {
            setFormOpen(false)
            setEditingProject(null)
          }}
          onSaved={loadData}
        />
      )}

      <Prompt
        open={!!deletingProject}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingProject(null)
        }}
      >
        <Prompt.Content>
          <Prompt.Header>
            <Prompt.Title>Hapus projek SWare Hub?</Prompt.Title>
            <Prompt.Description>
              {deletingProject?.name} akan dihapus dari daftar SWare Hub dan
              tidak tampil lagi di storefront.
            </Prompt.Description>
          </Prompt.Header>
          <Prompt.Footer>
            <Prompt.Cancel disabled={deleting}>Batal</Prompt.Cancel>
            <Prompt.Action
              onClick={handleDeleteConfirm}
              disabled={deleting}
              data-testid="confirm-delete-hub-project"
            >
              Hapus
            </Prompt.Action>
          </Prompt.Footer>
        </Prompt.Content>
      </Prompt>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "SWare Hub",
  icon: RocketLaunch,
})

export default HubPage
