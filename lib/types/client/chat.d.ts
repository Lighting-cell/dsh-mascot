/** Mascot chat orchestration over the ordinary client session service. */
import type { ISessions, SessionId } from '@deepseek-ai/dsh-client-runtime/client';
/** Session operations required by the companion surface in current DSH Web runtimes. */
export interface MascotSessions extends ISessions {
    create(opts?: {
        sessionId?: SessionId;
    }): Promise<SessionId>;
    openWindow(id: SessionId): Promise<void>;
}
/** Result returned to the mascot surface after one model turn settles. */
export interface MascotChatReply {
    sessionId: string;
    text: string;
}
/** Callbacks injected into the root mascot overlay. */
export interface MascotChatInjected {
    cancelMascotReply(sessionId: string): Promise<void>;
    sendMascotMessage(sessionId: string | null, text: string, webSearch: boolean, signal: AbortSignal): Promise<MascotChatReply>;
}
/**
 * Build the session-backed callbacks injected into the mascot overlay.
 * @param sessions - ordinary client sessions service.
 * @returns stable chat callbacks for one slot registration.
 */
export declare function createMascotChatInjected(sessions: MascotSessions): MascotChatInjected;
