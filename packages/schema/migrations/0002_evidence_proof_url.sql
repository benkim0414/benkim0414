-- The 0001 evidence table had no column for the proofUrl field, so the tables
-- lost it. The snapshot row still holds each value. Copy the values from there.
ALTER TABLE evidence ADD COLUMN proof_url TEXT;

UPDATE evidence
SET proof_url = json_extract(record.value, '$.proofUrl')
FROM snapshots, json_each(snapshots.data, '$.collections.evidence') AS record
WHERE snapshots.id = 1
  AND json_extract(record.value, '$.id') = evidence.id
  AND json_extract(record.value, '$.proofUrl') IS NOT NULL;
