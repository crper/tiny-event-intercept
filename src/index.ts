// 导入类型定义
import type {
  CleanupFunction,
  EventTarget,
  EventTypes,
  InterceptOptions,
  TargetElement,
} from './types'

// 重新导出类型定义
export type {
  CleanupFunction,
  EventTarget,
  EventTypes,
  InterceptOptions,
  TargetElement,
} from './types'

// 空清理函数常量，避免重复创建
const NOOP_CLEANUP: CleanupFunction = () => {}

/**
 * 类型守卫：检查是否为有效的事件目标
 */
function isValidEventTarget(target: unknown): target is EventTarget {
  return (
    target != null &&
    typeof target === 'object' &&
    'addEventListener' in target &&
    typeof target.addEventListener === 'function' &&
    'removeEventListener' in target &&
    typeof target.removeEventListener === 'function'
  )
}

/**
 * 解析目标元素
 */
function resolveTarget(target: TargetElement): EventTarget | null {
  if (target === null) {
    return null
  }

  if (typeof target === 'function') {
    try {
      return target()
    } catch {
      return null
    }
  }

  return target
}

/**
 * 标准化事件类型为数组
 */
function normalizeEvents(events: EventTypes): readonly (keyof GlobalEventHandlersEventMap)[] {
  return Array.isArray(events) ? events : [events as keyof GlobalEventHandlersEventMap]
}

/**
 * 验证拦截选项
 */
function isValidInterceptOptions(options: unknown): options is InterceptOptions {
  return (
    options != null &&
    typeof options === 'object' &&
    'events' in options &&
    'when' in options &&
    typeof options.when === 'function' &&
    'listener' in options &&
    typeof options.listener === 'function'
  )
}

/**
 * 事件拦截器主函数
 * @param target 目标元素，支持元素、函数或 null（默认 document）
 * @param options 拦截选项，包含事件类型、条件函数、监听器等
 * @returns 清理函数，用于移除所有事件监听器
 */
export function interceptEvents(target: TargetElement, options: InterceptOptions): CleanupFunction {
  // SSR 兼容性检查
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return NOOP_CLEANUP
  }

  // 验证选项
  if (!isValidInterceptOptions(options)) {
    console?.warn?.('interceptEvents: invalid options')
    return NOOP_CLEANUP
  }

  // 解析目标元素
  const resolvedTarget = resolveTarget(target) || document
  if (!isValidEventTarget(resolvedTarget)) {
    console?.warn?.('interceptEvents: invalid target element')
    return NOOP_CLEANUP
  }

  // 标准化事件类型并过滤有效事件
  const eventList = normalizeEvents(options.events)
  const validEvents = eventList.filter(
    (eventType): eventType is keyof GlobalEventHandlersEventMap =>
      typeof eventType === 'string' && eventType.trim().length > 0,
  )

  if (validEvents.length === 0) {
    console?.warn?.('interceptEvents: no valid events provided')
    return NOOP_CLEANUP
  }

  // 去重事件类型
  const uniqueEvents = [...new Set(validEvents)]

  // 提取选项
  const { when, listener } = options
  const listenerOptions: AddEventListenerOptions = {
    capture: options.capture ?? false,
    passive: options.passive ?? false,
    once: options.once ?? false,
    ...(options.signal && { signal: options.signal }),
  }

  const listeners = new Map<keyof GlobalEventHandlersEventMap, EventListener>()
  let isCleanedUp = false

  // 为每个事件类型添加监听器
  uniqueEvents.forEach((eventType) => {
    const eventListener: EventListener = (event: Event) => {
      // 如果已清理，直接返回（防止清理后仍然执行）
      if (isCleanedUp) {
        return
      }

      // 检查条件，只有满足条件时才处理事件
      if (when()) {
        listener(event)
      }
    }

    resolvedTarget.addEventListener(eventType, eventListener, listenerOptions)
    listeners.set(eventType, eventListener)
  })

  // 清理函数
  const cleanup = () => {
    if (isCleanedUp) {
      return
    }

    isCleanedUp = true
    listeners.forEach((eventListener, eventType) => {
      resolvedTarget.removeEventListener(eventType, eventListener, listenerOptions)
    })
    listeners.clear()
  }

  // 页面卸载时自动清理（兜底机制）
  if (typeof window !== 'undefined' && window.addEventListener) {
    const autoCleanup = () => cleanup()
    window.addEventListener('beforeunload', autoCleanup, { once: true })

    // 返回增强的清理函数，同时移除自动清理监听器
    return () => {
      window.removeEventListener('beforeunload', autoCleanup)
      cleanup()
    }
  }

  return cleanup
}
