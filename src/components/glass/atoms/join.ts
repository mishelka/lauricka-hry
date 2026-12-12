export function join(...classes: (string | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
