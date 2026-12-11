import type { Ticket } from './model'

export type WorkspaceRole = 'employee' | 'agent' | 'admin'
export type WorkspaceUser = { name: string; username: string; role: WorkspaceRole }
export type SharedTicket = Ticket & { version: number }
