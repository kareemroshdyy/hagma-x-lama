// Pure dataset type + selectors (no I/O). Shared by the public pages.
import type { SeedData } from "./seed";

export type Dataset = SeedData;

export function teamBySlug(d: Dataset, slug: string) {
  return d.teams.find((t) => t.slug === slug) ?? null;
}
export function teamById(d: Dataset, id: string) {
  return d.teams.find((t) => t.id === id) ?? null;
}
export function playerBySlug(d: Dataset, slug: string) {
  return d.players.find((p) => p.slug === slug) ?? null;
}
export function playerById(d: Dataset, id: string) {
  return d.players.find((p) => p.id === id) ?? null;
}
export function matchById(d: Dataset, id: string) {
  return d.matches.find((m) => m.id === id) ?? null;
}
export function articleBySlug(d: Dataset, slug: string) {
  return d.articles.find((a) => a.slug === slug) ?? null;
}
export function eventsForMatch(d: Dataset, matchId: string) {
  return d.events
    .filter((e) => e.matchId === matchId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}
export function lineupsForMatch(d: Dataset, matchId: string) {
  return d.lineups.filter((l) => l.matchId === matchId);
}
export function lineupIndex(d: Dataset): Map<string, Set<string>> {
  const idx = new Map<string, Set<string>>();
  for (const l of d.lineups) {
    let s = idx.get(l.matchId);
    if (!s) { s = new Set(); idx.set(l.matchId, s); }
    s.add(l.playerId);
  }
  return idx;
}
