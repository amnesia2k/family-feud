import { notify } from "@/components/toast.tsx";
import { clerkMessage } from "./clerk-error.ts";

/**
 * One toast that follows a multi-step auth action (sign in, then maybe send
 * a code, then finish) from "loading" to its result. Field errors still show
 * under their inputs; the toast says what happened overall.
 */
export function startAuthToast(loading: string) {
  const id = notify.loading(loading);
  return {
    fail: (error: unknown, fallback: string) => {
      notify.error(clerkMessage(error, fallback), { id });
    },
    succeed: (title: string, description?: string) => {
      notify.success(title, { id, description });
    },
    inform: (title: string, description?: string) => {
      notify.info(title, { id, description });
    },
    end: () => {
      notify.dismiss(id);
    },
  };
}

/**
 * A single Clerk hook call (they report errors as data, not throws) with a
 * loading, success and error toast. Resolves to true when it worked.
 */
export async function authStep(
  call: () => Promise<{ error: unknown }>,
  copy: { loading: string; success: string; description?: string; error: string },
): Promise<boolean> {
  const toast = startAuthToast(copy.loading);
  const { error } = await call();
  if (error) {
    toast.fail(error, copy.error);
    return false;
  }
  toast.succeed(copy.success, copy.description);
  return true;
}
