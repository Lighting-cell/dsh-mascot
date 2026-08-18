/**
 * Package-owned invariant companion for `dsh-mascot`.
 * @module dsh-mascot/invariant
 */

/* jscpd:ignore-start */
import type { Context } from '@deepseek-ai/cordis'
import type { InvariantFailure, InvariantInstaller } from '@deepseek-ai/dsh-invariants'
import type { Session, SessionEvent } from '@deepseek-ai/dsh-session'
import {
  isMascotSearchSessionId, isMascotSessionId, MASCOT_PERSONA,
  MASCOT_SEARCH_PERSONA, MASCOT_SEARCH_TOOL,
} from './contract.ts'

const PACKAGE_NAME = 'dsh-mascot'

/** Cordis companion plugin name. */
export const name = 'dsh-mascot-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

function validateHeader(session: Session, event: SessionEvent, fail: InvariantFailure): void {
  if (!isMascotSessionId(session.id) || event.type !== 'request/header') return
  const searchEnabled = isMascotSearchSessionId(session.id)
  const expectedPersona = searchEnabled ? MASCOT_SEARCH_PERSONA : MASCOT_PERSONA
  if (event.data.header.system !== expectedPersona) {
    fail(`mascot session "${session.id}" must use the complete companion persona`)
  }
  const toolNames = event.data.header.tools?.map(tool => tool.name) ?? []
  const expectedTools = searchEnabled ? [MASCOT_SEARCH_TOOL] : []
  if (toolNames.length !== expectedTools.length
    || toolNames.some((name, index) => name !== expectedTools[index])) {
    fail(`mascot session "${session.id}" must expose ${searchEnabled ? 'only web_search' : 'no model tools'}`)
  }
}

/** Check each durable mascot request header at startup and publication. */
const install: InvariantInstaller = Object.assign((ctx: Context, fail: InvariantFailure) => {
  for (const session of ctx.sessions.list()) {
    for (const event of session.events) validateHeader(session, event, fail)
  }
  ctx.on('session/event', (session, event) => { validateHeader(session, event, fail) }, { global: true })
}, { inject: ['sessions'] })

/**
 * Register this package's invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
/* jscpd:ignore-end */
