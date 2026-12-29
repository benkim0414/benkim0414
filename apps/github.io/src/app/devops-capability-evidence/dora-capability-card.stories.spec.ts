import { portfolioData } from '../../test-support/render-with-portfolio-data';
import meta, {
  ContinuousDelivery,
  ContinuousIntegration,
  DeploymentAutomation,
  DocumentationQuality,
  FlexibleInfrastructure,
  MobileCompact,
  MonitoringAndObservability,
  PervasiveSecurity,
  TestAutomation,
  TrunkBasedDevelopment,
  VersionControl,
  WrappingStress,
} from './dora-capability-card.stories';

const { capabilities, capabilityScores, evidenceItems } = portfolioData;

describe('DoraCapabilityCard stories', () => {
  it('sets a mobile viewport for compact disclosure review', () => {
    expect(MobileCompact.globals?.viewport).toEqual({
      value: 'mobile1',
      isRotated: false,
    });
  });

  it('uses the synthetic evidence and scores for each story', () => {
    expect(meta.args?.evidence).toEqual(evidenceItems);
    expect(meta.args?.scores).toEqual(capabilityScores);
  });

  it.each([
    ['continuous-delivery', ContinuousDelivery],
    ['deployment-automation', DeploymentAutomation],
    ['continuous-integration', ContinuousIntegration],
    ['test-automation', TestAutomation],
    ['monitoring-observability', MonitoringAndObservability],
    ['flexible-infrastructure', FlexibleInfrastructure],
    ['pervasive-security', PervasiveSecurity],
    ['trunk-based-development', TrunkBasedDevelopment],
    ['documentation-quality', DocumentationQuality],
    ['version-control', VersionControl],
  ] as const)('shows the %s capability with the shared data', (key, story) => {
    const args = { ...meta.args, ...story.args };
    const capability = capabilities.find((entry) => entry.key === key);

    expect(capability).toBeDefined();
    expect(args.capability).toEqual(capability);
    expect(args.description).toBe(capability?.description);
    expect(story.args?.evidence).toBeUndefined();
    expect(story.args?.scores).toBeUndefined();
  });

  it('adds one evidence item for the wrapping review', () => {
    expect(WrappingStress.args?.evidence).toHaveLength(
      evidenceItems.length + 1,
    );
    expect(WrappingStress.args?.scores).toBeUndefined();
  });
});
