/** Browser plugin that contributes the interactive mascot to the frame overlay. */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client';
/** Required service: the shared UI slot registry. */
export declare const inject: string[];
/**
 * Register the mascot as an additive frame overlay entry.
 * @param ctx - client root context.
 */
export declare function apply(ctx: ClientContext): void;
