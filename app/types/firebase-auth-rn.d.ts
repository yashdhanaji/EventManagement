// Module augmentation — the `export {}` makes this a module file so that
// `declare module` below is treated as augmentation, not ambient replacement.
// Needed because TypeScript resolves @firebase/auth to its browser entry point
// (which lacks getReactNativePersistence), even with customConditions:["react-native"],
// because the package exports map has a top-level "types" field that wins.
export {};

declare module '@firebase/auth' {
  import type { Persistence } from 'firebase/auth';
  export interface ReactNativeAsyncStorage {
    setItem(key: string, value: string): Promise<void>;
    getItem(key: string): Promise<string | null>;
    removeItem(key: string): Promise<void>;
  }
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
