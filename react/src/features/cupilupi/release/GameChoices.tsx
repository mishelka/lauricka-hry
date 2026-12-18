import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Button } from "./preschoolControls";
import s from "./GameChoices.module.scss";

const tones = ["violet", "ocean", "mint", "raspberry"] as const;
type Choice<T> = {
  value: T;
  label: ReactNode;
  disabled?: boolean;
  status?: "correct" | "incorrect";
  feedback?: ReactNode;
};

export function GameChoices<T extends string | number>({ label, labelSize = "symbol", choices, onChoose }: {
  label: string;
  labelSize?: "symbol" | "word";
  choices: readonly Choice<T>[];
  onChoose: (value: T) => void;
}) {
  return <div className={s.choices} role="group" aria-label={label} data-game-choices data-label-size={labelSize}>
    {choices.map(({ value, label: option, disabled, status, feedback }, index) => (
      <Button key={value} className={s.choice} data-game-choice variant="secondary" data-tone={tones[index]}
        data-state={status} disabled={disabled} onClick={() => onChoose(value)}>
        {option}{feedback}
      </Button>
    ))}
  </div>;
}

/**
 * Main in-game action. “Pustiť písmenko” is the reference for font, icon and shape.
 * Icon-only navigation, answer tiles and keypad digits use separate roles.
 */
export const ChildGamePrimaryButton = forwardRef<HTMLButtonElement, Omit<ComponentPropsWithoutRef<typeof Button>, "variant"> & { density?: "keypad" }>(
  function ChildGamePrimaryButton({ className, density, ...props }, ref) {
    return <Button {...props} ref={ref} data-game-primary data-game-density={density} className={className ? `${s.primary} ${className}` : s.primary} variant="primary" />;
  },
);
