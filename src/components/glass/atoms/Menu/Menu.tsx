import type { ComponentPropsWithoutRef } from "react";
import { SlidingSelection, useSlidingSelection } from "../SlidingSelection/SlidingSelection";
import { join } from "../join";
import s from "./Menu.module.scss";

type Props = Omit<ComponentPropsWithoutRef<"nav">, "aria-label"> & {
  label: string;
  variant?: "bar" | "stacked";
  width?: "content" | "fill";
  animateActive?: boolean;
};

export function Menu({ children, label, className, variant = "bar", width = "content", animateActive = false, ...props }: Props) {
  const { track, frame } = useSlidingSelection('[aria-current="page"]', children, undefined, animateActive);
  return <nav {...props} aria-label={label} data-variant={variant} data-width={width}
    className={join(s.root, className)}>
    <div className={s.track} ref={track} data-has-indicator={!!frame || undefined}>
      <SlidingSelection frame={frame} />
      <ul className={s.list}>{children}</ul>
    </div>
  </nav>;
}
