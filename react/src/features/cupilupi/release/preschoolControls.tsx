import {forwardRef,type ComponentPropsWithoutRef} from "react";

export const Button=forwardRef<HTMLButtonElement,ComponentPropsWithoutRef<"button">&{variant?:string}>(
  function PreschoolButton({variant,type="button",...p},ref){return <button {...p} ref={ref} type={type} data-variant={variant}/>;});
export function Card({hoverable: _hoverable,className,...p}:ComponentPropsWithoutRef<"div">&{hoverable?:boolean}){
  return <div {...p} className={["preschool-board",className].filter(Boolean).join(" ")}/>;
}
export function Icon({name}:{name:"close"}){
  return <span aria-hidden="true">{name==="close"?"×":""}</span>;
}
