import { z } from "zod";
import { SavedSchema } from "./persist";
import type { State } from "./state";

const PREFIX = "briefready:project:";

const ProjectSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  updatedAt: z.string(),
  schemaVersion: z.literal(1),
  state: SavedSchema,
});

export type SavedProject = {
  id: string;
  name: string;
  updatedAt: string;
  schemaVersion: 1;
  state: State;
};

export function saveProject(
  name: string,
  state: State,
  id?: string,
): SavedProject {
  if (!state.sources.length) {
    throw new Error("Create a brief before saving.");
  }

  const project: SavedProject = {
    id: id ?? crypto.randomUUID(),
    name: name.trim(),
    updatedAt: new Date().toISOString(),
    schemaVersion: 1,
    state: {
      ...state,
      rejected: state.rejected.map((r) => ({
        entry: null,
        reason: r.reason,
      })),
    },
  };

  ProjectSchema.parse(project);

  localStorage.setItem(
    PREFIX + project.id,
    JSON.stringify(project),
  );

  return project;
}

export function loadProject(id: string): SavedProject {
  const raw = localStorage.getItem(PREFIX + id);

  if (!raw) {
    throw new Error("Project not found.");
  }

  const project = ProjectSchema.parse(JSON.parse(raw));

  if (project.id !== id) {
    throw new Error("Invalid project identifier.");
  }

  return project as SavedProject;
}

export function listProjects(): SavedProject[] {
  const projects: SavedProject[] = [];

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);

    if (!key?.startsWith(PREFIX)) continue;

    try {
      projects.push(loadProject(key.slice(PREFIX.length)));
    } catch {
      // Skip unreadable projects without deleting them.
    }
  }

  return projects.sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
}

export function renameProject(id: string, name: string) {
  const project = loadProject(id);
  return saveProject(name, project.state, id);
}

export function deleteProject(id: string) {
  localStorage.removeItem(PREFIX + id);
}
