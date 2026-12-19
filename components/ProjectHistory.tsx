"use client";

import { useEffect, useRef, useState } from "react";
import type { Action, State } from "../lib/state";
import {
  saveProject,
  loadProject,
  listProjects,
  renameProject,
  deleteProject,
  type SavedProject,
} from "../lib/projectHistory";

type Props = {
  state: State;
  dispatch: (action: Action) => void;
  onOpen: (text: string) => void;
  busy: boolean;
};

export default function ProjectHistory({
  state, dispatch, onOpen, busy,
}: Props) {
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [name, setName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  const [message, setMessage] = useState("");
  const [active, setActive] = useState<SavedProject | null>(null);
  const previous = useRef<State | null>(null);

  function refresh() {
    try {
      setProjects(listProjects());
    } catch {
      setMessage("Browser storage is unavailable. Download your project instead.");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(refresh, 0);
    window.addEventListener("storage", refresh);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const current =
    active &&
    active.state.sources[0]?.id === state.sources[0]?.id
      ? active
      : null;

  useEffect(() => {
    if (!current || previous.current === state) return;

    const timer = window.setTimeout(() => {
      try {
        const existing = loadProject(current.id);

        if (existing.updatedAt !== current.updatedAt) {
          setMessage("This project changed elsewhere. Reopen it or save a new copy.");
          return;
        }

        const saved = saveProject(current.name, state, current.id);

        previous.current = state;
        setActive(saved);
        refresh();
        setMessage("Changes saved on this device.");
      } catch {
        setMessage("Changes could not be saved. Download a copy of your project.");
      }
    }, 400);

    return () => window.clearTimeout(timer);
  }, [state, current]);

  function save() {
    if (!name.trim() || !state.sources.length) return;

    try {
      const saved = saveProject(name, state);
      previous.current = state;
      setActive(saved);
      setName("");
      refresh();
      setMessage("Project saved. Future changes will save automatically while open.");
    } catch {
      setMessage("Could not save this project. Try downloading a copy.");
    }
  }

  function openProject(id: string) {
    if (
      state.sources.length &&
      !window.confirm("Open this project and replace the current workspace? Download any unsaved changes first.")
    ) return;

    try {
      const saved = loadProject(id);
      previous.current = saved.state;
      setActive(saved);
      dispatch({ type: "restore", state: saved.state });
      onOpen(saved.state.sources[0].text);
      setMessage("Project opened. Automatic saving is on.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setMessage("This project could not be opened.");
    }
  }


  function rename(project: SavedProject) {
    if (!newName.trim()) return;

    try {
      const updated = renameProject(project.id, newName.trim());

      if (active?.id === project.id) {
        setActive(updated);
      }

      setRenamingId(null);
      setNewName("");
      refresh();
      setMessage("Project renamed.");
    } catch {
      setMessage("Could not rename this project.");
    }
  }

  function remove(project: SavedProject) {
    if (!window.confirm(`Delete "${project.name}" from this browser?`)) return;

    try {
      deleteProject(project.id);
      if (active?.id === project.id) setActive(null);
      refresh();
      setMessage("Saved project deleted.");
    } catch {
      setMessage("Could not delete this project.");
    }
  }

  return (
    <section className="br-panel my-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="br-section-title">My projects</h2>
        <span className="br-count">
          {projects.length} saved
        </span>
      </div>

      <p className="mt-2 text-sm text-neutral-600">
        Save projects in this browser to come back to them later.
        Anyone using this browser profile can access them.
      </p>

      {current && (
        <p className="mt-3 text-sm font-medium">
          Current project: {current.name}
        </p>
      )}

      {state.sources.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          <input
            aria-label="Project name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder="Give your project a name"
            className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 py-2"
          />
          <button
            type="button"
            className="br-button br-button-primary"
            disabled={busy || !name.trim()}
            onClick={save}
          >
            {current ? "Save a copy" : "Save project"}
          </button>
        </div>
      )}

      {!projects.length && (
        <p className="mt-5 text-sm text-neutral-500">
          Your saved projects will appear here.
        </p>
      )}

      {projects.map((project) => (
        <div
          key={project.id}
          className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4"
        >
          <div className="min-w-0">
            <p className="break-words font-medium">
              {project.name}
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              {new Date(project.updatedAt).toLocaleString()}
              {" · "}
              {project.state.versions.length} approved versions
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="br-button br-button-small"
              disabled={busy}
              onClick={() => openProject(project.id)}
            >
              Open
            </button>
            
{renamingId === project.id ? (
  <div className="flex flex-wrap items-center gap-2">
    <input
      autoFocus
      aria-label="New project name"
      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
      value={newName}
      maxLength={100}
      onChange={(e) => setNewName(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          rename(project);
        }
        if (e.key === "Escape") {
          setRenamingId(null);
        }
      }}
    />
    <button
      type="button"
      className="br-button br-button-primary"
      disabled={busy || !newName.trim()}
      onClick={() => rename(project)}
    >
      Save name
    </button>
    <button
      type="button"
      className="br-button br-button-small"
      onClick={() => setRenamingId(null)}
    >
      Cancel
    </button>
  </div>
) : (
  <button
    type="button"
    className="br-button br-button-small"
    disabled={busy}
    onClick={() => {
      setRenamingId(project.id);
      setNewName(project.name);
    }}
  >
    Rename
  </button>
)}

            <button
              type="button"
              className="br-button br-button-small"
              disabled={busy}
              onClick={() => remove(project)}
            >
              Delete
            </button>
          </div>
        </div>
      ))}

      {message && (
        <p role="status" className="mt-3 text-sm">
          {message}
        </p>
      )}

      <p className="mt-4 text-xs text-neutral-500">
        Clearing browser data removes saved projects.
        Download a copy for backup or to use another device.
      </p>
    </section>
  );
}
