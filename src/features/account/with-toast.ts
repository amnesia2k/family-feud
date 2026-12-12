import { notify } from "@/components/toast.tsx";
import { clerkMessage, wasCancelled } from "@/features/auth/clerk-error.ts";

/**
 * Run one Clerk account change with a toast from "loading" to the result.
 * Resolves to the value, or undefined if it failed. Closing the "confirm it's
 * you" dialog is the host's choice, so that just removes the toast.
 */
export async function withToast<T>(
  action: () => Promise<T>,
  copy: { loading: string; success: string | ((value: T) => string); error: string },
): Promise<T | undefined> {
  const id = notify.loading(copy.loading);
  try {
    const value = await action();
    notify.success(typeof copy.success === "function" ? copy.success(value) : copy.success, { id });
    return value;
  } catch (err) {
    if (wasCancelled(err)) notify.dismiss(id);
    else notify.error(clerkMessage(err, copy.error), { id });
    return undefined;
  }
}
