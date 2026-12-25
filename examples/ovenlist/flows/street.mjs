// A neighbour orders one rye. Run with: lantern capture flows/street.mjs
export const site = 'site';

export default async ({ open, page, snap }) => {
  await open('/index.html#street');
  await snap('2.1', { click: page.getByRole('button', { name: 'Rye' }) });
  await snap('2.1', { focus: '#rye' });
};
