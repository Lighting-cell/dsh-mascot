/** Host behavior that gives mascot-owned sessions their isolated identity. */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
/** Host services used to recognize agents and scope prompt/tool contributions. */
export declare const inject: string[];
/**
 * Apply the complete companion persona and remove inherited tools.
 * @param agent - newly published agent whose scope owns the contributions.
 */
export declare function configureMascotAgent(agent: Agent): void;
/**
 * Configure each mascot-owned agent before its first model request.
 * @param ctx - host context carrying agent lifecycle events.
 */
export declare function apply(ctx: Context): void;
