export default function Tooltip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center">
      <svg
        className="h-3.5 w-3.5 cursor-help text-slate-300 transition-colors group-hover:text-slate-500"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
        />
      </svg>
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2.5 w-64 -translate-x-1/2 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200 shadow-2xl opacity-0 transition-opacity duration-150 group-hover:opacity-100">
        {text}
        <span className="absolute -bottom-[5px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-slate-900" />
      </span>
    </span>
  );
}
