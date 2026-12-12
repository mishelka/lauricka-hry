import type { ReactNode } from "react";
type Props = { as?: "h1" | "h2" | "h3" | "h4" | "p" | "span"; variant?: "title" | "heading" | "body" | "eyebrow"; children: ReactNode; className?: string };
import { join } from "../join";
import s from "./Typography.module.scss";

export function Typography({ as: Element = "p", variant = "body", className, children }: Props) {
  return <Element className={join(s[variant], className)}>{children}</Element>;
}
