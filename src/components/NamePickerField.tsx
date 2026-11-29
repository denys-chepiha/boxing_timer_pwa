// Core
import { memo, useState } from 'react';
import { createPortal } from 'react-dom';
// Components
import { IconButton } from '@/components/IconButton';
import { CheckIcon, ChevronDownIcon, CloseIcon } from '@/components/Icons';
import { PrimaryButton } from '@/components/PrimaryButton';
// Hooks
import { useSheetFocus } from '@/hooks/useSheetFocus';

type Props = {
  value: string;
  options: string[];
  onSelect: (name: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  onManageRoster?: () => void;
};

const NamePickerFieldComponent = ({
  value,
  options,
  onSelect,
  placeholder = 'Select name',
  ariaLabel,
  onManageRoster,
}: Props) => {
  const [open, setOpen] = useState(false);

  const dialogProps = useSheetFocus(open, () => setOpen(false));

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        className="name-picker"
        onClick={() => setOpen(true)}
      >
        <span
          className={`name-picker__value${value ? '' : ' name-picker__value--placeholder'}`}
        >
          {value || placeholder}
        </span>
        <ChevronDownIcon className="icon name-picker__chevron" />
      </button>

      {open
        ? createPortal(
        <div
          {...dialogProps}
          role="dialog"
          aria-modal="true"
          aria-label="Select a boxer"
          className="sheet-backdrop is-visible"
          onClick={() => setOpen(false)}
        >
          <div
            className="bottom-sheet config-dialog is-visible"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="bottom-sheet__handle" aria-hidden="true" />
            <div className="bottom-sheet__header">
              <h2 className="bottom-sheet__title">Select a boxer</h2>
              <IconButton ariaLabel="Close boxer picker" icon={<CloseIcon />} variant="ghost" onPress={() => setOpen(false)} />
            </div>

            {options.length === 0 ? (
              <div className="boxer-picker-empty">
                <h3>Roster is empty</h3>
                <p>No saved boxers left to pick. Add athletes in Settings, then assign them here.</p>
                {onManageRoster ? (
                  <PrimaryButton
                    label="Manage in Settings"
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      setOpen(false);
                      onManageRoster();
                    }}
                    style={{ width: '100%' }}
                  />
                ) : null}
              </div>
            ) : (
              options.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="option"
                  aria-selected={name === value}
                  className="picker-option"
                  onClick={() => {
                    onSelect(name);
                    setOpen(false);
                  }}
                >
                  <span>{name}</span>
                  {name === value ? <CheckIcon /> : null}
                </button>
              ))
            )}
          </div>
        </div>,
        document.body,
      )
        : null}
    </>
  );
};

export const NamePickerField = memo(NamePickerFieldComponent);
