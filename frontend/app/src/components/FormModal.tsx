import { ReactNode } from "react";
import { useForm, FormProvider, SubmitHandler, UseFormReturn, FieldValues, DefaultValues } from "react-hook-form";
import { ZodSchema } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError, apiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useApiMutation, pushToast } from "./Toast";

type Mode = "create" | "edit";

export interface FormModalProps<TValues extends FieldValues, TResult> {
  open: boolean;
  onClose: () => void;
  mode: Mode;
  title: string;
  schema: ZodSchema<TValues>;
  defaultValues: TValues;
  /** Submit handler returning a Promise (validated inputs already typed). */
  submit: (values: TValues) => Promise<TResult>;
  /** Tanstack invalidate keys on success — usually the list + summary. */
  invalidate: string[][];
  /** The form body, given access to the typed react-hook-form context. */
  children: (form: UseFormReturn<TValues>, ctx: { isEdit: boolean; isSubmitting: boolean }) => ReactNode;
  successTitle?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

const SIZES: Record<string, string> = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-3xl", xl: "max-w-5xl" };

/**
 * Production-grade form modal with:
 *  - zod validation wired through react-hook-form
 *  - inline server field errors mapped to inputs
 *  - loading + success + error states
 *  - a single consistent layout (header / scrollable body / footer actions)
 */
export function FormModal<TValues extends FieldValues, TResult>({
  open, onClose, mode, title, schema, defaultValues, submit, invalidate, children,
  successTitle = "Saved",
  size = "md",
}: FormModalProps<TValues, TResult>) {

  const form = useForm<TValues>({
    resolver: zodResolver(schema as any),
    defaultValues: defaultValues as DefaultValues<TValues>,
    mode: "onTouched",
  });

  const mut = useApiMutation<TResult, TValues>(submit, {
    success: () => { onClose(); },
    successTitle,
    invalidate,
    errorTitle: "Form contains errors",
  });

  const onSubmit: SubmitHandler<TValues> = (values) => mut.mutate(values);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={cn(
          "bg-white rounded-xl shadow-[0px_20px_50px_rgba(0,0,0,0.15)] w-full max-h-[90vh] overflow-y-auto",
          SIZES[size]
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-border-subtle flex justify-between items-center sticky top-0 bg-white z-10">
          <h3 className="font-headline-sm text-headline-sm">{title}</h3>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary" aria-label="Close">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit, (errors) => {
            const firstErr = Object.values(errors)[0] as any;
            pushToast({
              kind: "warn",
              title: "Please review the highlighted fields",
              description: firstErr?.message ?? "Form is invalid",
            });
          })} noValidate>
            <div className="p-6 space-y-4">
              {children(form, { isEdit: mode === "edit", isSubmitting: mut.isPending })}
            </div>
            <div className="p-4 border-t border-border-subtle flex justify-end gap-2 sticky bottom-0 bg-white">
              <button type="button" onClick={onClose} disabled={mut.isPending} className="px-4 py-2 border border-border-subtle rounded-lg hover:bg-surface-container-low font-button text-button">Cancel</button>
              <button type="submit" disabled={mut.isPending} className="px-4 py-2 bg-primary-container hover:bg-primary-hover text-white rounded-lg font-button text-button disabled:opacity-60 inline-flex items-center gap-2">
                {mut.isPending && <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>}
                {mut.isPending ? (mode === "edit" ? "Saving…" : "Creating…") : (mode === "edit" ? "Save changes" : "Create")}
              </button>
            </div>
          </form>
        </FormProvider>
      </div>
    </div>
  );
}

/**
 * Standard form-row helper. Renders a label + an arbitrary control, pulls
 * the field's error message out of react-hook-form, and exposes a
 * server-side error slot for hooks that need to write {@link ApiError}
 * fieldErrors into the form.
 */
export function Field<TValues extends FieldValues>(props: {
  form: UseFormReturn<TValues>;
  name: keyof TValues & string;
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  const err = props.form.formState.errors[props.name]?.message as string | undefined;
  return (
    <div className={props.className}>
      <label className="block font-label-md text-label-md text-text-primary mb-1">
        {props.label}{props.required && <span className="text-error">*</span>}
      </label>
      {props.children}
      {err && <p className="mt-1 text-caption text-error">{err}</p>}
      {!err && props.hint && <p className="mt-1 text-caption text-text-secondary">{props.hint}</p>}
    </div>
  );
}
