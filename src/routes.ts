export function ticketHref(id: string, route = '') {
  const search = route.split('?')[1]
  return `#service-desk/${id}${search ? '?' + search : ''}`
}

export const assetHref = (id: string) => `#assets/${id}`
