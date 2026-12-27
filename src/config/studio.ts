export const demoContact = {
  phone: '+1 (202) 555-0147',
  whatsapp: '12025550148',
  street: 'Sample studio address',
  instagram: '',
  maps: '',
  postalCode: '',
}

export const demoContactEnabled = true

export const studio = {
  name: 'Anitha Studio',
  wordmark: { primary: 'Anitha', secondary: 'Studio' },
  locality: 'Ambattur, Chennai',
  phone: demoContact.phone,
  whatsapp: demoContact.whatsapp,
  address: {
    street: demoContact.street,
    locality: 'Ambattur, Chennai',
    region: 'Tamil Nadu',
    postalCode: demoContact.postalCode,
    country: 'IN',
  },
  instagram: demoContact.instagram,
  maps: demoContact.maps,
  introduction: 'Anitha Studio is a photography studio in Ambattur, Chennai. From big celebrations to quiet moments together, we photograph the people and occasions you want to remember.',
  approach: 'We look for the moments that happen in between: a hand held a little tighter, a familiar laugh, the way the room feels just before the celebration begins.',
}

export const whatsappUrl = (message = '', number = studio.whatsapp) =>
  `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`

export const businessSchema = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: studio.name,
  telephone: demoContactEnabled ? undefined : studio.phone,
  address: {
    '@type': 'PostalAddress',
    streetAddress: studio.address.street,
    addressLocality: studio.address.locality,
    addressRegion: studio.address.region,
    postalCode: studio.address.postalCode,
    addressCountry: studio.address.country,
  },
  sameAs: studio.instagram ? [studio.instagram] : [],
  hasMap: studio.maps || undefined,
}



export const defaultProfile = {
  name: studio.name,
  phone: studio.phone,
  whatsapp: studio.whatsapp,
  instagram: studio.instagram,
  maps: studio.maps,
  street: studio.address.street,
  locality: studio.address.locality,
  region: studio.address.region,
  postalCode: studio.address.postalCode,
  introduction: studio.introduction,
  approach: studio.approach,
}

export type StudioProfile = typeof defaultProfile
export const publicStudioProfile = (profile: StudioProfile): StudioProfile =>
  demoContactEnabled ? { ...profile, ...demoContact } : profile
export const phoneHref = (phone: string) => 'tel:' + phone.replace(/[^+\d]/g, '')

