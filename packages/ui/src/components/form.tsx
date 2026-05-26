'use client';

import * as React from 'react';
import * as LabelPrimitive from '@radix-ui/react-label';
import {
  Controller,
  FormProvider,
  useFormContext,
  useFormState,
  type ControllerProps,
  type FieldPath,
  type FieldValues,
  type UseFormReturn,
} from 'react-hook-form';
import { cn } from '../lib/utils';

// ─── Form ─────────────────────────────────────────────────────────────────────
// Wraps RHF's FormProvider. Consuming apps render their own <form> element
// inside, keeping RHF methods off the DOM entirely.

function Form<TFieldValues extends FieldValues = FieldValues>({
  children,
  ...props
}: UseFormReturn<TFieldValues> & { children: React.ReactNode }) {
  return <FormProvider {...props}>{children}</FormProvider>;
}
Form.displayName = 'Form';

// ─── Internal contexts ────────────────────────────────────────────────────────

/** Carries the field name down to FormLabel / FormControl / FormMessage. */
const FormFieldContext = React.createContext<{ name: string }>({} as { name: string });

/** Carries a stable id down to FormLabel / FormControl for label association. */
const FormItemContext = React.createContext<{ id: string }>({} as { id: string });

function useFormField() {
  const { name } = React.useContext(FormFieldContext);
  const { id } = React.useContext(FormItemContext);
  return { name, formItemId: `${id}-form-item` };
}

// ─── FormField ────────────────────────────────────────────────────────────────
// Thin wrapper around RHF's Controller that publishes the field name via
// context so sibling components (FormLabel, FormMessage) can read it.

function FormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: ControllerProps<TFieldValues, TName>) {
  return (
    <FormFieldContext.Provider value={{ name: props.name as string }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  );
}
FormField.displayName = 'FormField';

// ─── FormItem ─────────────────────────────────────────────────────────────────
// Generates a stable id used to wire <label htmlFor> ↔ <input id>.

const FormItem = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const id = React.useId();
    return (
      <FormItemContext.Provider value={{ id }}>
        <div ref={ref} className={cn('space-y-2', className)} {...props} />
      </FormItemContext.Provider>
    );
  },
);
FormItem.displayName = 'FormItem';

// ─── FormLabel ────────────────────────────────────────────────────────────────
// Auto-wires htmlFor to the input rendered inside the same FormItem.

const FormLabel = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => {
  const { formItemId } = useFormField();
  return (
    <LabelPrimitive.Root
      ref={ref}
      htmlFor={formItemId}
      className={cn(
        'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        className,
      )}
      {...props}
    />
  );
});
FormLabel.displayName = 'FormLabel';

// ─── FormControl ──────────────────────────────────────────────────────────────
// Injects the matching id into the first child element so the label's htmlFor
// resolves correctly without requiring consumers to set id manually.

const FormControl = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ children, ...props }, ref) => {
    const { formItemId } = useFormField();

    const child = React.Children.toArray(children)[0];
    const injected =
      React.isValidElement(child)
        ? React.cloneElement(child as React.ReactElement<{ id?: string }>, {
            id: (child.props as { id?: string }).id ?? formItemId,
          })
        : child;

    return (
      <div ref={ref} {...props}>
        {injected}
        {React.Children.toArray(children).slice(1)}
      </div>
    );
  },
);
FormControl.displayName = 'FormControl';

// ─── FormDescription ──────────────────────────────────────────────────────────

const FormDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-sm text-muted-foreground', className)} {...props} />
));
FormDescription.displayName = 'FormDescription';

// ─── FormMessage ──────────────────────────────────────────────────────────────
// Displays the validation error for the current field.
//
// Uses useFormState scoped to the field name so only this component re-renders
// when its field's error changes — no global re-renders, no manual subscriptions.
// Passing `exact: false` handles nested names like "preferences.email".

const FormMessage = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, children, ...props }, ref) => {
  const { name } = React.useContext(FormFieldContext);
  const { control } = useFormContext();

  // useFormState with a field name subscribes only to that field's slice of
  // formState, triggering a re-render whenever its error changes.
  const { errors } = useFormState({ control, name: name as never, exact: false });

  // Walk dot-separated path for nested fields (e.g. "address.city")
  const error = name
    ? (name.split('.').reduce(
        (obj: Record<string, unknown> | undefined, key) =>
          obj != null && typeof obj === 'object' ? (obj[key] as Record<string, unknown>) : undefined,
        errors as Record<string, unknown>,
      ) as { message?: string } | undefined)
    : undefined;

  const body = children ?? error?.message ?? null;
  if (!body) return null;

  return (
    <p
      ref={ref}
      role="alert"
      aria-live="polite"
      className={cn('text-sm font-medium text-destructive', className)}
      {...props}
    >
      {body}
    </p>
  );
});
FormMessage.displayName = 'FormMessage';

export {
  Form,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  FormField,
  useFormContext,
};
