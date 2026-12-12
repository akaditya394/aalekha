import React, { useState } from "react";

let count = 0;

type Props<T extends string> = {
  legend: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** A small set of either/or options; native radios underneath for keyboards and screen readers. */
function Segmented<T extends string>({ legend, options, value, onChange }: Props<T>) {
  // The same choice can be on the page twice, and radio groups need distinct names.
  const [name] = useState(() => `choice-${(count += 1)}`);
  return (
    <fieldset>
      <legend className="mb-1.5 text-[0.9375rem]">{legend}</legend>
      <div className="flex border border-current">
        {options.map((option) => (
          <label key={option.value} className="segment">
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default Segmented;
