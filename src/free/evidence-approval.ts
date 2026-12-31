import type { Career } from "../types";
import type { EvidenceCareerMatch, PreparedEvidenceImport } from "./evidence-import";
import { approvedEvidenceArchives, approvedEvidenceDocumentArchives, approvedEvidenceNewCareerArchives, approvedEvidenceDetailArchives, approvedEvidenceLinkArchives, approvedEvidenceResearchArchives, approvedEvidenceTitleMatchArchives } from "./evidence-approvals";
import { careerSection } from "../../shared/career-organization.mjs";

/** A URL parameter or a flag inside an imported ZIP cannot grant approval. */
export async function evidenceImportApproval(file: File): Promise<{ allowNewCareers: boolean; allowCareerDetails: boolean; allowLinkCorrections: boolean; documentOnly: boolean; titleMatch: boolean; research: boolean } | null> {
  if (file.size < 1 || file.size > 16 * 1024 * 1024) return null;
  const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer())),
    byte => byte.toString(16).padStart(2, "0")).join("");
  const allowNewCareers = approvedEvidenceNewCareerArchives.includes(fingerprint);
  const allowCareerDetails = approvedEvidenceDetailArchives.includes(fingerprint);
  const allowLinkCorrections = approvedEvidenceLinkArchives.includes(fingerprint);
  const documentOnly = approvedEvidenceDocumentArchives.includes(fingerprint);
  const titleMatch = approvedEvidenceTitleMatchArchives.includes(fingerprint);
  // Research placement is only an addition to a document-only approval.
  const research = approvedEvidenceResearchArchives.includes(fingerprint);
  if (research && !documentOnly) return null;
  // Conflicting policies cannot broaden a document-only approval.
  if (documentOnly && (allowNewCareers || allowCareerDetails || allowLinkCorrections || titleMatch || approvedEvidenceArchives.includes(fingerprint))) return null;
  // A title-match approval only attaches originals; it cannot combine with other powers.
  if (titleMatch && (allowNewCareers || allowLinkCorrections || approvedEvidenceArchives.includes(fingerprint))) return null;
  return documentOnly || titleMatch || allowNewCareers || allowCareerDetails || allowLinkCorrections || approvedEvidenceArchives.includes(fingerprint)
    ? { allowNewCareers, allowCareerDetails, allowLinkCorrections, documentOnly, titleMatch, research } : null;
}

export async function hasEvidenceImportApproval(file: File): Promise<boolean> {
  return await evidenceImportApproval(file) !== null;
}

const identity = (value: string) => value.normalize("NFC").toLowerCase().replace(/[\s,·ㆍ·⋅]/g, "");

export function sameEvidenceCareer(before: Pick<Career, "id" | "title" | "startDate">, now: Pick<Career, "id" | "title" | "startDate">) {
  return before.id === now.id && Boolean(identity(before.title)) && identity(before.title) === identity(now.title)
    && !(before.startDate && now.startDate && before.startDate.slice(0, 4) !== now.startDate.slice(0, 4));
}

const fold = (value: string) => identity(value.normalize("NFKC"));

/** Current careers of that year whose title has every reviewed keyword. */
function keywordMatches(current: Career[], match: EvidenceCareerMatch): Career[] {
  const words = match.titleIncludes.map(fold);
  if (!words.length || words.some(word => !word)) return [];
  return current.filter(career => career.startDate?.slice(0, 4) === match.year && words.every(word => fold(career.title).includes(word)));
}

/** The one current career with the same title (NFKC, ignoring spaces and
 * separators) and the same start year; anything else is ambiguous. */
function titleMatchedCareer(before: Career, current: Career[], match?: EvidenceCareerMatch): Career | null {
  if (match) {
    const found = keywordMatches(current, match);
    return found.length === 1 ? found[0] : null;
  }
  const title = fold(before.title), year = before.startDate?.slice(0, 4);
  if (!title || !/^\d{4}$/.test(year || "")) return null;
  const matches = current.filter(career => fold(career.title) === title && career.startDate?.slice(0, 4) === year);
  return matches.length === 1 ? matches[0] : null;
}

/** Match precise dates when present so recurring lectures are not merged. */
function sameNewCareer(before: Career, now: Career) {
  const a = before.startDate, b = now.startDate;
  return Boolean(a && b && identity(before.organization))
    && identity(before.title) === identity(now.title)
    && identity(before.organization) === identity(now.organization)
    && (a === b || a.length < b.length && b.startsWith(a + "-") || b.length < a.length && a.startsWith(b + "-"));
}

