const foodImages: Record<string, string> = {
  'fort-road-karahi': 'karahi',
  'gawalmandi-bbq': 'bbq',
  'anarkali-nashta': 'breakfast',
  'johar-town-burgers': 'burgers',
  'gulberg-bakehouse': 'bakery',
  'liberty-falooda': 'desserts',
  'model-town-chai': 'chai',
  'dha-biryani-house': 'biryani',
};
// Only replace the stock URLs used by the demo seed. Leave uploaded photos untouched.
export function listingImage(url: string): string {
  const match =
    /^https:\/\/picsum\.photos\/seed\/([a-z-]+)-(gallery|review)\/640\/480$/.exec(
      url,
    );
  const slug = match?.[1];
  if (slug && foodImages[slug]) return `/food/${foodImages[slug]}.webp`;
  if (
    !slug ||
    ![
      'karachi-biryani-house',
      'round-the-clock-pharmacy',
      'lahore-fort-cafe',
      'model-town-grocers',
      'peshawar-heritage-restaurant',
      'grand-wedding-hall',
      'speedy-auto-workshop',
      'islamabad-smiles-dental-clinic',
    ].includes(slug)
  )
    return url;
  return `/demo/${slug}${match?.[2] === 'review' ? '-review' : ''}.webp`;
}
