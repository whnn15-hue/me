/** Exact archive fingerprints approved for automatic additive saving by the
 * owner in chat. No original documents or decryption keys belong here. */
export const approvedEvidenceArchives: readonly string[] = Object.freeze([
  // The earlier three-file batch was superseded by the owner's separate-career correction.
]);

/** Exact batches approved only to add originals, without creating or editing
 * careers or their links. These permissions cannot be combined with the lists below. */
export const approvedEvidenceDocumentArchives: readonly string[] = Object.freeze([
  // The 2026-11-16 originals-only batch was superseded by the two new careers.
  // The 2026-11-23 originals-only batch was replaced by the title-match batch at the owner's request.
  // 2026-12-09: owner asked to put the two research contest reports and the practice-case manuscript in 연구자료
  // (not careers); the invited-teacher application is an unlinked original.
  "4af0fc6253343a442c8adc2f7463f32d95d379b0a178d0f617c9976f4c536592",
  "d7ed83d96dd0789a9b463ad90abbf66296bc1dbc853e947c6b3abe5053865b50",
]);

/** Exact batches approved to attach originals to an existing career whose live ID
 * is unknown: the single current career with the same title in the same year.
 * Never creates, renames or edits careers; ambiguity stops automatic saving. */
/** Document-only batches that may also place their originals in the research library
 * (연구자료). Every hash here must also be in approvedEvidenceDocumentArchives. */
export const approvedEvidenceResearchArchives: readonly string[] = Object.freeze([
  // 2026-12-09: digital education contest report + Daegu future school practice-case manuscript.
  "4af0fc6253343a442c8adc2f7463f32d95d379b0a178d0f617c9976f4c536592",
  // 2026-12-09: class innovation contest report (the application in the same batch stays a plain original).
  "d7ed83d96dd0789a9b463ad90abbf66296bc1dbc853e947c6b3abe5053865b50",
]);

export const approvedEvidenceTitleMatchArchives: readonly string[] = Object.freeze([
  // 2026-12-01: owner sent the Daegu preliminary 3rd-grade certificate for the existing 2026 digital education research contest career.
  "712dd6f7e46a33f027dec11095b59b5707e1250791f70734ba41d4b24ef53fe1",
  // 2026-12-01: owner sent the 대상 certificate for the existing 2026 math explorer short-form contest career.
  "aef7ffca84a04968f171b20021efcc9359555eb34470cf62c151d47b0a77eae8",
  // 2026-11-23: owner asked to attach the 2022 Wednesday training notice, guide and card news
  // automatically to the existing 2022 career "수요연수회: 에듀테크 관련".
  "1fab10e2b35ba8f6351868f5c28557c6d8a3c8ef8ae29192d87690e3b6b831ec",
]);

