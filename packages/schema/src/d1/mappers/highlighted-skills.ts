import type { HighlightedSkill } from '../../records/highlighted-skills.ts';
import {
  byPosition,
  rowsFor,
  text,
  type CollectionMapper,
} from './types.ts';

const tables = ['highlighted_skills'] as const;

export const highlightedSkillMapper: CollectionMapper<HighlightedSkill> = {
  collection: 'highlighted-skills',
  table: 'highlighted_skills',
  primaryKey: 'skill_id',
  tables,
  ownerColumns: {},
  toRows(record, position) {
    return {
      highlighted_skills: [
        {
          skill_id: record.skillId,
          position,
        },
      ],
    };
  },
  fromRows(rows) {
    return byPosition(rowsFor(rows, 'highlighted_skills')).map((row) => ({
      skillId: text(row, 'skill_id'),
    }));
  },
};
