import { bench } from 'vitest'
import { interceptEvents } from '../../src'

// 模拟DOM环境
const mockElement = {
  addEventListener: () => {},
  removeEventListener: () => {},
} as unknown as Element

bench('interceptEvents - 单个事件绑定', () => {
  const cleanup = interceptEvents(mockElement, {
    events: 'click',
    when: () => false,
    listener: () => {},
  })
  cleanup()
})

bench('interceptEvents - 多个事件绑定', () => {
  const cleanup = interceptEvents(mockElement, {
    events: ['click', 'touchstart', 'keydown', 'mouseenter', 'mouseleave'],
    when: () => false,
    listener: () => {},
  })
  cleanup()
})

bench('interceptEvents - 条件判断性能', () => {
  let counter = 0
  const cleanup = interceptEvents(mockElement, {
    events: 'click',
    when: () => {
      // 模拟复杂条件判断
      return counter % 2 === 0 && counter < 100
    },
    listener: () => {
      counter++
    },
  })
  cleanup()
})

bench('interceptEvents - 清理函数性能', () => {
  const cleanup = interceptEvents(mockElement, {
    events: ['click', 'touchstart', 'keydown'],
    when: () => true,
    listener: () => {},
  })
  // 测试清理函数执行速度
  cleanup()
})
