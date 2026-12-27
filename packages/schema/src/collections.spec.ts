import {
  collectionDefinitions,
  collectionNames,
  getCollectionDefinition,
} from './collections.ts';

describe('collection registry', () => {
  it('registers all twelve collections with their id fields', () => {
    expect(
      Object.fromEntries(
        collectionDefinitions.map(({ name, idField }) => [name, idField]),
      ),
    ).toEqual({
      skills: 'id',
      'highlighted-skills': 'skillId',
      certifications: 'id',
      experiences: 'id',
      projects: 'id',
      'skill-details': 'skillId',
      initiatives: 'id',
      capabilities: 'key',
      evidence: 'id',
      'capability-projections': 'capabilityKey',
      'roadmap-nodes': 'id',
      'roadmap-gaps': 'nodeId',
    });
  });

  it('exposes the same names and resolves each definition', () => {
    expect(collectionNames).toHaveLength(12);

    for (const name of collectionNames) {
      expect(getCollectionDefinition(name).name).toBe(name);
    }
  });
});