import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from 'vitest'
import { interceptEvents, type EventTypes } from '../src'

describe('interceptEvents - 新 API', () => {
  let testContainer: HTMLDivElement

  beforeEach(() => {
    testContainer = document.createElement('div')
    testContainer.id = 'test-container'
    testContainer.innerHTML = `
      <button id="test-button">测试按钮</button>
      <form id="test-form">
        <input id="test-input" type="text" />
        <button type="submit">提交</button>
      </form>
    `
    document.body.appendChild(testContainer)
  })

  afterEach(() => {
    if (testContainer.parentNode) {
      document.body.removeChild(testContainer)
    }
    document.body.innerHTML = ''
  })

  describe('基础功能', () => {
    test('应该拦截符合条件的事件', () => {
      let isBlocked = true
      let interceptedEvents: Event[] = []

      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => isBlocked,
        listener: (event) => {
          interceptedEvents.push(event)
          event.preventDefault()
        },
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement
      button.click()

      expect(interceptedEvents).toHaveLength(1)
      expect(interceptedEvents[0].type).toBe('click')

      cleanup()
    })

    test('应该忽略不符合条件的事件', () => {
      let isBlocked = false
      let interceptedEvents: Event[] = []

      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => isBlocked,
        listener: (event) => {
          interceptedEvents.push(event)
        },
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement
      button.click()

      expect(interceptedEvents).toHaveLength(0)

      cleanup()
    })

    test('应该支持多个事件类型', () => {
      let interceptedEvents: string[] = []

      const cleanup = interceptEvents(testContainer, {
        events: ['click', 'mousedown', 'keydown'],
        when: () => true,
        listener: (event) => {
          interceptedEvents.push(event.type)
        },
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement
      button.click()
      button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
      button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))

      expect(interceptedEvents).toEqual(['click', 'mousedown', 'keydown'])

      cleanup()
    })

    test('应该支持 null target（默认为 document）', () => {
      let interceptedCount = 0

      const cleanup = interceptEvents(null, {
        events: 'click',
        when: () => true,
        listener: () => {
          interceptedCount++
        },
      })

      document.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      expect(interceptedCount).toBe(1)

      cleanup()
    })

    test('应该支持函数形式的 target', () => {
      let interceptedCount = 0
      const getTarget = () => testContainer

      const cleanup = interceptEvents(getTarget, {
        events: 'click',
        when: () => true,
        listener: () => {
          interceptedCount++
        },
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement
      button.click()

      expect(interceptedCount).toBe(1)

      cleanup()
    })

    test('函数形式 target 返回 null 时不应该回退到 document', () => {
      let interceptedCount = 0
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

      const cleanup = interceptEvents(() => null, {
        events: 'click',
        when: () => true,
        listener: () => {
          interceptedCount++
        },
      })

      document.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      expect(interceptedCount).toBe(0)
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'interceptEvents: target resolver returned an invalid target',
      )

      cleanup()
      consoleWarnSpy.mockRestore()
    })

    test('函数形式 target 抛出异常时应该安全失败', () => {
      let interceptedCount = 0
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const getTarget = () => {
        throw new Error('Target function error')
      }

      const cleanup = interceptEvents(getTarget, {
        events: 'click',
        when: () => true,
        listener: () => {
          interceptedCount++
        },
      })

      document.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      expect(interceptedCount).toBe(0)
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'interceptEvents: target resolver returned an invalid target',
      )

      cleanup()
      consoleWarnSpy.mockRestore()
    })

    test('应该处理无效事件类型', () => {
      let consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

      const cleanup = interceptEvents(testContainer, {
        events: ['', '   ', null, undefined] as unknown as EventTypes,
        when: () => true,
        listener: () => {
          // 这个监听器不应该被调用，因为没有有效事件
        },
      })

      expect(consoleWarnSpy).toHaveBeenCalledWith('interceptEvents: no valid events provided')
      expect(cleanup).toBeTypeOf('function')

      consoleWarnSpy.mockRestore()
    })

    test('应该正确处理重复的事件类型', () => {
      let interceptedEvents: string[] = []

      const cleanup = interceptEvents(testContainer, {
        events: ['click', 'click', 'mousedown', 'click'] as EventTypes,
        when: () => true,
        listener: (event) => {
          interceptedEvents.push(event.type)
        },
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement

      // 触发事件
      button.click()
      button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))

      // 应该只触发一次 click 和一次 mousedown（去重后）
      expect(interceptedEvents.filter((e) => e === 'click')).toHaveLength(1)
      expect(interceptedEvents.filter((e) => e === 'mousedown')).toHaveLength(1)

      cleanup()
    })
  })

  describe('事件监听器选项', () => {
    test('应该支持 capture 选项', () => {
      let capturePhaseEvents: string[] = []
      let bubblePhaseEvents: string[] = []

      const captureCleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {
          capturePhaseEvents.push('captured')
        },
        capture: true,
      })

      const bubbleCleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {
          bubblePhaseEvents.push('bubbled')
        },
        capture: false,
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement
      button.click()

      expect(capturePhaseEvents).toHaveLength(1)
      expect(bubblePhaseEvents).toHaveLength(1)

      captureCleanup()
      bubbleCleanup()
    })

    test('应该支持 once 选项', () => {
      let interceptedCount = 0

      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {
          interceptedCount++
        },
        once: true,
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement

      // 第一次点击应该被拦截
      button.click()
      expect(interceptedCount).toBe(1)

      // 第二次点击不应该被拦截（因为 once: true）
      button.click()
      expect(interceptedCount).toBe(1)

      cleanup()
    })

    test('once 模式下清理后的事件监听器应该被忽略', () => {
      let interceptedCount = 0

      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {
          interceptedCount++
        },
        once: true,
      })

      // 先清理
      cleanup()

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement

      // 清理后，即使是 once 模式，事件也不应该被处理
      button.click()
      expect(interceptedCount).toBe(0)
    })

    test('应该支持 passive 选项', () => {
      let interceptedEvents: Event[] = []

      const cleanup = interceptEvents(testContainer, {
        events: 'touchstart',
        when: () => true,
        listener: (event) => {
          interceptedEvents.push(event)
        },
        passive: true,
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement
      button.dispatchEvent(new TouchEvent('touchstart', { bubbles: true }))

      expect(interceptedEvents).toHaveLength(1)
      expect(interceptedEvents[0].type).toBe('touchstart')

      cleanup()
    })

    test('应该支持 signal 选项', () => {
      let interceptedCount = 0
      const controller = new AbortController()

      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {
          interceptedCount++
        },
        signal: controller.signal,
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement

      // 事件应该正常工作
      button.click()
      expect(interceptedCount).toBe(1)

      // 中止信号
      controller.abort()

      // 中止后，事件不应该被拦截
      button.click()
      expect(interceptedCount).toBe(1) // 计数不应该增加

      cleanup()
    })
  })

  describe('清理功能', () => {
    test('应该正确移除事件监听器', () => {
      let interceptedCount = 0

      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {
          interceptedCount++
        },
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement

      // 清理前，事件应该被拦截
      button.click()
      expect(interceptedCount).toBe(1)

      // 清理后，事件不应该被拦截
      cleanup()
      button.click()
      expect(interceptedCount).toBe(1) // 计数不应该增加
    })

    test('应该能安全地多次调用清理函数', () => {
      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {},
      })

      // 多次调用清理函数不应该抛出错误
      expect(() => cleanup()).not.toThrow()
      expect(() => cleanup()).not.toThrow()
      expect(() => cleanup()).not.toThrow()
    })

    test('清理后的监听器不应该处理事件', () => {
      let interceptedCount = 0

      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {
          interceptedCount++
        },
      })

      const button = testContainer.querySelector('#test-button') as HTMLButtonElement

      // 清理前，事件应该被拦截
      button.click()
      expect(interceptedCount).toBe(1)

      // 清理
      cleanup()

      // 清理后，即使监听器仍然存在，也不应该处理事件（测试 isCleanedUp 标志）
      button.click()
      expect(interceptedCount).toBe(1) // 计数不应该增加
    })

    test('signal 中止后 cleanup 仍然应该是幂等的', () => {
      const controller = new AbortController()
      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {},
        signal: controller.signal,
      })

      controller.abort()

      expect(() => cleanup()).not.toThrow()
      expect(() => cleanup()).not.toThrow()
    })
  })

  describe('参数验证', () => {
    let consoleWarnSpy: ReturnType<typeof vi.spyOn>

    beforeEach(() => {
      consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
      consoleWarnSpy.mockRestore()
    })

    test('应该验证无效选项', () => {
      const cleanup = interceptEvents(
        testContainer,
        null as unknown as Parameters<typeof interceptEvents>[1],
      )

      expect(cleanup).toBeTypeOf('function')
      expect(consoleWarnSpy).toHaveBeenCalledWith('interceptEvents: invalid options')
      expect(() => cleanup()).not.toThrow()
    })

    test('应该验证无效目标元素', () => {
      const cleanup = interceptEvents({} as unknown as Parameters<typeof interceptEvents>[0], {
        events: 'click',
        when: () => true,
        listener: () => {},
      })

      expect(cleanup).toBeTypeOf('function')
      expect(consoleWarnSpy).toHaveBeenCalledWith('interceptEvents: invalid target element')
    })
  })

  describe('SSR兼容性', () => {
    test('在没有window的环境中应该返回空清理函数', () => {
      const originalWindow = globalThis.window
      delete (globalThis as unknown as { window?: Window }).window

      const cleanup = interceptEvents(testContainer, {
        events: 'click',
        when: () => true,
        listener: () => {},
      })

      expect(cleanup).toBeTypeOf('function')
      expect(() => cleanup()).not.toThrow()

      globalThis.window = originalWindow
    })
  })

  describe('类型推断', () => {
    test('应该为单个事件推断具体事件类型', () => {
      const cleanup = interceptEvents(document, {
        events: 'keydown',
        when: () => true,
        listener: (event) => {
          expectTypeOf(event).toEqualTypeOf<KeyboardEvent>()
        },
      })

      cleanup()
    })

    test('应该为多个事件推断联合事件类型', () => {
      const cleanup = interceptEvents(document, {
        events: ['click', 'keydown'] as const,
        when: () => true,
        listener: (event) => {
          expectTypeOf(event).toEqualTypeOf<MouseEvent | KeyboardEvent>()
        },
      })

      cleanup()
    })
  })
})