export interface AutomaticEvidencePlan { links: Record<string, string[]>; newCareerIds: string[]; careerTargets?: Record<string, string> }

/** Only separately approved new proposals may be created. Matching itself never
 * changes fields; exact semantic matches reuse their current IDs. */
export function automaticEvidencePlan(prepared: PreparedEvidenceImport, current: Career[], allowNewCareers = false, allowCareerDetails = false, documentOnly = false, titleMatch = false): AutomaticEvidencePlan | null {
  const proposed = new Set(prepared.newCareerIds ?? []);
  if ((!allowNewCareers && proposed.size) || !prepared.documents.length) return null;
  if (titleMatch) {
    // Approved details may follow the matched career; titles are never renamed this way.
    if (documentOnly || allowNewCareers || proposed.size || prepared.linkCorrections?.length
      || (prepared.careerDetails?.length && !allowCareerDetails) || prepared.careerDetails?.some(item => item.title)) return null;
    const careerTargets: Record<string, string> = {};
    const archivedCareers = new Map(prepared.careers.map(career => [career.id, career]));
    const titleLinks: Record<string, string[]> = {};
    for (const document of prepared.documents) {
      if (!document.recordIds.length) return null;
      const targets: string[] = [];
      for (const id of document.recordIds) {
        const before = archivedCareers.get(id);
        const match = before ? titleMatchedCareer(before, current, prepared.careerMatches?.find(item => item.careerId === id)) : null;
        if (!match || careerTargets[id] && careerTargets[id] !== match.id) return null;
        careerTargets[id] = match.id;
        targets.push(match.id);
      }
      titleLinks[document.id] = [...new Set(targets)];
    }
    if (prepared.careerDetails?.some(item => !careerTargets[item.careerId])) return null;
    return { links: titleLinks, newCareerIds: [], careerTargets };
  }
  if (documentOnly) {
    if (allowNewCareers || allowCareerDetails || prepared.careers.length || proposed.size
      || prepared.careerDetails?.length || prepared.linkCorrections?.length
      || prepared.documents.some(document => document.recordIds.length)) return null;
    return { links: Object.fromEntries(prepared.documents.map(document => [document.id, []])), newCareerIds: [] };
  }
  const live = new Map(current.map(career => [career.id, career]));
  const archived = new Map(prepared.careers.map(career => [career.id, career]));
  const links: Record<string, string[]> = {};
  const creating = new Set<string>();
  // Set only for proposals with reviewed keywords that reuse a current record.
  const careerTargets: Record<string, string> = {};
  for (const document of prepared.documents) {
    if (!document.recordIds.length) return null;
    const targets: string[] = [];
    for (const id of document.recordIds) {
      const before = archived.get(id), now = live.get(id);
      if (!before) return null;
      if (now) {
        const correctedTitle = allowCareerDetails ? prepared.careerDetails?.find(item => item.careerId === id)?.title : undefined;
        // The exact approved correction may be replayed after its title changed.
        // Unapproved archives and arbitrary current titles never gain this alias.
        if (!sameEvidenceCareer(before, now) && !(correctedTitle?.before === before.title
          && sameEvidenceCareer({ ...before, title: correctedTitle.after }, now))) return null;
        targets.push(now.id);
      } else if (proposed.has(id) && allowNewCareers) {
        // Reviewed keywords also find the owner's own differently titled record of
        // the same kind, so an award is attached there instead of duplicated.
        const match = prepared.careerMatches?.find(item => item.careerId === id);
        const similar = new Set(match ? keywordMatches(current, match).filter(candidate => careerSection(candidate) === careerSection(before)) : []);
        const matches = current.filter(candidate => similar.has(candidate) || sameNewCareer(before, candidate));
        if (matches.length > 1) return null;
        if (matches.length) { targets.push(matches[0].id); if (match) careerTargets[id] = matches[0].id; }
        else { creating.add(id); targets.push(id); }
      } else return null;
    }
    links[document.id] = [...new Set(targets)];
  }
  return { links, newCareerIds: [...creating], ...(Object.keys(careerTargets).length ? { careerTargets } : {}) };
}

export function automaticEvidenceLinks(prepared: PreparedEvidenceImport, current: Career[]): Record<string, string[]> | null {
  return automaticEvidencePlan(prepared, current)?.links ?? null;
}
