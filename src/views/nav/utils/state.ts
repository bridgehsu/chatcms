import { invoke } from "@/hooks/useTauri";
import { createSeedState } from "../data/seed";
import {
  FAVORITES_ID,
  FAVORITES_TITLE,
  type NavLink,
  type NavLinkRow,
  type NavMapState,
  type NavSection,
} from "../types";

const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `n-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const loadNavState = async (): Promise<NavMapState> => {
  const seed = createSeedState();
  try {
    const data = await invoke<NavMapState>("map_state_get");
    if (!data) return seed;
    return {
      ...seed,
      note: data.note ?? "",
      favorites: data.favorites?.length ? data.favorites : seed.favorites,
      sections: data.sections?.length ? data.sections : seed.sections,
      metrics: data.metrics ?? [],
    };
  } catch {
    return seed;
  }
};

export const saveNavState = async (state: NavMapState): Promise<void> => {
  await invoke("map_state_save", { state });
};

export const sectionOptions = (state: NavMapState) => {
  const opts = [
    { label: FAVORITES_TITLE, value: FAVORITES_ID },
    ...[...state.sections]
      .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999))
      .map((s) => ({ label: s.title, value: s.id })),
  ];
  return opts;
};

export const flattenLinks = (state: NavMapState): NavLinkRow[] => {
  const fav: NavLinkRow[] = state.favorites.map((l) => ({
    ...l,
    section_id: FAVORITES_ID,
    section_title: FAVORITES_TITLE,
  }));
  const secs = [...state.sections]
    .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999))
    .flatMap((s) =>
      s.links.map((l) => ({
        ...l,
        section_id: s.id,
        section_title: s.title,
      })),
    );
  return [...fav, ...secs];
};

const normalizeLink = (raw: {
  title: string;
  desc?: string;
  mark?: string;
  url?: string;
  tone?: string;
}): Omit<NavLink, "id"> => {
  const title = raw.title.trim();
  const mark = (raw.mark?.trim() || title.slice(0, 1)).slice(0, 2);
  return {
    title,
    desc: (raw.desc ?? "").trim() || "自定义入口",
    mark,
    url: raw.url?.trim() || undefined,
    tone: (raw.tone as NavLink["tone"]) || "teal",
  };
};

/** 按 id 从 favorites / sections 移除入口，返回被移除的 link（若有） */
const extractLink = (
  state: NavMapState,
  id: string,
): { state: NavMapState; link: NavLink | null } => {
  const favIdx = state.favorites.findIndex((l) => l.id === id);
  if (favIdx >= 0) {
    const link = state.favorites[favIdx];
    return {
      link,
      state: {
        ...state,
        favorites: state.favorites.filter((_, i) => i !== favIdx),
      },
    };
  }
  let found: NavLink | null = null;
  const sections = state.sections.map((s) => {
    const idx = s.links.findIndex((l) => l.id === id);
    if (idx < 0) return s;
    found = s.links[idx];
    return { ...s, links: s.links.filter((_, i) => i !== idx) };
  });
  return { state: { ...state, sections }, link: found };
};

const insertLink = (
  state: NavMapState,
  sectionId: string,
  link: NavLink,
): NavMapState => {
  if (sectionId === FAVORITES_ID) {
    return { ...state, favorites: [...state.favorites, link] };
  }
  let hit = false;
  const sections = state.sections.map((s) => {
    if (s.id !== sectionId) return s;
    hit = true;
    return { ...s, links: [...s.links, link], locked: false };
  });
  if (!hit) throw new Error("分类不存在");
  return { ...state, sections };
};

export const addNavLink = async (values: {
  section_id: string;
  title: string;
  desc?: string;
  mark?: string;
  url?: string;
  tone?: string;
}): Promise<void> => {
  const state = await loadNavState();
  const body = normalizeLink(values);
  if (!body.title) throw new Error("请填写名称");
  const link: NavLink = { id: newId(), ...body };
  const next = insertLink(state, values.section_id || FAVORITES_ID, link);
  await saveNavState(next);
};

export const updateNavLink = async (values: {
  id: string;
  section_id: string;
  title: string;
  desc?: string;
  mark?: string;
  url?: string;
  tone?: string;
}): Promise<void> => {
  const state = await loadNavState();
  const body = normalizeLink(values);
  if (!body.title) throw new Error("请填写名称");
  const { state: without, link: old } = extractLink(state, values.id);
  if (!old) throw new Error("入口不存在");
  const link: NavLink = { id: values.id, ...body };
  const next = insertLink(without, values.section_id || FAVORITES_ID, link);
  await saveNavState(next);
};

export const removeNavLink = async (id: string): Promise<void> => {
  const state = await loadNavState();
  const { state: next, link } = extractLink(state, id);
  if (!link) throw new Error("入口不存在");
  await saveNavState(next);
};

export const addNavSection = async (
  title: string,
  sortOrder: number,
): Promise<NavSection> => {
  const state = await loadNavState();
  const t = title.trim();
  if (!t) throw new Error("请填写分类名称");
  const section: NavSection = {
    id: newId(),
    title: t,
    icon: "",
    sort_order: sortOrder,
    locked: false,
    collapsed: false,
    links: [],
  };
  const next: NavMapState = {
    ...state,
    sections: [...state.sections, section].sort(
      (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999),
    ),
  };
  await saveNavState(next);
  return section;
};
