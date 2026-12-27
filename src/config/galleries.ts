export interface Photo {
  src: string
  avif?: string
  small?: string
  smallAvif?: string
  alt: string
  width: number
  height: number
  placeholder?: boolean
  position?: string
  portraitPosition?: string
}

type ImageShape = 'wide' | 'portrait' | 'square' | 'hero'

function sample(folder: string, filename: string, alt: string, shape: ImageShape = 'wide', position?: string, portraitPosition?: string): Photo {
  const base = `/images/${folder}/placeholder-${filename}`
  const sizes = { wide: [768, 512], portrait: [600, 750], square: [680, 680], hero: [1536, 1024] }
  const [width = 768, height = 512] = sizes[shape]
  return {
    src: `${base}.webp`, avif: `${base}.avif`,
    small: `${base}-480.webp`, smallAvif: `${base}-480.avif`,
    width, height, alt, position, portraitPosition, placeholder: true,
  }
}

export interface Occasion {
  id: string
  name: string
  slug: string
  cover: Photo
  gallery: Photo[]
}

function collection(slug: string, name: string, descriptions: [string, string, string]): Occasion {
  const gallery = [
    sample(slug, '01', descriptions[0]),
    sample(slug, '02', descriptions[1], 'portrait'),
    sample(slug, '03', descriptions[2], 'square'),
  ]
  return { id: slug, slug, name, cover: gallery[0]!, gallery }
}

export const occasions: Occasion[] = [
  collection('wedding', 'Wedding Photography', [
    'Tamil bride and groom wearing floral garlands at their wedding ceremony',
    'A bride lifting a garland over the groom',
    'A wedding couple beneath hanging gold flowers',
  ]),
  collection('engagement', 'Engagement Photography', [
    'A couple exchanging rings at a South Indian engagement',
    'A close view of engagement rings and silk',
    'An engaged couple beneath soft pastel flowers',
  ]),
  collection('pre-wedding', 'Pre-Wedding Shoots', [
    'A couple framed by a sandstone arch at sunset',
    'A couple walking through a quiet garden',
    'A couple walking along the beach at dusk',
  ]),
  collection('reception', 'Reception Photography', [
    'A couple dressed for their evening reception',
    'A couple dancing under amber reception lights',
    'Flowers and warm lighting at an evening reception',
  ]),
  collection('birthday', 'Birthday Photography', [
    'A child beside a pastel birthday cake',
    'Candles on a birthday cake',
    'Family celebrating a birthday among balloons',
  ]),
  collection('baby', 'Baby & Newborn Photography', [
    'A newborn sleeping under a soft knitted blanket',
    'Newborn hands resting on a blanket',
    'A mother cradling her newborn by a window',
  ]),
  collection('maternity', 'Maternity Photography', [
    'An expectant mother wearing an ochre sari',
    'The silhouette of an expectant mother in afternoon light',
    'An expectant couple against a terracotta backdrop',
  ]),
  collection('portraits', 'Portrait Photography', [
    'A woman photographed against a dark backdrop',
    'A man lit from the side in a portrait studio',
    'A woman photographed in natural window light',
  ]),
  collection('family', 'Family Photography', [
    'A family embracing outdoors',
    'Parents and their child walking among trees',
    'A multigenerational family sitting together at home',
  ]),
  collection('corporate', 'Corporate Events', [
    'A conference audience listening to a keynote',
    'Guests meeting at a corporate networking event',
    'A speaker on a stage with soft blue lights',
  ]),
]

export const heroPhotos = [
  sample('hero', 'wedding', 'Bride and groom together in a flower-lined South Indian wedding courtyard', 'hero', '68% center', '91% center'),
  sample('hero', 'pre-wedding', 'A couple framed by a sandstone arch at sunset', 'hero', '70% center', '90% center'),
  sample('hero', 'reception', 'A couple at an evening reception lit with amber lights', 'hero', '70% center', '87% center'),
]

export const featuredOccasions = occasions.slice(0, 4)
export const highlights = [
  occasions[0]!.gallery[2]!,
  { ...occasions[2]!.gallery[2]!, position: 'center 25%' },
  occasions[7]!.gallery[1]!,
]
export const studioPhotos = {
  space: sample('studio', '01', 'A sunlit photography studio with a camera and backdrop'),
  photographer: sample('studio', '03', 'A photographer facing a studio set', 'square'),
}
