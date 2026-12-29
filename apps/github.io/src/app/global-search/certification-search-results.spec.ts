import { portfolioData } from '../../test-support/render-with-portfolio-data';
import { createCertificationSearchResults } from './certification-search-results';

const { certifications } = portfolioData;
const cka = certifications.filter(({ id }) => id === 'cka');

describe('createCertificationSearchResults', () => {
  it('creates external certification destinations in the Certifications group', () => {
    const [result] = createCertificationSearchResults(cka);

    expect(result).toMatchObject({
      id: 'certification:cka',
      label: 'CKA',
      href: 'https://example.test/certificates/cka.pdf',
      group: 'Certifications',
    });
    expect(result).not.toHaveProperty('certification');
  });

  it('preserves certification metadata and skill matching data', () => {
    const [result] = createCertificationSearchResults(cka);

    expect(result.keywords).toEqual([
      cka[0].metadata?.name,
      'LF-example-cka',
      '2025-02-20',
      'Kubernetes',
    ]);
  });
});
