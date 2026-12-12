/**
 * @hocus/utils: Official TypeScript definitions for Hocus extension hooks & helpers.
 *
 * At runtime this module is provided natively by the Hocus runtime.
 * Always keep `@hocus/utils` external when bundling extensions.
 */

import type { Color, ExecOptions, Form, Image, Toast } from "@hocus/api";

// ---------------------------------------------------------------------------
// Async Hook Return Shapes
// ---------------------------------------------------------------------------

export type MutatePromise<T> = (
  asyncUpdate: Promise<unknown>,
  options?: {
    /** Optimistically update `data` before `asyncUpdate` settles. */
    optimisticUpdate?: (data: T | undefined) => T;
    /** Value to revert to if `asyncUpdate` rejects. */
    rollbackOnError?: boolean | ((data: T | undefined) => T);
    /** Re-run the underlying fetch/promise after `asyncUpdate` settles (default: `true`). */
    shouldRevalidateAfter?: boolean;
  },
) => Promise<unknown>;

export interface AsyncState<T> {
  isLoading: boolean;
  data: T | undefined;
  error: Error | undefined;
  /** Re-execute the underlying async operation. */
  revalidate: () => void;
  /** Perform an optimistic mutation followed by optional revalidation. */
  mutate: MutatePromise<T>;
}

export interface AsyncStateWithInitial<T> extends AsyncState<T> {
  data: T;
}

export interface PaginationOptions<T> {
  pageSize: number;
  hasMore: boolean;
  onLoadMore: () => void;
}

// ---------------------------------------------------------------------------
// useFetch
// ---------------------------------------------------------------------------

export interface UseFetchOptions<T, U = T> {
  /** HTTP method (default: `"GET"`). */
  method?: string;
  /** Request headers. */
  headers?: Record<string, string>;
  /** Request body string. */
  body?: string;
  /** Initial data rendered while the first request is in flight. */
  initialData?: U;
  /** Whether to execute immediately on mount (default: `true`). */
  execute?: boolean;
  /**
   * Read again when the view is shown after a hide, at most once every 5 s, keeping the data on
   * screen meanwhile (default: `true`). Turn off for calls that cost money or rate limit.
   */
  revalidateOnFocus?: boolean;
  /** Keep showing previous `data` while re-fetching on URL/arg changes. */
  keepPreviousData?: boolean;
  /** Custom response parser; defaults to `response.json()`. */
  parseResponse?: (response: Response) => Promise<T>;
  /** Transform parsed data before storing it in state. */
  mapResult?: (result: T) => { data: U; hasMore?: boolean; cursor?: unknown };
  /** Callback fired on failure. */
  onError?: (error: Error) => void;
  /** Callback fired when data resolves. */
  onData?: (data: U) => void;
  /** Custom error message shown in a failure toast, or `false` to suppress toast. */
  failureToastOptions?: Partial<Toast.Options> | false;
}

/**
 * Fetch remote data over HTTP(S) with automatic loading, cancellation, and error states.
 * The target hostname must be declared in `permissions.network` inside `hocus.json`.
 */
export function useFetch<T = unknown, U = T>(
  url: string,
  options?: UseFetchOptions<T, U> & { initialData: U },
): AsyncStateWithInitial<U>;
export function useFetch<T = unknown, U = T>(
  url: string,
  options?: UseFetchOptions<T, U>,
): AsyncState<U>;

// ---------------------------------------------------------------------------
// usePromise & useCachedPromise
// ---------------------------------------------------------------------------

export interface UsePromiseOptions<T> {
  /** Execute immediately when `true` (default: `true`). */
  execute?: boolean;
  /**
   * Read again when the view is shown after a hide, at most once every 5 s, keeping the data on
   * screen meanwhile (default: `true`). Turn off for calls that cost money or rate limit.
   */
  revalidateOnFocus?: boolean;
  /** Callback invoked when the promise rejects. */
  onError?: (error: Error) => void;
  /** Callback invoked when the promise resolves. */
  onData?: (data: T) => void;
  /** Abort previous invocation automatically when arguments change. */
  abortable?: { current: AbortController | null | undefined };
  /** Custom failure toast options, or `false` to silence automatic toast. */
  failureToastOptions?: Partial<Toast.Options> | false;
}

