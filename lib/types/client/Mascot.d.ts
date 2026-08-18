import type { PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots';
import type { MascotChatInjected } from './chat.ts';
import type { createMascotStore } from './stores.ts';
type MascotProps = PropsRuntime<'shell.overlay'> & PropsStore<ReturnType<typeof createMascotStore>> & MascotChatInjected;
/** Interactive frame mascot with persisted helper preferences and timer. */
export declare function Mascot(props: MascotProps): import("react").JSX.Element;
export {};
