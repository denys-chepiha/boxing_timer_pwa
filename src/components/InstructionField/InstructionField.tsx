// Core
import type { ComponentProps } from 'react';
// Utils
import { limitInstruction } from '@/utils/instructions';
// Consts
import { INSTRUCTION_LIMIT, plainTextInputProps } from '@/consts/forms';
// Styles
import './InstructionField.css';

type Props = Pick<ComponentProps<'textarea'>, 'id' | 'placeholder' | 'required' | 'aria-label'> & {
  id: string;
  value: string;
  onChange: (value: string) => void;
};

export const InstructionField = ({ id, value, onChange, ...attributes }: Props) => {
  const overLimit = value.length > INSTRUCTION_LIMIT;
  return (
    <div className="instruction-field">
      <textarea
        {...plainTextInputProps}
        {...attributes}
        id={id}
        aria-describedby={`${id}-count`}
        className="text-field"
        rows={2}
        maxLength={INSTRUCTION_LIMIT}
        value={value}
        onChange={({ target }) => onChange(overLimit ? target.value : limitInstruction(target.value))}
      />
      <span className="instruction-field__count" id={`${id}-count`}>
        {overLimit && <span>Shorten to {INSTRUCTION_LIMIT} characters when editing.</span>}
        {value.length} / {INSTRUCTION_LIMIT}
      </span>
    </div>
  );
};
