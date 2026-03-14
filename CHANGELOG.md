## 2.0.0 (2026-03-14)

### Features

- tighten target resolution so resolver functions fail closed instead of falling back to `document`
- narrow `listener` event types from the declared event names for better TypeScript inference
- ship ESM-first package metadata with explicit CommonJS outputs and refreshed build tooling

### BREAKING CHANGES

- target resolver functions that return `null` or throw no longer attach listeners to `document`
- listeners are no longer auto-removed on `beforeunload`; use the returned cleanup function or `AbortSignal`
- local development now requires Node.js `>=20.19.0`

## 1.0.0 (2025-07-18)

🎉 **Initial Release - Browser-Standard Event Interception**

A lightweight (~1.0KB gzipped), zero-dependency TypeScript library for conditional event interception with a browser-standard API.

### ✨ Features

- **🎯 Browser-Standard API**: Matches `addEventListener` patterns for zero learning curve
- **🔄 Dynamic Target Support**: Target can be elements, functions returning elements, or null
- **📝 Flexible Event Types**: Support both single event strings and event arrays with automatic deduplication
- **⚡ Full Options Support**: Complete `AddEventListenerOptions` support (`capture`, `once`, `passive`, `signal`)
- **🛡️ Zero Type Assertions**: Pure TypeScript inference without `as` keywords
- **🎨 Excellent DX**: Superior IDE autocomplete and type hints
- **🔧 Memory Safe**: Automatic cleanup mechanisms, safe multiple cleanup calls, and duplicate event handling
- **🌐 Universal**: Works in browser, SSR environments, and all major frameworks
- **🧪 Comprehensive Testing**: 98% test coverage with 21 test cases covering all edge cases

### 🔧 API

```typescript
// Browser-standard API signature
interceptEvents(target, options): CleanupFunction

// Target types - flexible and dynamic
target: EventTarget | (() => EventTarget | null) | null

// Options interface - extends browser standards
interface InterceptOptions extends AddEventListenerOptions {
  events: string | string[]           // Event types to intercept
  when: () => boolean                 // Condition function
  listener: EventListener             // Event handler
  capture?: boolean                   // Capture phase
  once?: boolean                      // Execute only once
  passive?: boolean                   // Passive listener
  signal?: AbortSignal               // AbortController support
}

type EventTarget = Element | Document | Window
type CleanupFunction = () => void
```

### 🎯 Usage Examples

```typescript
// Basic usage - simple and intuitive
interceptEvents(document, {
  events: 'click',
  when: () => !isEnabled,
  listener: (event) => event.preventDefault(),
})

// Multiple events
interceptEvents(button, {
  events: ['click', 'touchstart'],
  when: () => shouldIntercept,
  listener: (event) => console.log(event.type),
})

// Dynamic target with function
interceptEvents(() => document.querySelector('.active'), {
  events: 'keydown',
  when: () => isModalOpen,
  listener: (event) => handleEscape(event),
  once: true,
  passive: true,
})

// Default to document (null target)
interceptEvents(null, {
  events: 'scroll',
  when: () => needsIntercept,
  listener: (event) => handleScroll(event),
  passive: true,
})
```

### 🔧 Robustness & Quality

- **Smart Event Deduplication**: Automatically handles duplicate event types in arrays
- **Memory Leak Prevention**: Robust cleanup mechanisms prevent listener accumulation
- **Edge Case Handling**: Comprehensive handling of invalid inputs and edge cases
- **Defensive Programming**: Built-in safeguards against race conditions and cleanup issues

### 📦 Package Details

- **Bundle Size**: ~1.0KB gzipped (0.84KB actual)
- **Dependencies**: Zero
- **Formats**: ESM, CJS with full TypeScript definitions
- **Browser Support**: Modern browsers (ES2020+)
- **TypeScript**: Full type safety with advanced type features

### 🔄 TypeScript Excellence

- **Zero Type Assertions**: No `as` keywords, pure inference
- **Advanced Types**: Conditional types, mapped types, type guards
- **Perfect IDE Support**: Accurate autocomplete and error detection
- **Runtime Safety**: Type-safe without performance overhead

### 📚 Documentation

- Complete API documentation with examples
- Framework integration guides (React, Vue, Svelte)
- Advanced usage patterns and best practices
- SSR compatibility and memory management guides
