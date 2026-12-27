import type { Certification } from '../../records/certification.ts';
import type { RoadmapNode } from '../../records/roadmap-node.ts';
import {
  booleanValue,
  byPosition,
  flag,
  integer,
  optionalText,
  rowsFor,
  text,
  type CollectionMapper,
  type Row,
  type RowSet,
} from './types.ts';

const tables = [
  'roadmap_nodes',
  'roadmap_node_skills',
  'roadmap_node_certifications',
  'roadmap_node_certification_skills',
  'roadmap_node_evidence_skill_tokens',
  'roadmap_node_covered_concepts',
] as const;

const relatedRows = (rows: readonly Row[], nodeId: string): Row[] =>
  byPosition(rows).filter((row) => row.node_id === nodeId);

const certificationsFromRows = (
  nodeId: string,
  certificationRows: readonly Row[],
  certificationSkillRows: readonly Row[],
): Certification[] =>
  byPosition(certificationRows)
    .filter((row) => row.node_id === nodeId)
    .map((row) => {
      const position = integer(row, 'position');
      const citationIcon = optionalText(row, 'citation_icon');
      const skills = byPosition(certificationSkillRows)
        .filter(
          (skillRow) =>
            skillRow.node_id === nodeId &&
            integer(skillRow, 'certification_position') === position,
        )
        .map((skillRow) => text(skillRow, 'skill'));

      return {
        id: text(row, 'certification_id'),
        title: text(row, 'title'),
        url: text(row, 'url'),
        skills,
        expiresAt: text(row, 'expires_at'),
        ...(citationIcon === undefined ? {} : { citationIcon }),
        ...(flag(row, 'has_metadata')
          ? {
              metadata: {
                id: text(row, 'metadata_id'),
                name: text(row, 'metadata_name'),
                completedAt: text(row, 'metadata_completed_at'),
              },
            }
          : {}),
      };
    });

export const roadmapNodeMapper: CollectionMapper<RoadmapNode> = {
  collection: 'roadmap-nodes',
  table: 'roadmap_nodes',
  primaryKey: 'id',
  tables,
  ownerColumns: {
    roadmap_node_skills: 'node_id',
    roadmap_node_certifications: 'node_id',
    roadmap_node_certification_skills: 'node_id',
    roadmap_node_evidence_skill_tokens: 'node_id',
    roadmap_node_covered_concepts: 'node_id',
  },
  toRows(record, position) {
    const rowSet: RowSet = {
      roadmap_nodes: [
        {
          id: record.id,
          position,
          title: record.title,
          description: record.description,
          has_skills: booleanValue(record.skills !== undefined),
          has_certifications: booleanValue(
            record.certifications !== undefined,
          ),
          has_evidence_skill_tokens: booleanValue(
            record.evidenceSkillTokens !== undefined,
          ),
          has_covered_roadmap_concepts: booleanValue(
            record.coveredRoadmapConcepts !== undefined,
          ),
        },
      ],
      roadmap_node_skills: (record.skills ?? []).map((skill, index) => ({
        node_id: record.id,
        position: index,
        skill,
      })),
      roadmap_node_certifications: [],
      roadmap_node_certification_skills: [],
      roadmap_node_evidence_skill_tokens: (
        record.evidenceSkillTokens ?? []
      ).map((token, index) => ({
        node_id: record.id,
        position: index,
        token,
      })),
      roadmap_node_covered_concepts: (
        record.coveredRoadmapConcepts ?? []
      ).map((concept, index) => ({
        node_id: record.id,
        position: index,
        concept,
      })),
    };

    if (record.certifications !== undefined) {
      record.certifications.forEach(
        (certification, certificationIndex) => {
          rowSet.roadmap_node_certifications.push({
            node_id: record.id,
            position: certificationIndex,
            certification_id: certification.id,
            title: certification.title,
            url: certification.url,
            expires_at: certification.expiresAt,
            citation_icon: certification.citationIcon ?? null,
            has_metadata: booleanValue(
              certification.metadata !== undefined,
            ),
            metadata_id: certification.metadata?.id ?? null,
            metadata_name: certification.metadata?.name ?? null,
            metadata_completed_at:
              certification.metadata?.completedAt ?? null,
          });

          certification.skills.forEach((skill, skillIndex) => {
            rowSet.roadmap_node_certification_skills.push({
              node_id: record.id,
              certification_position: certificationIndex,
              position: skillIndex,
              skill,
            });
          });
        },
      );
    }

    return rowSet;
  },
  fromRows(rows) {
    const skillRows = rowsFor(rows, 'roadmap_node_skills');
    const certificationRows = rowsFor(
      rows,
      'roadmap_node_certifications',
    );
    const certificationSkillRows = rowsFor(
      rows,
      'roadmap_node_certification_skills',
    );
    const tokenRows = rowsFor(
      rows,
      'roadmap_node_evidence_skill_tokens',
    );
    const conceptRows = rowsFor(
      rows,
      'roadmap_node_covered_concepts',
    );

    return byPosition(rowsFor(rows, 'roadmap_nodes')).map((row) => {
      const id = text(row, 'id');
      const node: RoadmapNode = {
        id,
        title: text(row, 'title'),
        description: text(row, 'description'),
        ...(flag(row, 'has_skills')
          ? {
              skills: relatedRows(skillRows, id).map((skillRow) =>
                text(skillRow, 'skill'),
              ),
            }
          : {}),
        ...(flag(row, 'has_certifications')
          ? {
              certifications: certificationsFromRows(
                id,
                certificationRows,
                certificationSkillRows,
              ),
            }
          : {}),
        ...(flag(row, 'has_evidence_skill_tokens')
          ? {
              evidenceSkillTokens: relatedRows(tokenRows, id).map(
                (tokenRow) => text(tokenRow, 'token'),
              ),
            }
          : {}),
        ...(flag(row, 'has_covered_roadmap_concepts')
          ? {
              coveredRoadmapConcepts: relatedRows(conceptRows, id).map(
                (conceptRow) => text(conceptRow, 'concept'),
              ),
            }
          : {}),
      };

      return node;
    });
  },
};
