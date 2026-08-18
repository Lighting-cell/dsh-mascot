/** Host behavior that gives mascot-owned sessions their isolated identity. */
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-system-prompt'
import { PERSONA_ORDER, PERSONA_SECTION } from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-tools'
import {
  isMascotSearchSessionId, isMascotSessionId, MASCOT_PERSONA,
  MASCOT_SEARCH_PERSONA, MASCOT_SEARCH_TOOL,
} from './contract.ts'

/** Host services used to recognize agents and scope prompt/tool contributions. */
export const inject = ['agents', 'systemPrompt', 'tools']

/**
 * Apply the complete companion persona and remove inherited tools.
 * @param agent - newly published agent whose scope owns the contributions.
 */
export function configureMascotAgent(agent: Agent): void {
  if (!isMascotSessionId(agent.id)) return
  const searchEnabled = isMascotSearchSessionId(agent.id)
  agent.ctx.systemPrompt.section({
    name: PERSONA_SECTION,
    order: PERSONA_ORDER,
    text: searchEnabled ? MASCOT_SEARCH_PERSONA : MASCOT_PERSONA,
    complete: true,
  })
  agent.ctx.systemPrompt.suppressRuntimeContext()
  agent.ctx.tools.restrict({ allow: searchEnabled ? [MASCOT_SEARCH_TOOL] : [] })
  agent.ctx.tools.guard(exec => searchEnabled && exec.name === MASCOT_SEARCH_TOOL
    ? undefined
    : 'Mascot conversations cannot execute this tool.')
}

/**
 * Configure each mascot-owned agent before its first model request.
 * @param ctx - host context carrying agent lifecycle events.
 */
export function apply(ctx: Context): void {
  ctx.on('agent/created', ({ agent }) => { configureMascotAgent(agent) })
}
