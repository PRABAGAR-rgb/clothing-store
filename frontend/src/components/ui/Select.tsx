import { useId, type SelectHTMLAttributes } from 'react';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  labelTone?: 'editorial' | 'plain';
}

export function Select({
  label,
  options,
  labelTone = 'editorial',
  id,
  className,
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className={`field ${className ?? ''}`.trim()}>
      <label
        htmlFor={selectId}
        className={`field__label ${labelTone === 'plain' ? 'field__label--plain' : ''}`.trim()}
      >
        {label}
      </label>
      <select id={selectId} className="field__select" {...rest}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
