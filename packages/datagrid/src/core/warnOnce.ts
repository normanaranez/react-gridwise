'use client';
import { useEffect } from 'react';
import { warnOnce } from '@gridwise/core';

/** Logs `message` once per page load while `condition` holds, in development only. */
export function useWarnOnce(condition: boolean, message: string): void {
  useEffect(() => {
    if (condition) warnOnce(message);
  }, [condition, message]);
}
