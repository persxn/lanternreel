// What Ines sees at four. Run with: lantern capture flows/oven.mjs
export const site = 'site';

export default async ({ open, snap }) => {
  await open('/index.html#oven');
  await snap('2.2', { focus: '#sum-rye' });
  await snap('2.2', { focus: '#sum-oat' });
};
