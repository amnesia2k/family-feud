"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type DefaultValues, type FieldErrors, type FieldValues, type Path, type SubmitHandler } from "react-hook-form";
import type { z } from "zod";
import { notify } from "@/components/toast.tsx";

/**
 * react-hook-form with a zod schema, in our house style: forms use
 * `noValidate`, every problem is one of our toasts (the first one, in field
 * order), and the field at fault is marked `aria-invalid` until it's fixed.
 * A message may carry a second line ("title\ndetail"), shown as the toast's
 * description.
 */
export function useZodForm<S extends z.ZodType<FieldValues, FieldValues>>(schema: S, defaultValues: DefaultValues<z.input<S>>) {
  const form = useForm<z.input<S>, unknown, z.output<S>>({ resolver: zodResolver(schema), defaultValues });
  const { errors } = form.formState;

  /** onSubmit for the <form>: runs `onValid` with the parsed (trimmed) values, or toasts the first problem. */
  const submit = (onValid: SubmitHandler<z.output<S>>) => form.handleSubmit(onValid, toastFirstProblem);

  /** register() plus the invalid flag, spread onto an input. */
  const field = (name: Path<z.input<S>>) => ({ ...form.register(name), "aria-invalid": errors[name] ? true : undefined });

  return { ...form, submit, field };
}

function toastFirstProblem(errors: FieldErrors) {
  const first = Object.values(errors).find((e) => typeof e?.message === "string");
  if (!first) return;
  const [title, description] = String(first.message).split("\n");
  notify.error(title, description ? { description } : undefined);
}
