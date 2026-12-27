import type {
  Skill,
  SkillCategory,
  SkillCertification,
} from '../../records/skill.ts';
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
  'skills',
  'skill_categories',
  'skill_keywords',
  'skill_certifications',
  'skill_certification_skills',
] as const;

const certificationFromRows = (
  skillId: string,
  certificationRows: readonly Row[],
  certificationSkillRows: readonly Row[],
): SkillCertification[] =>
  byPosition(certificationRows)
    .filter((row) => row.skill_id === skillId)
    .map((row) => {
      const position = integer(row, 'position');
      const skills = byPosition(certificationSkillRows)
        .filter(
          (skillRow) =>
            skillRow.skill_id === skillId &&
            integer(skillRow, 'certification_position') === position,
        )
        .map((skillRow) => text(skillRow, 'skill'));
      const citationIcon = optionalText(row, 'citation_icon');
      const hasMetadata = flag(row, 'has_metadata');

      return {
        title: text(row, 'title'),
        url: text(row, 'url'),
        skills,
        expiresAt: text(row, 'expires_at'),
        ...(citationIcon === undefined ? {} : { citationIcon }),
        ...(hasMetadata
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

export const skillMapper: CollectionMapper<Skill> = {
  collection: 'skills',
  table: 'skills',
  primaryKey: 'id',
  tables,
  ownerColumns: {
    skill_categories: 'skill_id',
    skill_keywords: 'skill_id',
    skill_certifications: 'skill_id',
    skill_certification_skills: 'skill_id',
  },
  toRows(record, position) {
    const rowSet: RowSet = {
      skills: [
        {
          id: record.id,
          position,
          name: record.name,
          description: record.description,
          primary_use: record.primaryUse,
          confidence: record.confidence,
          icon_slug: record.iconSlug,
          has_certifications: booleanValue(
            record.certifications !== undefined,
          ),
        },
      ],
      skill_categories: record.categories.map((category, index) => ({
        skill_id: record.id,
        position: index,
        category,
      })),
      skill_keywords: record.keywords.map((keyword, index) => ({
        skill_id: record.id,
        position: index,
        keyword,
      })),
      skill_certifications: [],
      skill_certification_skills: [],
    };

    if (record.certifications !== undefined) {
      record.certifications.forEach((certification, certificationIndex) => {
        rowSet.skill_certifications.push({
          skill_id: record.id,
          position: certificationIndex,
          title: certification.title,
          url: certification.url,
          expires_at: certification.expiresAt,
          citation_icon: certification.citationIcon ?? null,
          has_metadata: booleanValue(certification.metadata !== undefined),
          metadata_id: certification.metadata?.id ?? null,
          metadata_name: certification.metadata?.name ?? null,
          metadata_completed_at: certification.metadata?.completedAt ?? null,
        });

        certification.skills.forEach((skill, skillIndex) => {
          rowSet.skill_certification_skills.push({
            skill_id: record.id,
            certification_position: certificationIndex,
            position: skillIndex,
            skill,
          });
        });
      });
    }

    return rowSet;
  },
  fromRows(rows) {
    const categoryRows = rowsFor(rows, 'skill_categories');
    const keywordRows = rowsFor(rows, 'skill_keywords');
    const certificationRows = rowsFor(rows, 'skill_certifications');
    const certificationSkillRows = rowsFor(
      rows,
      'skill_certification_skills',
    );

    return byPosition(rowsFor(rows, 'skills')).map((row) => {
      const id = text(row, 'id');
      const categories = byPosition(categoryRows)
        .filter((categoryRow) => categoryRow.skill_id === id)
        .map((categoryRow) => text(categoryRow, 'category') as SkillCategory);
      const keywords = byPosition(keywordRows)
        .filter((keywordRow) => keywordRow.skill_id === id)
        .map((keywordRow) => text(keywordRow, 'keyword'));
      const skill: Skill = {
        id,
        name: text(row, 'name'),
        description: text(row, 'description'),
        categories,
        primaryUse: text(row, 'primary_use'),
        confidence: integer(row, 'confidence'),
        iconSlug: text(row, 'icon_slug'),
        keywords,
      };

      if (flag(row, 'has_certifications')) {
        return {
          ...skill,
          certifications: certificationFromRows(
            id,
            certificationRows,
            certificationSkillRows,
          ),
        };
      }

      return skill;
    });
  },
};
