// Ordered so adjacent tiers get clearly different hues (chart-1 and chart-2 are both blue).
const COLORS = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-5)', 'var(--chart-4)', 'var(--chart-2)'];

/** Colour for the i-th tier; shared by the server-rendered table and the client donut. */
export const tierColor = (i: number) => COLORS[i % COLORS.length];
