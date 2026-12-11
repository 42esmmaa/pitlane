import { taskNames, type Asset, type Onboarding } from './model'

export function assignedLaptops(entry: Onboarding, assets: Asset[]) {
  return assets.filter(asset => asset.employee === entry.employee && asset.status === 'Assigned' && asset.type === 'Laptop')
}

export function onboardingProgress(entry: Onboarding, assets: Asset[]) {
  const laptopBlocked = entry.requiresLaptop !== false && assignedLaptops(entry, assets).length === 0
  const completed = taskNames.filter((name, index) => entry.tasks[index] && !(name === 'Prepare laptop' && laptopBlocked)).length
  return { completed, total: taskNames.length, done: completed === taskNames.length, laptopBlocked }
}

export function assetChangeError(next: Asset, previous?: Asset) {
  if (next.status === 'Assigned' && !next.employee) return 'Choose an employee before assigning the device.'
  if (next.status !== 'Assigned' && next.employee) return 'Only assigned devices can have an employee.'
  if (previous?.status === 'Retired' && next.status !== 'Retired') return 'Retired devices cannot return to service.'
  if (previous?.status === 'Maintenance' && next.status === 'Assigned') return 'Return this device to Available before assigning it.'
  return ''
}