/**
 * Execute an async function whenever its argument tuple changes, tracking
 * `isLoading`, `data`, `error`, `revalidate`, and optimistic `mutate`.
 */
export function usePromise<T, TArgs extends unknown[] = []>(
  fn: (...args: TArgs) => Promise<T>,
  args?: TArgs,
  options?: UsePromiseOptions<T>,
): AsyncState<T>;

export interface UseCachedPromiseOptions<T, U = T> extends UsePromiseOptions<T> {
  /** Fallback data returned on the first render before cache or promise resolves. */
  initialData?: U;
  /** Keep showing stale cached data while refreshing in the background. */
  keepPreviousData?: boolean;
}

/**
 * Like `usePromise`, but persists the last resolved result in Hocus's SQLite
 * `Cache` so returning to the command renders instantly (<2 ms) while
 * revalidating fresh data in the background.
 */
export function useCachedPromise<T, TArgs extends unknown[] = []>(
  fn: (...args: TArgs) => Promise<T>,
  args: TArgs,
  options: UseCachedPromiseOptions<T> & { initialData: T },
): AsyncStateWithInitial<T>;
export function useCachedPromise<T, TArgs extends unknown[] = []>(
  fn: (...args: TArgs) => Promise<T>,
  args?: TArgs,
  options?: UseCachedPromiseOptions<T>,
): AsyncState<T>;

// ---------------------------------------------------------------------------
// useCachedState
// ---------------------------------------------------------------------------

export interface UseCachedStateOptions {
  /** Optional cache namespace isolating keys across commands. */
  cacheNamespace?: string;
}

/**
 * React `useState` drop-in backed by Hocus's SQLite `Cache`.
 * State persists across command invocations without requiring `fs` permissions.
 */
export function useCachedState<T>(
  key: string,
  initialState: T,
  options?: UseCachedStateOptions,
): [T, (value: T | ((prev: T) => T)) => void];
export function useCachedState<T = undefined>(
  key: string,
  initialState?: T,
  options?: UseCachedStateOptions,
): [T | undefined, (value: T | undefined | ((prev: T | undefined) => T | undefined)) => void];

// ---------------------------------------------------------------------------
// useForm
// ---------------------------------------------------------------------------

export enum FormValidation {
  Required = "required",
}

export type ValidationRule<T> = FormValidation | ((value: T | undefined) => string | undefined | null);

export interface UseFormOptions<T extends Form.Values> {
  /** Invoked when all fields pass validation and the user submits the form. */
  onSubmit: (values: T) => boolean | void | Promise<boolean | void>;
  /** Initial values keyed by field `id`. */
  initialValues?: Partial<T>;
  /** Per-field validation rules (`FormValidation.Required` or custom validator returning an error message). */
  validation?: {
    [K in keyof T]?: ValidationRule<T[K]>;
  };
}

export interface FormItemPropsBinding<T> {
  id: string;
  value?: T;
  error?: string;
  onChange: (value: T) => void;
  onBlur: (event: { target: { id: string; value?: T } }) => void;
  onFocus: (event: { target: { id: string; value?: T } }) => void;
}

export interface UseFormResult<T extends Form.Values> {
  /** Pass directly to `<Action.SubmitForm onSubmit={handleSubmit} />`. */
  handleSubmit: (values: T) => boolean | void | Promise<boolean | void>;
  /** Spread `{...itemProps.fieldName}` onto `<Form.TextField>`, `<Form.Dropdown>`, etc. */
  itemProps: {
    [K in keyof T]: FormItemPropsBinding<T[K]>;
  };
  /** Current form values snapshot. */
  values: T;
  /** Programmatically update a single field's value. */
  setValue: <K extends keyof T>(id: K, value: T[K]) => void;
  /** Programmatically set or clear a validation error for a field. */
  setValidationError: <K extends keyof T>(id: K, error: string | undefined) => void;
  /** Reset all fields back to `initialValues` (or custom values). */
  reset: (initialValues?: Partial<T>) => void;
  /** Focus a specific form field by `id`. */
  focus: <K extends keyof T>(id: K) => void;
}

