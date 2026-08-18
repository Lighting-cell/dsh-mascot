import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent, PointerEvent } from 'react'
import type { PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
import { MASCOT_NAME } from '../contract.ts'
import mascotAvatar from './mascot-avatar-data.ts'
import mascotImage from './mascot-data.ts'
import type { MascotChatInjected } from './chat.ts'
import type { createMascotStore, MascotChatMessage, MascotTimerKind } from './stores.ts'
import css from './Mascot.module.css'

const MESSAGES = [
  '嗨，我会陪着你工作～',
  '今天也要加油呀！',
  '被发现啦！',
  '再点一下试试？',
] as const

const TIMER_SECONDS = {
  break: 5 * 60,
  focus: 25 * 60,
} as const

type MascotProps =
  PropsRuntime<'shell.overlay'> & PropsStore<ReturnType<typeof createMascotStore>> & MascotChatInjected

type MascotStyle = CSSProperties & {
  '--mascot-look-x': string
  '--mascot-look-y': string
}

const CENTERED: MascotStyle = {
  '--mascot-look-x': '0px',
  '--mascot-look-y': '0px',
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function timerLabel(kind: MascotTimerKind): string {
  return kind === 'focus' ? '专注' : '休息'
}

/** Interactive frame mascot with persisted helper preferences and timer. */
export function Mascot(props: MascotProps) {
  const { actions, useStore } = props
  const chat = useStore(state => state.chat)
  const compact = useStore(state => state.compact)
  const quiet = useStore(state => state.quiet)
  const side = useStore(state => state.side)
  const timer = useStore(state => state.timer)
  const webSearch = chat.webSearch
  const [pose, setPose] = useState(0)
  const [collapsed, setCollapsed] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [chatError, setChatError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [look, setLook] = useState<MascotStyle>(CENTERED)
  const [clock, setClock] = useState(() => Date.now())
  const pendingReply = useRef<AbortController | null>(null)
  const chatEnd = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!chatOpen) return
    (chatEnd.current as unknown as { scrollIntoView?: (options: ScrollIntoViewOptions) => void } | null)
      ?.scrollIntoView?.({ block: 'end' })
  }, [chat.messages, chatOpen, sending])

  useEffect(() => () => { pendingReply.current?.abort() }, [])

  useEffect(() => {
    const endsAt = timer.endsAt
    if (timer.status !== 'running' || endsAt === null) return
    const update = () => {
      const now = Date.now()
      setClock(now)
      if (now >= endsAt) {
        actions.finishTimer()
        setPose(current => (current + 1) % MESSAGES.length)
      }
    }
    update()
    const interval = window.setInterval(update, 1000)
    return () => { window.clearInterval(interval) }
  }, [actions, timer.endsAt, timer.status])

  const remaining = timer.status === 'running' && timer.endsAt !== null
    ? Math.max(0, Math.ceil((timer.endsAt - clock) / 1000))
    : timer.remainingSeconds
  const message = timer.status === 'idle'
    ? MESSAGES[pose]
    : timer.status === 'finished'
      ? timer.kind === 'focus' ? '专注完成，休息一下吧！' : '休息结束，继续加油！'
      : `${timerLabel(timer.kind)} ${formatTime(remaining)}${timer.status === 'paused' ? '（已暂停）' : ''}`

  const startTimer = (kind: MascotTimerKind) => {
    const now = Date.now()
    setClock(now)
    actions.startTimer(kind, now, TIMER_SECONDS[kind])
  }

  if (collapsed) {
    return (
      <button
        type="button"
        className={css.restore}
        data-compact={compact || undefined}
        data-quiet={quiet || undefined}
        data-side={side}
        aria-label={`召回${MASCOT_NAME}`}
        onClick={() => { setCollapsed(false) }}
      >
        <img src={mascotImage} alt="" aria-hidden="true" draggable={false} />
      </button>
    )
  }

  const updateLook = (event: PointerEvent<HTMLButtonElement>) => {
    if (quiet) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5) * 8
    const y = ((event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5) * 6
    setLook({
      '--mascot-look-x': `${Math.max(-4, Math.min(4, x))}px`,
      '--mascot-look-y': `${Math.max(-3, Math.min(3, y))}px`,
    })
  }

  const greet = () => {
    if (timer.status === 'idle') setPose(current => (current + 1) % MESSAGES.length)
  }

  const appendMessage = (role: MascotChatMessage['role'], text: string): void => {
    actions.appendChatMessage({ id: crypto.randomUUID(), role, text })
  }

  const send = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    const text = draft.trim()
    if (text === '' || sending) return
    const controller = new AbortController()
    pendingReply.current = controller
    setSending(true)
    setChatError(null)
    setDraft('')
    appendMessage('user', text)
    try {
      const reply = await props.sendMascotMessage(chat.sessionId, text, webSearch, controller.signal)
      actions.setChatSession(reply.sessionId)
      appendMessage('assistant', reply.text)
      setPose(current => (current + 1) % MESSAGES.length)
    } catch (error) {
      if (!controller.signal.aborted) setChatError(error instanceof Error ? error.message : String(error))
    } finally {
      /* v8 ignore else -- the UI admits one in-flight mascot send at a time. */
      if (pendingReply.current === controller) pendingReply.current = null
      setSending(false)
    }
  }

  const stopReply = async (): Promise<void> => {
    pendingReply.current?.abort()
    if (chat.sessionId === null) return
    try {
      await props.cancelMascotReply(chat.sessionId)
    } catch (error) {
      setChatError(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <aside
      className={css.mascot}
      data-compact={compact || undefined}
      data-pose={pose}
      data-quiet={quiet || undefined}
      data-side={side}
      aria-label={`页面小玩偶${MASCOT_NAME}`}
    >
      <div className={css.bubble} role="status" aria-live="polite">
        {message}
      </div>
      {toolsOpen && (
        <div className={css.tools} role="group" aria-label={`${MASCOT_NAME}工具`}>
          <div className={css.toolsTitle}>专注助手</div>
          {timer.status === 'idle' || timer.status === 'finished'
            ? (
              <div className={css.timerChoices}>
                <button type="button" onClick={() => { startTimer('focus') }}>专注 25 分钟</button>
                <button type="button" onClick={() => { startTimer('break') }}>休息 5 分钟</button>
              </div>
            )
            : (
              <div className={css.timerChoices}>
                {timer.status === 'running'
                  ? <button type="button" onClick={() => { actions.pauseTimer(Date.now()) }}>暂停计时</button>
                  : <button type="button" onClick={() => { actions.resumeTimer(Date.now()) }}>继续计时</button>}
                <button type="button" onClick={() => { actions.resetTimer() }}>重置计时</button>
              </div>
            )}
          <div className={css.preferenceGrid}>
            <button type="button" onClick={() => { setToolsOpen(false); setChatOpen(true) }}>
              和{MASCOT_NAME}聊天
            </button>
            <button type="button" onClick={() => { actions.toggleSide() }}>
              {side === 'right' ? '移到左侧' : '移到右侧'}
            </button>
            <button type="button" onClick={() => { actions.toggleCompact() }}>
              {compact ? `放大${MASCOT_NAME}` : `缩小${MASCOT_NAME}`}
            </button>
            <button
              type="button"
              onClick={() => {
                actions.toggleQuiet()
                setLook(CENTERED)
              }}
            >
              {quiet ? '关闭安静模式' : '开启安静模式'}
            </button>
          </div>
        </div>
      )}
      {chatOpen && (
        <section className={css.chat} role="dialog" aria-label={`与${MASCOT_NAME}聊天`} aria-modal="false">
          <header className={css.chatHeader}>
            <div className={css.chatIdentity}>
              <img className={css.chatAvatar} src={mascotAvatar} alt="" aria-hidden="true" draggable={false} />
              <div>
                <strong>{MASCOT_NAME}</strong>
                <span>由当前系统模型回答</span>
              </div>
            </div>
            <button type="button" aria-label={`关闭与${MASCOT_NAME}的聊天`} onClick={() => { setChatOpen(false) }}>×</button>
          </header>
          <div className={css.searchControl}>
            <label className={css.searchToggle}>
              <input
                className={css.searchToggleInput}
                type="checkbox"
                role="switch"
                aria-label={`允许${MASCOT_NAME}联网搜索`}
                checked={webSearch}
                disabled={sending}
                onChange={(event) => {
                  actions.setWebSearch(event.target.checked)
                  setChatError(null)
                  setDraft('')
                }}
              />
              <span className={css.searchTrack} aria-hidden="true" />
              <span className={css.searchLabel}>联网搜索</span>
            </label>
            <span>{webSearch ? '已开启 · 回答前先搜索' : '已关闭 · 切换后开始新对话'}</span>
          </div>
          <div className={css.chatMessages} aria-live="polite">
            {chat.messages.length === 0 && (
              <div className={css.welcome}>
                {webSearch
                  ? `联网搜索已开启。${MASCOT_NAME}会先搜索网页，再结合来源回答。`
                  : `你好呀，我是${MASCOT_NAME}！想聊聊天，还是一起理理思路？`}
              </div>
            )}
            {chat.messages.map(item => (
              <div className={css.chatMessage} data-role={item.role} key={item.id}>
                <div className={css.chatAuthor}>
                  {item.role === 'assistant' && (
                    <img src={mascotAvatar} alt="" aria-hidden="true" draggable={false} />
                  )}
                  <span>{item.role === 'user' ? '你' : MASCOT_NAME}</span>
                </div>
                <p>{item.text}</p>
              </div>
            ))}
            {sending && <div className={css.thinking}>{MASCOT_NAME}正在想…</div>}
            {chatError !== null && <div className={css.chatError} role="alert">{chatError}</div>}
            <div ref={chatEnd} />
          </div>
          <form className={css.chatComposer} onSubmit={(event) => { void send(event) }}>
            <textarea
              aria-label={`给${MASCOT_NAME}发消息`}
              placeholder="和我说点什么…"
              rows={2}
              value={draft}
              onChange={(event) => { setDraft(event.target.value) }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.shiftKey) return
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }}
            />
            <div className={css.chatActions}>
              <button
                type="button"
                disabled={sending || chat.messages.length === 0}
                onClick={() => { actions.clearChat(); setChatError(null) }}
              >清空</button>
              {sending
                ? <button type="button" onClick={() => { void stopReply() }}>停止</button>
                : <button type="submit" disabled={draft.trim() === ''}>发送</button>}
            </div>
          </form>
        </section>
      )}
      <button
        type="button"
        className={css.character}
        aria-label={`和${MASCOT_NAME}打招呼`}
        style={look}
        onClick={greet}
        onDoubleClick={() => {
          setToolsOpen(false)
          setChatOpen(true)
        }}
        onPointerMove={updateLook}
        onPointerLeave={() => { setLook(CENTERED) }}
      >
        <span className={css.motion}>
          <img src={mascotImage} alt="" aria-hidden="true" draggable={false} />
        </span>
      </button>
      <button
        type="button"
        className={css.toolsToggle}
        aria-label={toolsOpen ? `关闭${MASCOT_NAME}工具` : `打开${MASCOT_NAME}工具`}
        aria-expanded={toolsOpen}
        onClick={() => { setChatOpen(false); setToolsOpen(open => !open) }}
      >
        <span aria-hidden="true">…</span>
      </button>
      <button
        type="button"
        className={css.collapse}
        aria-label={`收起${MASCOT_NAME}`}
        onClick={() => {
          setToolsOpen(false)
          setChatOpen(false)
          setCollapsed(true)
        }}
      >
        <span aria-hidden="true">×</span>
      </button>
    </aside>
  )
}