/** Separately approved batches may also add the reviewed new career records. */
export const approvedEvidenceNewCareerArchives: readonly string[] = Object.freeze([
  // 2026-12-31: owner sent two award certificates (class innovation contest, policy short-form video contest).
  "cd7656e55656f4b3339ac91175b3f110c9f393f0e7f0db777a24aca138ebf999",
  // 2026-12-29: owner sent the bookstore link of a co-authored ebook; saved product page as evidence.
  "15d8c220cdb02154494fd9074a21a930676c1628af1fd44021a35d01522241bd",
  // 2026-12-22: owner sent the 2027 elementary KB support team selection notice + member list.
  "b9adbe8a727b636bdb9258b5660085a9a77bd72922bce1070aaf05bda20185f6",
  // 2026-12-18: owner sent the 2026 game culture class research collaboration teacher selection notice + plan + program guide.
  "004def87d69d8a81f8210087da88d3cb2903c708a8cb8c6adfed5a5bccf27eb7",
  // 2026-12-09: owner sent the 2026 Daegu future school class leader (1st cohort) meeting notice + member list.
  "09d5d42721edf029daee06c9e45c8d1efbe6012690fc76a61dd361ada11e7dd5",
  // 2026-12-07: owner sent the 2026 teacher reading PLC (책축제 지원, representative) result-submission notice + team list.
  "8b8f1aa776ac33781a972ee1585455a77df80e06a3ef74a26028787612d8b79a",
  // 2026-12-02: owner sent the 2026 Daegu future school practice contest result (notice + selection list).
  "76674b0a4016bc3cbead7191834936410f8ab519bad22ab74860669c62ebb1a6",
  // 2026-11-25: owner asked to add the 2026 school democracy teacher research group selection (notice + result).
  "167023b304eb40dffa450278b5971f6ab37f425544a77dd8bfe712d6348f6e0e",
  // 2026-11-24: owner asked to add the 2026 Dalseong gifted education curriculum committee appointment (notice + member list).
  "495f08f1b85b4524f6a2d4d9bd4b0d09939b70b719bdaa9e4a9ddee4126fcd89",
  // The 2026-11-23 new-career batch was retired: the owner already has this lecture as an existing career.
  // 2026-11-18: owner asked to add the 2026 weekend family AI·SW lecture appointment (notice + roster).
  "b960dca824955e6b031364646215dced671eb2b892d68a93fdccc1ccdb6a541b",
  // 2026-11-16: two owner-confirmed new careers with their unchanged PDF evidence.
  "d0e2193660b98336e9e8fc60cf13da858c184cc0b4e3c586f88cd6dc3e213e6c",
  // 2026-11-13: reviewed scans plus the preceding committee originals.
  "d78e5367b9154010410c5bf9661f05f8fe9e73d58884d4a09510edaf00c0d2a6",
  "e1dd2e4292291f1459dcfd98410be165041bdf4843932daa393b7ad34f36f73a",
  "5697eda36013ab2bb6465e481f9237d9b7a59986f8f18af00e4ec305821c2bc4",
  "ca39aad9c1d9e645241a8cc5d05d4aedad9383e497bd04355b43d68a1e465cf6",
]);

/** Only these reviewed batches may apply source-backed career corrections. */
export const approvedEvidenceDetailArchives: readonly string[] = Object.freeze([
  // 2026-12-31: owner sent two award certificates (class innovation contest, policy short-form video contest).
  "cd7656e55656f4b3339ac91175b3f110c9f393f0e7f0db777a24aca138ebf999",
  // 2026-12-01: same 3rd-grade certificate batch; appends the certificate note only.
  "712dd6f7e46a33f027dec11095b59b5707e1250791f70734ba41d4b24ef53fe1",
  // 2026-12-01: same certificate batch; sets the award date and appends the certificate note (title untouched).
  "aef7ffca84a04968f171b20021efcc9359555eb34470cf62c151d47b0a77eae8",
  "d78e5367b9154010410c5bf9661f05f8fe9e73d58884d4a09510edaf00c0d2a6",
  "e1dd2e4292291f1459dcfd98410be165041bdf4843932daa393b7ad34f36f73a",
  // 2026-11-12: owner requested institutions and dates from the 13 supplied originals.
  "f6177b3b7eb9c1e41c6939ee4b0faa4d58cf2c9bbe20a4b38466db3d3267ee1f",
  // 32 additional originals, source-checked corrections, and one new meeting.
  "ca39aad9c1d9e645241a8cc5d05d4aedad9383e497bd04355b43d68a1e465cf6",
]);

/** Exact, owner-reviewed corrections may detach only the specified old link.
 * Originals and unrelated career connections always remain intact. */
export const approvedEvidenceLinkArchives: readonly string[] = Object.freeze([
  "d78e5367b9154010410c5bf9661f05f8fe9e73d58884d4a09510edaf00c0d2a6",
  "e1dd2e4292291f1459dcfd98410be165041bdf4843932daa393b7ad34f36f73a",
]);
