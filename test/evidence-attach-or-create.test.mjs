import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import JSZip from 'jszip';

const root = new URL('..', import.meta.url).pathname;
const key = '__evidenceAttachOrCreate';
const runtime = `
const s = () => globalThis.${key};
export class ArchiveRevisionConflictError extends Error {}
export async function readFreeSnapshot() { return structuredClone(s().snapshot); }
export async function activateRestoredData(input, revision, activeVersion, options = {}) { options.onCommitStarted?.(); s().snapshot = { ...s().snapshot, careers: structuredClone(input.careers), documents: structuredClone(input.documents), revision: revision + 1 }; }
export async function appendFreeWorkspaceItems() { throw new Error('not used'); }
export async function uploadDriveFile(file, kind, sha256) { const c = s(); c.uploads.push(file.name); return { id: 'mockupload_' + String(c.uploads.length).padStart(4, '0'), name: file.name, mimeType: file.type, size: String(file.size), sha256 }; }
export async function trashDriveFile() {}
export async function validateDriveUploadFile(file) { return file.type || 'application/octet-stream'; }
export async function sha256(bytes) { const d = bytes instanceof Uint8Array ? new Uint8Array(bytes).buffer : bytes; return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', d)), x => x.toString(16).padStart(2, '0')).join(''); }
`;
const dir = await mkdtemp(join(tmpdir(), 'attach-or-create-'));
test.after(() => rm(dir, { recursive: true, force: true }));
async function bundle(entry) {
  const plugins = [{ name: 'iso', setup(b) { b.onResolve({ filter: /^\.\/(?:store|drive)$/ }, () => ({ path: 'rt', namespace: 'iso' })); b.onLoad({ filter: /.*/, namespace: 'iso' }, () => ({ contents: runtime, loader: 'js' })); } }];
  const out = await build({ entryPoints: [entry], absWorkingDir: root, bundle: true, platform: 'browser', format: 'esm', write: false, plugins });
  const file = join(dir, entry.replace(/\W/g, '_') + '.mjs'); await writeFile(file, out.outputFiles[0].contents); return import(pathToFileURL(file).href);
}
const { readEvidenceImportFile, applyEvidenceImport } = await bundle('src/free/evidence-import.ts');
const { automaticEvidencePlan } = await bundle('src/free/evidence-approval.ts');
const { normalizeCareer, normalizeDocumentRecord } = await bundle('src/free/normalize.ts');

const bytes = new TextEncoder().encode('synthetic certificate');
const proposed = normalizeCareer({ id: 'career_award', title: '2026 가상 수업사례 연구대회 시도대회', category: '연구대회', organization: '가상교육청', startDate: '2026-12-04', awardLevel: '시도', awardGrade: '3등급', documentIds: ['doc_award'] });
async function packageFile() {
  const document = { ...normalizeDocumentRecord({ id: 'doc_award', name: '가상 상장.pdf', size: bytes.length, mime: 'application/pdf', createdAt: '2026-12-31T00:00:00.000Z', recordIds: [proposed.id] }), recordIds: [proposed.id], sha256: createHash('sha256').update(bytes).digest('hex'), filePath: 'originals/doc_award.pdf' };
  const zip = new JSZip();
  zip.file('manifest.json', JSON.stringify({ format: 'career-archive', version: 1, evidenceImport: { format: 'career-evidence-import', version: 1, newCareerIds: [proposed.id],
    careerMatches: [{ careerId: proposed.id, year: '2026', titleIncludes: ['수업사례', '연구대회'] }],
    careerDetails: [{ careerId: proposed.id, sourceDocumentIds: ['doc_award'], note: '시도 3등급 상장' }] }, careers: [proposed], documents: [document] }));
  zip.file('originals/doc_award.pdf', bytes);
  return new File([await zip.generateAsync({ type: 'uint8array' })], 'p.zip', { type: 'application/zip' });
}
const live = (id, title, extra = {}) => normalizeCareer({ id, title, category: '연구대회', startDate: '2026', datePrecision: 'year', ...extra });
function state(careers) { globalThis[key] = { snapshot: { careers, documents: [], workspace: { schemaVersion: 1, items: [], links: [] }, revision: 1, activeVersion: 'v1' }, uploads: [] }; return globalThis[key]; }
async function open() {
  const prepared = await readEvidenceImportFile(await packageFile());
  const plan = automaticEvidencePlan(prepared, globalThis[key].snapshot.careers, true, true);
  return plan && applyEvidenceImport(prepared, { approvedLinks: plan.links, approvedNewCareerIds: plan.newCareerIds, requireMatchingCareerDetails: true, allowAutomaticNewCareers: true, allowAutomaticCareerDetails: true });
}

test('a certificate attaches to the owner\'s differently titled record instead of creating a duplicate', async () => {
  const mine = live('mine', '2026 수업 사례 연구대회 (LAMP)', { description: '내 메모' }), other = live('other', '2025 수업사례 연구대회', { startDate: '2025' });
  const s = state([mine, other]);
  const result = await open();
  assert.equal(result.careersAdded, undefined); assert.equal(result.linked, 1); assert.equal(result.detailsUpdated, 1);
  assert.equal(s.snapshot.careers.length, 2);
  const saved = s.snapshot.careers[0];
  assert.deepEqual([saved.title, saved.startDate, saved.documentIds], [mine.title, '2026', ['doc_award']]);
  assert.match(saved.description, /^내 메모\n\n\[증빙 기록\]\n시도 3등급 상장$/);
  assert.deepEqual(s.snapshot.careers[1], other);
  const before = structuredClone(s.snapshot); const replay = await open();
  assert.deepEqual([replay.added, replay.linked], [0, 0]); assert.deepEqual(s.snapshot, before);
});

test('it is created once when absent, without the note meant for an existing record', async () => {
  const s = state([live('judge', '2026 수업사례 연구대회 심사위원', { category: '위원회·지원단' })]);
  assert.equal((await open()).careersAdded, 1);
  const created = s.snapshot.careers.find(c => c.id === proposed.id);
  assert.equal(created.awardGrade, '3등급'); assert.doesNotMatch(created.description, /증빙 기록/);
  assert.deepEqual(s.snapshot.careers[0].documentIds, [], 'another kind of record is not used');
  const before = structuredClone(s.snapshot); await open(); assert.deepEqual(s.snapshot, before);
});

test('two candidates stop automatic saving, and keywords alone never grant creation', async () => {
  state([live('a', '2026 수업사례 연구대회 예선'), live('b', '2026 수업사례 연구대회 본선')]);
  assert.equal(await open(), null);
  const prepared = await readEvidenceImportFile(await packageFile());
  assert.equal(automaticEvidencePlan(prepared, [live('a', '2026 수업사례 연구대회')], false, true), null);
});
