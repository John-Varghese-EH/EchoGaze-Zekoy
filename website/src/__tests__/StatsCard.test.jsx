import { render, screen } from '@testing-library/react';
import StatsCard from '../components/StatsCard';

// Dummy icon component for testing
const MockIcon = () => <svg data-testid="mock-icon" />;

describe('StatsCard Component', () => {
  it('renders the label correctly', () => {
    render(<StatsCard icon={MockIcon} label="Total Users" value="1000" />);
    expect(screen.getByText('Total Users')).toBeInTheDocument();
  });

  it('renders the trend badge when provided', () => {
    render(
      <StatsCard
        icon={MockIcon}
        label="Growth"
        value="15"
        trend="+5%"
        isPositive={true}
      />
    );
    expect(screen.getByText('+5%')).toBeInTheDocument();
  });
});
