/** Browser plugin that contributes the interactive mascot to the frame overlay. */
import type { ClientContext, ISessions } from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import { Mascot } from './Mascot.tsx'
import { createMascotChatInjected, type MascotSessions } from './chat.ts'
import { createMascotStore } from './stores.ts'

/** Required service: the shared UI slot registry. */
export const inject = ['slots', 'sessions']

/**
 * Register the mascot as an additive frame overlay entry.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  // This dual-face package also compiles the Host's `ctx.sessions` merge; the
  // injected browser service is deliberately narrowed back to its client face.
  const chat = createMascotChatInjected(ctx.get('sessions') as unknown as ISessions as MascotSessions)
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'mascot',
    order: 100,
    store: createMascotStore,
    inject: () => chat,
  }, Mascot))
}
