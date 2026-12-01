import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = new URL('..', import.meta.url).pathname;
async function load() {
  const out = await build({ entryPoints: ['src/free/evidence-approval.ts'], absWorkingDir: root, bundle: true, platform: 'node', format: 'esm', write: false });
  const dir = await mkdtemp(join(tmpdir(), 'title-match-')); const file = join(dir, 'approval.mjs');
  await writeFile(file, out.outputFiles[0].contents);
  try { return await import(pathToFileURL(file).href); } finally { await rm(dir, { recursive: true, force: true }); }
}
const career = (id, title, startDate) => ({ id, title, startDate, organization: '', documentIds: [] });
const prepared = (careers, extra = {}) => ({
  format: 'career-evidence-import', version: 1, newCareerIds: [], careers,
  documents: [{ id: 'doc_a', recordIds: [careers[0]?.id].filter(Boolean) }, { id: 'doc_b', recordIds: [careers[0]?.id].filter(Boolean) }], ...extra,
});
const archived = career('archive_only_id', '수요연수회: 에듀테크 관련', '2022-09-28');

test('title-match approval attaches to the single same-title career of that year', async () => {
  const { automaticEvidencePlan } = await load();
  const live = [career('live_1', '수요연수회:에듀테크 관련', '2022'), career('live_2', '수요연수회: 에듀테크 관련', '2023-05-01'), career('live_3', '다른 연수', '2022-09-28')];
  const plan = automaticEvidencePlan(prepared([archived]), live, false, false, false, true);
  assert.deepEqual(plan, { links: { doc_a: ['live_1'], doc_b: ['live_1'] }, newCareerIds: [], careerTargets: { archive_only_id: 'live_1' } });
  // Full-width punctuation still matches.
  assert.deepEqual(automaticEvidencePlan(prepared([archived]), [career('fw', '수요연수회： 에듀테크 관련', '2022-09-01')], false, false, false, true).links.doc_a, ['fw']);
});

test('title-match approval stops on ambiguity, absence or broader requests', async () => {
  const { automaticEvidencePlan } = await load();
  const one = [career('live_1', '수요연수회: 에듀테크 관련', '2022-09-28')];
  assert.equal(automaticEvidencePlan(prepared([archived]), [...one, career('live_x', '수요연수회: 에듀테크 관련', '2022-10-05')], false, false, false, true), null, 'two candidates');
  assert.equal(automaticEvidencePlan(prepared([archived]), [career('live_y', '수요연수회: 에듀테크 관련', '2021-09-28')], false, false, false, true), null, 'other year');
  assert.equal(automaticEvidencePlan(prepared([archived]), [], false, false, false, true), null, 'missing');
  assert.equal(automaticEvidencePlan(prepared([{ ...archived, startDate: '' }]), one, false, false, false, true), null, 'no archived year');
  assert.equal(automaticEvidencePlan(prepared([archived], { newCareerIds: ['archive_only_id'] }), one, false, false, false, true), null, 'cannot create');
  assert.equal(automaticEvidencePlan(prepared([archived]), one, true, false, false, true), null, 'cannot combine with new careers');
  assert.deepEqual(automaticEvidencePlan(prepared([archived]), one, false, true, false, true).careerTargets, { archive_only_id: 'live_1' }, 'a details approval alone adds nothing');
  assert.equal(automaticEvidencePlan(prepared([archived]), one, false, false, true, true), null, 'cannot combine with document-only');
  assert.equal(automaticEvidencePlan(prepared([archived]), one), null, 'without the approval an unknown ID never matches by title');
  assert.equal(automaticEvidencePlan(prepared([]), one, false, false, false, true), null, 'documents must name a career');
});

test('keyword match finds the single career of that year whose title has every keyword', async () => {
  const { automaticEvidencePlan } = await load();
  const archivedAward = career('archive_award', '가상 수상 기록', '2026');
  const match = { careerId: 'archive_award', year: '2026', titleIncludes: ['수학탐험대', '공모'] };
  const live = [career('award', "2026 '똑똑! 수학탐험대' 활용 숏폼 공모전 입상", '2026'), career('plan', '수학탐험대 디지털 교구 활용사례집 제작', '2026-05-01'), career('old', '수학탐험대 공모전', '2025')];
  const plan = automaticEvidencePlan(prepared([archivedAward], { careerMatches: [match] }), live, false, false, false, true);
  assert.deepEqual(plan.links, { doc_a: ['award'], doc_b: ['award'] }); assert.deepEqual(plan.careerTargets, { archive_award: 'award' });
  assert.equal(automaticEvidencePlan(prepared([archivedAward], { careerMatches: [match] }), [...live, career('dup', '수학탐험대 숏폼 공모 2차', '2026-12-01')], false, false, false, true), null, 'two candidates');
  assert.equal(automaticEvidencePlan(prepared([archivedAward], { careerMatches: [match] }), live.slice(1), false, false, false, true), null, 'none');
  assert.equal(automaticEvidencePlan(prepared([archivedAward], { careerMatches: [match] }), live), null, 'needs the title-match approval');
  const details = [{ careerId: 'archive_award', sourceDocumentIds: ['doc_a'], note: '증빙' }];
  assert.equal(automaticEvidencePlan(prepared([archivedAward], { careerMatches: [match], careerDetails: details }), live, false, false, false, true), null, 'details need their own approval');
  assert.deepEqual(automaticEvidencePlan(prepared([archivedAward], { careerMatches: [match], careerDetails: details }), live, false, true, false, true).careerTargets, { archive_award: 'award' });
  assert.equal(automaticEvidencePlan(prepared([archivedAward], { careerMatches: [match], careerDetails: [{ ...details[0], title: { before: 'a', after: 'b' } }] }), live, false, true, false, true), null, 'never renames a matched career');
});
