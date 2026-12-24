import * as RadixSelect from "@radix-ui/react-select";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import "./Select.css";

function Select({
  value,
  onValueChange,
  options = [],
  placeholder = "Select an option",
  disabled = false,
  required = false,
  name,
  id,
  className = "",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}) {
  const [portalContainer, setPortalContainer] = useState(null);

  function handleTriggerRef(element) {
    if (element) {
      setPortalContainer(element.closest("dialog"));
    }
  }
  return (
    <RadixSelect.Root
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      required={required}
      name={name}
    >
      <RadixSelect.Trigger
        ref={handleTriggerRef}
        id={id}
        className={`select-trigger ${className}`.trim()}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
      >
        <RadixSelect.Value placeholder={placeholder} />

        <RadixSelect.Icon className="select-icon">
          <ChevronDown size={16} />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>

      <RadixSelect.Portal container={portalContainer ?? undefined}>
        <RadixSelect.Content
          className="select-content"
          position="popper"
          sideOffset={6}
          collisionPadding={12}
        >
          <RadixSelect.ScrollUpButton className="select-scroll-button">
            <ChevronUp size={16} />
          </RadixSelect.ScrollUpButton>

          <RadixSelect.Viewport className="select-viewport">
            {options.map((option) => (
              <RadixSelect.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="select-option"
              >
                <RadixSelect.ItemText>
                  {option.label}
                </RadixSelect.ItemText>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>

          <RadixSelect.ScrollDownButton className="select-scroll-button">
            <ChevronDown size={16} />
          </RadixSelect.ScrollDownButton>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}

export default Select;