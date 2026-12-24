import * as React from "react"

type BackHandler = () => void

interface StackEntry {
  id: number
  onBack: BackHandler
}

/**
 * Global LIFO back-navigation stack synchronized with `window.history`.
 * Works seamlessly with Android hardware/gesture Back button in Tauri WebView.
 */
const backStack: StackEntry[] = []
let nextEntryId = 1
let listenerAttached = false
let ignoringPopCount = 0

function ensureGlobalListener() {
  if (listenerAttached || typeof window === "undefined") return
  listenerAttached = true

  window.addEventListener("popstate", () => {
    if (ignoringPopCount > 0) {
      ignoringPopCount -= 1
      return
    }

    const top = backStack.pop()
    if (top) {
      top.onBack()
    }
  })
}

/**
 * Registers an open modal / overlay / drawer / step on the Android back stack.
 * - Pressing Android Back closes ONLY the topmost open layer.
 * - Closing via UI button pops its history entry cleanly without side effects.
 */
export function useBackHistory(
  isOpen: boolean,
  onClose: BackHandler,
  label = "layer"
) {
  const onCloseRef = React.useRef(onClose)
  onCloseRef.current = onClose

  const entryIdRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    if (typeof window === "undefined") return
    ensureGlobalListener()

    if (isOpen) {
      if (entryIdRef.current !== null) return
      const id = nextEntryId++
      entryIdRef.current = id
      backStack.push({
        id,
        onBack: () => {
          entryIdRef.current = null
          onCloseRef.current()
        },
      })
      window.history.pushState({ snappyLayerId: id, label }, "")
    } else if (entryIdRef.current !== null) {
      const id = entryIdRef.current
      entryIdRef.current = null
      const idx = backStack.findIndex((item) => item.id === id)
      if (idx !== -1) {
        backStack.splice(idx, 1)
        // Pop the matching history entry without triggering another close
        ignoringPopCount += 1
        window.history.back()
      }
    }
  }, [isOpen, label])

  // Cleanup if component unmounts while open
  React.useEffect(() => {
    return () => {
      if (entryIdRef.current === null) return
      const id = entryIdRef.current
      entryIdRef.current = null
      const idx = backStack.findIndex((item) => item.id === id)
      if (idx !== -1) {
        backStack.splice(idx, 1)
        ignoringPopCount += 1
        window.history.back()
      }
    }
  }, [])
}

/**
 * Keeps a sentinel history entry at the root so pressing Back on the home screen
 * triggers `onRootBack` (e.g. return to "Hari Ini" or double-back toast to exit)
 * instead of abruptly closing the Android app.
 */
export function useRootBackGuard(onRootBack: () => boolean) {
  const handlerRef = React.useRef(onRootBack)
  handlerRef.current = onRootBack

  React.useEffect(() => {
    if (typeof window === "undefined") return
    ensureGlobalListener()

    // Push a single base guard entry if none exists
    const state = window.history.state as { snappyRootGuard?: boolean } | null
    if (!state?.snappyRootGuard) {
      window.history.pushState({ snappyRootGuard: true }, "")
    }

    const handlePop = () => {
      if (ignoringPopCount > 0 || backStack.length > 0) return
      // Ask app if it wants to intercept (return true = keep app open)
      const shouldPreventExit = handlerRef.current()
      if (shouldPreventExit) {
        window.history.pushState({ snappyRootGuard: true }, "")
      }
    }

    window.addEventListener("popstate", handlePop)
    return () => window.removeEventListener("popstate", handlePop)
  }, [])
}
