'use client';

import * as React from 'react';
import {
  useFormContext,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';
import {
  FormField as UIFormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  Input,
} from '@zeny/ui';

// ─── Types ────────────────────────────────────────────────────────────────────

interface FormFieldProps<TFieldValues extends FieldValues = FieldValues> {
  /** Field name matching the form schema */
  name: FieldPath<TFieldValues>;
  /** Label text displayed above the input */
  label: string;
  /** Optional helper text below the input */
  description?: string;
  /** HTML input type (text, email, password, number, datetime-local, etc.) */
  type?: React.HTMLInputTypeAttribute;
  /** Placeholder text */
  placeholder?: string;
  /** Whether the field is disabled */
  disabled?: boolean;
  /** Additional className for the wrapper */
  className?: string;
  /** Custom render function for non-standard inputs (select, textarea, etc.) */
  render?: (field: {
    value: unknown;
    onChange: (...event: unknown[]) => void;
    onBlur: () => void;
    name: string;
    ref: React.Ref<unknown>;
    disabled?: boolean;
  }) => React.ReactNode;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * A wrapper component that integrates react-hook-form with @zeny/ui Form
 * primitives. Handles label association, error display, and accessibility
 * attributes automatically.
 *
 * Usage with default Input:
 * ```tsx
 * <AdminFormField name="email" label="Email" type="email" placeholder="user@example.com" />
 * ```
 *
 * Usage with custom render:
 * ```tsx
 * <AdminFormField
 *   name="role"
 *   label="Role"
 *   render={(field) => (
 *     <select {...field} className="...">
 *       <option value="MANAGER">Manager</option>
 *     </select>
 *   )}
 * />
 * ```
 */
export function AdminFormField<TFieldValues extends FieldValues = FieldValues>({
  name,
  label,
  description,
  type = 'text',
  placeholder,
  disabled,
  className,
  render,
}: FormFieldProps<TFieldValues>) {
  const { control } = useFormContext<TFieldValues>();

  return (
    <UIFormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            {render ? (
              render({ ...field, disabled })
            ) : (
              <Input
                type={type}
                placeholder={placeholder}
                disabled={disabled}
                aria-invalid={undefined} // FormMessage handles error display
                {...field}
                // For number inputs, convert string to number on change
                onChange={
                  type === 'number'
                    ? (e: React.ChangeEvent<HTMLInputElement>) => {
                        const val = e.target.value;
                        field.onChange(val === '' ? undefined : Number(val));
                      }
                    : field.onChange
                }
                value={field.value ?? ''}
              />
            )}
          </FormControl>
          {description && <FormDescription>{description}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
