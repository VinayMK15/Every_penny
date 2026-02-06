import { useEffect, useRef } from 'react'

// Simple event system for balance refresh
const balanceRefreshListeners = []

export function useBalanceRefresh(callback) {
  const callbackRef = useRef(callback)
  
  // Update ref when callback changes
  useEffect(() => {
    callbackRef.current = callback
  }, [callback])
  
  // Add listener on mount
  useEffect(() => {
    const listener = () => callbackRef.current()
    balanceRefreshListeners.push(listener)
    
    // Remove listener on unmount
    return () => {
      const index = balanceRefreshListeners.indexOf(listener)
      if (index > -1) {
        balanceRefreshListeners.splice(index, 1)
      }
    }
  }, [])
}

// Trigger all listeners
export function triggerBalanceRefresh() {
  balanceRefreshListeners.forEach(listener => {
    try {
      listener()
    } catch (error) {
      console.error('Error in balance refresh listener:', error)
    }
  })
}