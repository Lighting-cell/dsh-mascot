/** Persisted preferences and timer transitions for the root mascot entry. */
import { type EngineStoreHandle } from '@deepseek-ai/dsh-client-runtime/client';
type MascotSide = 'left' | 'right';
/** One persisted message rendered in the compact mascot dialog. */
export interface MascotChatMessage {
    id: string;
    role: 'assistant' | 'user';
    text: string;
}
/** User-selectable wall-clock timer purpose. */
export type MascotTimerKind = 'break' | 'focus';
type MascotTimerStatus = 'finished' | 'idle' | 'paused' | 'running';
interface MascotTimerState {
    endsAt: number | null;
    kind: MascotTimerKind;
    remainingSeconds: number;
    status: MascotTimerStatus;
}
interface MascotState {
    chat: {
        messages: MascotChatMessage[];
        sessionId: string | null;
        webSearch: boolean;
    };
    compact: boolean;
    quiet: boolean;
    side: MascotSide;
    timer: MascotTimerState;
}
type MascotActions = {
    appendChatMessage: (draft: MascotState, message: MascotChatMessage) => void;
    clearChat: (draft: MascotState) => void;
    finishTimer: (draft: MascotState) => void;
    pauseTimer: (draft: MascotState, now: number) => void;
    resetTimer: (draft: MascotState) => void;
    resumeTimer: (draft: MascotState, now: number) => void;
    startTimer: (draft: MascotState, kind: MascotTimerKind, now: number, seconds: number) => void;
    setChatSession: (draft: MascotState, sessionId: string) => void;
    setWebSearch: (draft: MascotState, enabled: boolean) => void;
    toggleCompact: (draft: MascotState) => void;
    toggleQuiet: (draft: MascotState) => void;
    toggleSide: (draft: MascotState) => void;
};
/**
 * Declare the persisted mascot preferences and wall-clock timer state.
 * @returns a root-scoped store handle.
 */
export declare function createMascotStore(): EngineStoreHandle<MascotState, MascotActions>;
export {};
