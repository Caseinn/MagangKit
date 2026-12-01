import { useState } from 'react'

interface AsyncActionOptions<Args extends unknown[], Result> {
  onError?: (error: unknown, ...args: Args) => void
  onSuccess?: (result: Result, ...args: Args) => void
}

interface AsyncActionState<Args extends unknown[], Result> {
  isPending: boolean
  run: (...args: Args) => Promise<null | Result>
}

/**
 * Runs an async action with a pending flag and outcome callbacks.
 *
 * The callbacks receive the action's arguments so a caller can derive a
 * message from what was submitted, while a failure never throws to the caller.
 */
export function useAsyncAction<Args extends unknown[], Result>(
  action: (...args: Args) => Promise<Result>,
  options: AsyncActionOptions<Args, Result> = {},
): AsyncActionState<Args, Result> {
  const [isPending, setIsPending] = useState(false)

  const run = async (...args: Args): Promise<null | Result> => {
    setIsPending(true)
    try {
      const result = await action(...args)
      options.onSuccess?.(result, ...args)
      return result
    } catch (error) {
      options.onError?.(error, ...args)
      return null
    } finally {
      setIsPending(false)
    }
  }

  return { isPending, run }
}
