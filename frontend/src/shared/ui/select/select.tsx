import './select.css';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options?: SelectOption[];
  error?: string;
  placeholder?: string;
}

export function Select({ label, options, error, id, placeholder, children, ...props }: SelectProps): React.JSX.Element {
  const inputId = id ?? props.name;

  return (
    <div className="select">
      {label ? <label htmlFor={inputId}>{label}</label> : null}
      <select id={inputId} {...props}>
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
      {error ? <p className="select-error">{error}</p> : null}
    </div>
  );
}
