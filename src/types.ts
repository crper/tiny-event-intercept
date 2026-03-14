/**
 * 支持的事件目标类型
 */
export type EventTarget = Element | Document | Window

/**
 * 目标元素类型：支持直接传入元素或返回元素的函数
 */
export type TargetElement = EventTarget | (() => EventTarget | null) | null

/**
 * 清理函数类型
 */
export type CleanupFunction = () => void

/**
 * 事件类型：支持单个事件或事件数组
 */
export type EventTypes<K extends keyof GlobalEventHandlersEventMap = keyof GlobalEventHandlersEventMap> =
  | K
  | readonly K[]

/**
 * 拦截选项，扩展浏览器标准的 AddEventListenerOptions
 */
export interface InterceptOptions<
  K extends keyof GlobalEventHandlersEventMap = keyof GlobalEventHandlersEventMap,
> extends AddEventListenerOptions {
  /** 要拦截的事件类型，支持单个事件或事件数组 */
  readonly events: EventTypes<K>
  /** 拦截条件函数，返回 true 时拦截事件 */
  readonly when: () => boolean
  /** 事件监听器函数 */
  readonly listener: (event: GlobalEventHandlersEventMap[K]) => void
}
