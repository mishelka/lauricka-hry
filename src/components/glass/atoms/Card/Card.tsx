import type { ComponentPropsWithoutRef } from "react";
import { join } from "../join";
import s from "./Card.module.scss";

type Props = ComponentPropsWithoutRef<"article"> & { variant?: "default" | "highlighted" | "muted"; hoverable?: boolean };

export function Card({ className, variant = "default", hoverable = true, ...props }: Props) {
  return <article {...props} className={join(s.root, className)} data-variant={variant} data-static={!hoverable || undefined} />;
}
