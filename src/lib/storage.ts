import { createDefaultTeacherPolicy, createSeededDemoProfiles } from '../data/curriculum';
import type { StudentProfile, TeacherPolicy } from '../types/learning';

const STORAGE_KEY = 'vidyasetu_ai_workspace_v1';

export interface WorkspaceState {
  profiles: StudentProfile[];
  activeProfileId: string;
  policies: Record<string, TeacherPolicy>;
  theme: 'light' | 'dark';
}

export function loadWorkspaceState(): WorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createFreshWorkspaceState();
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (!Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
      return createFreshWorkspaceState();
    }
    const policies = { ...(parsed.policies ?? {}) };
    for (const p of parsed.profiles) {
      if (!policies[p.id]) {
        policies[p.id] = createDefaultTeacherPolicy(p.id);
      }
    }
    const activeId =
      parsed.activeProfileId && parsed.profiles.some((p) => p.id === parsed.activeProfileId)
        ? parsed.activeProfileId
        : parsed.profiles[0].id;

    return {
      profiles: parsed.profiles,
      activeProfileId: activeId,
      policies,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return createFreshWorkspaceState();
  }
}

export function createFreshWorkspaceState(): WorkspaceState {
  const { profiles, policies } = createSeededDemoProfiles();
  return {
    profiles,
    activeProfileId: profiles[0].id,
    policies,
    theme: 'light',
  };
}

export function saveWorkspaceState(state: WorkspaceState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Unable to persist local workspace state:', err);
  }
}
