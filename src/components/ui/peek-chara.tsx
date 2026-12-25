import Image from "next/image";

export function PeekChara() {
  return (
    <Image
      src="/chara.webp"
      alt=""
      aria-hidden="true"
      width={240}
      height={240}
      sizes="96px"
      className={[
        "pointer-events-none -z-20 absolute top-0 right-5 w-16 md:w-20",
        "translate-y-0 scale-90 rotate-[4deg] opacity-0",
        "group-hover:-translate-y-[57%] group-hover:translate-x-1",
        "group-hover:scale-100 group-hover:rotate-[8deg]",
        "group-hover:opacity-100",
        "transition-[translate,scale,rotate,opacity] duration-500 ease-bounce",
        "motion-reduce:group-hover:-translate-y-[58%]",
      ].join(" ")}
    />
  );
}
