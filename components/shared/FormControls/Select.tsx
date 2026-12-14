"use client";

import {
  Button, FieldError, Label, ListBox, ListBoxItem, Popover, Select as AriaSelect, SelectValue, Text,
} from "react-aria-components";
import { faChevronDown, faCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import styles from "./FormControls.module.css";

type Props = {
  label: string;
  options: { value: string; label: string; disabled?: boolean }[];
  value?: string | null;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
  id?: string;
  disabled?: boolean;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  "aria-describedby"?: string;
};

export default function Select({
  label, options, value, defaultValue, onChange, placeholder, name, id, disabled, required,
  hint, error, className = "", "aria-describedby": describedBy,
}: Props) {
  return (
    <AriaSelect id={id} className={styles.field} name={name} isDisabled={disabled} isRequired={required}
      isInvalid={Boolean(error)} aria-describedby={describedBy} placeholder={placeholder}
      selectedKey={value} defaultSelectedKey={defaultValue}
      onSelectionChange={(key) => { if (typeof key === "string") onChange?.(key); }}>
      <Label className={styles.label}>{label}</Label>
      <Button className={`${styles.control} ${styles.selectTrigger} ${error ? styles.invalid : ""} ${className}`}>
        <SelectValue className={styles.selectValue} />
        <FontAwesomeIcon icon={faChevronDown} aria-hidden="true" className={styles.selectChevron} />
      </Button>
      {hint && <Text slot="description" className={styles.message}>{hint}</Text>}
      {error && <FieldError className={styles.error}>{error}</FieldError>}
      <Popover className={styles.popover}>
        <ListBox className={styles.listbox}>
          {options.map((option) => (
            <ListBoxItem key={option.value} id={option.value} textValue={option.label}
              isDisabled={option.disabled} className={styles.option}>
              {({ isSelected }) => <>{option.label}{isSelected && <FontAwesomeIcon icon={faCheck} aria-hidden="true" />}</>}
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </AriaSelect>
  );
}
