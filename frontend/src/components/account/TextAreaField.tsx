import React, { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { inputClass } from '@/components/auth/TextField';

type TextAreaFieldProps = Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & {
  label: string;
  error?: string;
  hint?: React.ReactNode;
};

const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  ({ label, error, hint, className, ...rest }, ref) => {
    const id = useId();
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ');
    return (
      <div className="space-y-1.5">
        <label htmlFor={id} className="text-sm font-bold text-gray-800 dark:text-gray-100">
          {label}
        </label>
        <textarea
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            inputClass,
            'min-h-32 resize-y dark:text-[#faf5ef]',
            error
              ? 'border-red-500 focus:border-red-500 dark:border-red-400'
              : 'border-gray-200 dark:border-white/15 focus:border-[#f07f97] hover:border-[#f07f97]/60',
            className
          )}
          {...rest}
        />
        {error && (
          <p
            id={errorId}
            className="flex items-start gap-1.5 text-sm font-semibold text-red-600 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
        {hint && (
          <div id={hintId} className="text-sm text-gray-600 dark:text-gray-300">
            {hint}
          </div>
        )}
      </div>
    );
  }
);
TextAreaField.displayName = 'TextAreaField';

export default TextAreaField;
