import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { AreaChart } from '@/components/charts/area-chart';
import { BarChart, BarList } from '@/components/charts/bar-chart';
import { DonutChart } from '@/components/charts/donut-chart';
import { Sparkline } from '@/components/charts/sparkline';

test('donut chart lists every slice with its share and the total', async () => {
  const screen = await render(
    <DonutChart
      caption="Members by role"
      centerLabel="members"
      emptyLabel="Nothing"
      slices={[
        { key: 'a', label: 'Owner', tone: 'brand', value: 1 },
        { key: 'b', label: 'Member', tone: 'teal', value: 3 },
      ]}
    />,
  );

  await expect.element(screen.getByText('Owner')).toBeVisible();
  await expect.element(screen.getByText('25%')).toBeVisible();
  await expect.element(screen.getByText('75%')).toBeVisible();
  await expect.element(screen.getByText('4', { exact: true })).toBeVisible();
});

test('donut chart shows the empty label when there is no data', async () => {
  const screen = await render(
    <DonutChart
      caption="Members by role"
      centerLabel="members"
      emptyLabel="Nothing yet"
      slices={[{ key: 'a', label: 'Owner', tone: 'brand', value: 0 }]}
    />,
  );

  await expect.element(screen.getByText('Nothing yet')).toBeVisible();
});

test('area chart exposes its data as a table for assistive tech', async () => {
  const screen = await render(
    <AreaChart
      caption="Growth"
      labels={['Mon', 'Tue']}
      tickLabels={['Mon', 'Tue']}
      series={[{ key: 'users', label: 'Users', tone: 'brand', values: [2, 5] }]}
    />,
  );

  expect(screen.getByRole('table').elements()).toHaveLength(1);
  expect(screen.getByRole('row').elements()).toHaveLength(3);
  expect(screen.getByRole('cell', { name: '5' }).elements().length).toBeGreaterThan(0);
});

test('bar chart and list render values with accessible labels', async () => {
  const screen = await render(
    <>
      <BarChart
        caption="Sign-ups"
        labels={['Mon', 'Tue']}
        seriesLabel="Accounts"
        tickLabels={['Mon', 'Tue']}
        values={[0, 3]}
      />
      <BarList emptyLabel="None" items={[{ key: 'x', label: 'Acme', value: 7 }]} />
    </>,
  );

  expect(screen.getByRole('table').elements()).toHaveLength(1);
  await expect.element(screen.getByText('Acme')).toBeVisible();
  await expect.element(screen.getByText('7', { exact: true })).toBeVisible();
});

test('bar list shows the empty label', async () => {
  const screen = await render(<BarList emptyLabel="None here" items={[]} />);
  await expect.element(screen.getByText('None here')).toBeVisible();
});

test('sparkline is decorative and renders a path even for flat data', async () => {
  const screen = await render(<Sparkline values={[0, 0, 0]} />);
  expect(screen.container.querySelector('svg[aria-hidden="true"] path')).not.toBeNull();
});
