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
const key = '__evidenceResearchTest';
const runtime = `
const s = () => globalThis.${key};
export class ArchiveRevisionConflictError extends Error {}
export async function readFreeSnapshot() { return structuredClone(s().snapshot); }
export async function activateRestoredData(input, revision, activeVersion, options = {}) {
  options.onCommitStarted?.();
  s().snapshot = { ...s().snapshot, careers: structuredClone(input.careers), documents: structuredClone(input.documents), revision: revision + 1, activeVersion: 'v' + (revision + 1) };
}
export async function appendFreeWorkspaceItems(items, revision, activeVersion) {
  const c = s(); if (c.failAppend) { c.failAppend = false; throw new Error('append failed'); }
  if (revision !== c.snapshot.revision) throw new ArchiveRevisionConflictError();
  c.appended.push(structuredClone(items));
  c.snapshot = { ...c.snapshot, workspace: { ...c.snapshot.workspace, items: [...c.snapshot.workspace.items, ...structuredClone(items)] }, revision: revision + 1 };
}
export async function uploadDriveFile(file, kind, sha256) { const c = s(); c.uploads.push(file.name); return { id: 'mockupload_' + String(c.uploads.length).padStart(4, '0'), name: file.name, mimeType: file.type, size: String(file.size), sha256 }; }
export async function trashDriveFile() {}
export async function validateDriveUploadFile(file) { return file.type || 'application/octet-stream'; }
export async function sha256(bytes) { const d = bytes instanceof Uint8Array ? new Uint8Array(bytes).buffer : bytes; return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', d)), x => x.toString(16).padStart(2, '0')).join(''); }
`;
const dir = await mkdtemp(join(tmpdir(), 'evidence-research-'));
test.after(() => rm(dir, { recursive: true, force: true }));
async function bundle(entry, plugins = []) {
  const out = await build({ entryPoints: [entry], absWorkingDir: root, bundle: true, platform: 'browser', format: 'esm', write: false, plugins });
  const file = join(dir, entry.replace(/\W/g, '_') + '.mjs'); await writeFile(file, out.outputFiles[0].contents); return import(pathToFileURL(file).href);
}
const isolate = [{ name: 'iso', setup(b) { b.onResolve({ filter: /^\.\/(?:store|drive)$/ }, () => ({ path: 'rt', namespace: 'iso' })); b.onLoad({ filter: /.*/, namespace: 'iso' }, () => ({ contents: runtime, loader: 'js' })); } }];
const { readEvidenceImportFile, applyEvidenceImport } = await bundle('src/free/evidence-import.ts', isolate);
const { automaticEvidencePlan } = await bundle('src/free/evidence-approval.ts', isolate);
const { normalizeDocumentRecord } = await bundle('src/free/normalize.ts');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

const report = new TextEncoder().encode('synthetic research report');
const other = new TextEncoder().encode('synthetic unrelated form');
async function packageFile(researchItems, extraManifest = {}) {
  const docs = [{ id: 'doc_report', name: '가상 연구보고서.hwpx', bytes: report }, { id: 'doc_form', name: '가상 서식.hwp', bytes: other }];
  const documents = docs.map(d => ({ ...normalizeDocumentRecord({ id: d.id, name: d.name, size: d.bytes.length, mime: 'application/octet-stream', createdAt: '2026-12-09T00:00:00.000Z', recordIds: [] }), recordIds: [], sha256: sha(d.bytes), filePath: `originals/${d.id}.${d.name.split('.').pop()}` }));
  const zip = new JSZip();
  zip.file('manifest.json', JSON.stringify({ format: 'career-archive', version: 1, evidenceImport: { format: 'career-evidence-import', version: 1, newCareerIds: [], ...(researchItems ? { researchItems } : {}), ...extraManifest }, careers: [], documents }));
  for (const d of docs) zip.file(`originals/${d.id}.${d.name.split('.').pop()}`, d.bytes);
  return new File([await zip.generateAsync({ type: 'uint8array' })], 'p.zip', { type: 'application/zip' });
}
const item = { documentId: 'doc_report', itemId: 'research_test_report', title: '가상 연구보고서', researchType: '보고서', eventName: '가상 연구대회', date: '2026', summary: '요약', tags: ['가상'] };
function fresh() { globalThis[key] = { snapshot: { careers: [], documents: [], workspace: { schemaVersion: 1, items: [], links: [] }, revision: 1, activeVersion: 'v1' }, uploads: [], appended: [] }; return globalThis[key]; }
async function run(file, allowResearch = true) {
  const prepared = await readEvidenceImportFile(file);
  const plan = automaticEvidencePlan(prepared, globalThis[key].snapshot.careers, false, false, true, false);
  return applyEvidenceImport(prepared, { approvedLinks: plan.links, approvedNewCareerIds: [], requireMatchingCareerDetails: true, automaticDocumentsOnly: true, allowAutomaticResearch: allowResearch });
}

