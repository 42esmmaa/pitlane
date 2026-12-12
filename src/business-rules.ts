import { taskNames, type Asset, type Onboarding } from './model'

export function assignedLaptops(entry: Onboarding, assets: Asset[]) {
  return assets.filter(asset => asset.employee === entry.employee && asset.status === 'Assigned' && asset.type === 'Laptop')
}

export function onboardingProgress(entry: Onboarding, assets: Asset[]) {
  const laptopBlocked = entry.requiresLaptop !== false && assignedLaptops(entry, assets).length === 0
  const completed = taskNames.filter((name, index) => entry.tasks[index] && !(name === 'Prepare laptop' && laptopBlocked)).length
  return { completed, total: taskNames.length, done: completed === taskNames.length, laptopBlocked }
}

export type AssetChangeError = 'employeeRequired' | 'employeeNotAllowed' | 'retired' | 'maintenance'

/** Returns the violated lifecycle rule, or an empty string. The UI translates the code. */
export function assetChangeError(next: Asset, previous?: Asset): AssetChangeError | '' {
  if (next.status === 'Assigned' && !next.employee) return 'employeeRequired'
  if (next.status !== 'Assigned' && next.employee) return 'employeeNotAllowed'
  if (previous?.status === 'Retired' && next.status !== 'Retired') return 'retired'
  if (previous?.status === 'Maintenance' && next.status === 'Assigned') return 'maintenance'
  return ''
}
