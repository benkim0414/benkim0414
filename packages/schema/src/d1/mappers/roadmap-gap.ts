import type { RoadmapGap } from '../../records/roadmap-gap.ts';
import {
  byPosition,
  rowsFor,
  text,
  type CollectionMapper,
  type RowSet,
} from './types.ts';

const tables = [
  'roadmap_gaps',
  'roadmap_gap_recommended_items',
] as const;

export const roadmapGapMapper: CollectionMapper<RoadmapGap> = {
  collection: 'roadmap-gaps',
  table: 'roadmap_gaps',
  primaryKey: 'node_id',
  tables,
  ownerColumns: {
    roadmap_gap_recommended_items: 'node_id',
  },
  toRows(record, position) {
    const rowSet: RowSet = {
      roadmap_gaps: [
        {
          node_id: record.nodeId,
          position,
        },
      ],
      roadmap_gap_recommended_items: record.recommendedItems.map(
        (item, index) => ({
          node_id: record.nodeId,
          position: index,
          item,
        }),
      ),
    };

    return rowSet;
  },
  fromRows(rows) {
    const itemRows = rowsFor(rows, 'roadmap_gap_recommended_items');

    return byPosition(rowsFor(rows, 'roadmap_gaps')).map((row) => {
      const nodeId = text(row, 'node_id');
      const recommendedItems = byPosition(itemRows)
        .filter((itemRow) => itemRow.node_id === nodeId)
        .map((itemRow) => text(itemRow, 'item'));

      return {
        nodeId,
        recommendedItems,
      };
    });
  },
};