test('an approved research package stores originals and places only listed ones in the research library', async () => {
  const state = fresh();
  const result = await run(await packageFile([item]));
  assert.equal(result.added, 2); assert.equal(result.researchAdded, 1);
  assert.equal(state.snapshot.documents.length, 2);
  const [placed] = state.snapshot.workspace.items;
  assert.equal(state.snapshot.workspace.items.length, 1);
  assert.equal(placed.purpose, 'research'); assert.equal(placed.researchType, '보고서'); assert.equal(placed.title, '가상 연구보고서');
  assert.deepEqual(placed.sourceFile, { name: '가상 연구보고서.hwpx', size: report.length, sha256: sha(report) });
  assert.equal(placed.format, 'HWP'); assert.equal(placed.fileUrl, '');
  const replay = await run(await packageFile([item]));
  assert.equal(replay.added, 0); assert.equal(replay.researchDuplicates, 1); assert.equal(state.snapshot.workspace.items.length, 1);
});

test('a failed research step is completed by opening the same link again', async () => {
  const state = fresh(); state.failAppend = true;
  await assert.rejects(run(await packageFile([item])), /append failed/);
  assert.equal(state.snapshot.documents.length, 2); assert.equal(state.snapshot.workspace.items.length, 0);
  const retry = await run(await packageFile([item]));
  assert.equal(retry.added, 0); assert.equal(retry.researchAdded, 1); assert.equal(state.uploads.length, 2);
});

test('research entries need the separate approval and an existing manual entry is kept', async () => {
  const state = fresh();
  const result = await run(await packageFile([item]), false);
  assert.equal(result.added, 2); assert.equal(result.researchAdded, undefined); assert.equal(state.snapshot.workspace.items.length, 0);
  const manual = { id: 'manual_entry', kind: 'material', purpose: 'research', researchType: '참고자료', title: '직접 넣은 자료', tags: [], createdAt: '', updatedAt: '', ownership: 'created', author: '', eventName: '', date: '', audience: [], format: 'HWP', fileUrl: '', summary: '', sourceFile: { name: 'x.hwpx', size: report.length, sha256: sha(report) } };
  state.snapshot.workspace.items.push(manual);
  const again = await run(await packageFile([item]));
  assert.equal(again.researchDuplicates, 1); assert.deepEqual(state.snapshot.workspace.items, [manual]);
  await assert.rejects(applyEvidenceImport(await readEvidenceImportFile(await packageFile([item])), { approvedLinks: { doc_report: [], doc_form: [] }, allowAutomaticResearch: true }), /공문 원본만/);
});

test('invalid research entries are rejected before any write', async () => {
  for (const bad of [[{ ...item, documentId: 'missing' }], [{ ...item, researchType: '계획서' }], [{ ...item, itemId: 'bad id!' }], [item, { ...item, itemId: 'other' }], [{ ...item, extra: 1 }], [{ ...item, title: ' ' }], [{ ...item, date: '26' }]])
    await assert.rejects(readEvidenceImportFile(await packageFile(bad)), /연구자료 정보/);
});