/**
 * Manage `<Form>` state, validation errors, and submission cleanly.
 */
export function useForm<T extends Form.Values = Form.Values>(
  options: UseFormOptions<T>,
): UseFormResult<T>;

// ---------------------------------------------------------------------------
// useExec
// ---------------------------------------------------------------------------

export interface UseExecOptions<T = string> extends ExecOptions {
  /** Execute immediately on mount (default: `true`). */
  execute?: boolean;
  /** Run again when the view is shown after a hide, at most once every 5 s (default: `true`). */
  revalidateOnFocus?: boolean;
  /** Initial data shown while the command runs. */
  initialData?: T;
  /** Keep showing previous output while re-running. */
  keepPreviousData?: boolean;
  /** Parse raw stdout/stderr into a typed value (defaults to trimmed `stdout`). */
  parseOutput?: (args: {
    stdout: string;
    stderr: string;
    exitCode: number;
  }) => T;
  /** Callback invoked on non-zero exit code or spawn failure. */
  onError?: (error: Error) => void;
  /** Callback invoked when parsed output resolves. */
  onData?: (data: T) => void;
  /** Custom failure toast options, or `false` to suppress automatic toast. */
  failureToastOptions?: Partial<Toast.Options> | false;
}

/**
 * Execute an allowlisted CLI binary via strict binary allowlist (no shell) and bind its
 * output to component state. The binary must be declared in `permissions.exec`.
 */
export function useExec<T = string>(
  command: string,
  args?: string[],
  options?: UseExecOptions<T>,
): AsyncState<T>;

// ---------------------------------------------------------------------------
// Visual & System Helpers
// ---------------------------------------------------------------------------

export interface GetFaviconOptions {
  /** Fallback icon if the favicon cannot be fetched. */
  fallback?: Image.ImageLike;
  /** Optional mask shape (e.g., `Image.Mask.Circle`). */
  mask?: Image.Mask;
}

/**
 * Return an `Image.ImageLike` descriptor for a website's favicon.
 */
export function getFavicon(url: string | URL, options?: GetFaviconOptions): Image.ImageLike;

export interface GetAvatarIconOptions {
  /** Background color behind the generated initials. */
  background?: Color.ColorLike;
  /** Apply a subtle vertical gradient (default: `true`). */
  gradient?: boolean;
}

/**
 * Generate a crisp circular avatar icon containing initials derived from `text`.
 */
export function getAvatarIcon(text: string, options?: GetAvatarIconOptions): Image.ImageLike;

export interface ShowFailureToastOptions {
  /** Custom toast title (defaults to `"Something went wrong"`). */
  title?: string;
  /** Override the error message body. */
  message?: string;
  /** Optional primary action button inside the toast. */
  primaryAction?: Toast.ActionOptions;
}

/**
 * Format an unknown caught error and display a `Toast.Style.Failure` toast.
 */
export function showFailureToast(
  error: unknown,
  options?: ShowFailureToastOptions,
): Promise<Toast>;

export interface RunAppleScriptOptions {
  /** Pass arguments to `on run argv` in the AppleScript. */
  humanReadableOutput?: boolean;
  /** Timeout in milliseconds (default: 15000). */
  timeout?: number;
  /** Target script language (`"AppleScript"` or `"JavaScript"` for JXA). */
  language?: "AppleScript" | "JavaScript";
}

/**
 * Execute AppleScript or JXA on macOS via the allowlisted `osascript` binary.
 * Requires `"osascript"` in `permissions.exec` and `platforms: ["macos"]`.
 */
export function runAppleScript(
  script: string,
  argumentsList?: string[],
  options?: RunAppleScriptOptions,
): Promise<string>;
