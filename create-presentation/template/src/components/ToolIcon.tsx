// Tool icons, drawn inline so the duotone layer takes the accent colour. Hammer and screwdriver are
// Phosphor's duotone icons (Phosphor Icons 2.1.1, phosphoricons.com, MIT, Copyright (c) 2023
// Phosphor Icons); the 3D printer is drawn in the same style (256 grid, 16 stroke), since Phosphor
// has none. Any other Phosphor duotone icon drops in the same way: its two paths, tone and line.

export type ToolKind = "hammer" | "screwdriver" | "printer";

const PHOSPHOR: Record<"hammer" | "screwdriver", { tone: string; line: string }> = {
  hammer: {
    tone: "M245.66,129,217,157.66a8,8,0,0,1-11.3,0L168.1,120l-28,28-32-32,28-28L80,31.78a87.81,87.81,0,0,1,98.31,18l67.35,67.89A8,8,0,0,1,245.66,129Z",
    line: "M251.34,112,183.88,44.08a96.1,96.1,0,0,0-135.77,0l-.09.09L34.25,58.4A8,8,0,0,0,45.74,69.53L59.47,55.35a79.92,79.92,0,0,1,18.71-13.9L124.68,88l-96,96a16,16,0,0,0,0,22.63l20.69,20.69a16,16,0,0,0,22.63,0l96-96,14.34,14.34h0L200,163.3a16,16,0,0,0,22.63,0l28.69-28.69A16,16,0,0,0,251.34,112ZM60.68,216,40,195.31l68-68L128.68,148ZM162.34,114.32,140,136.67,119.31,116l22.35-22.35a8,8,0,0,0,0-11.32L94.32,35a80,80,0,0,1,78.23,20.41l44.22,44.51L188,128.66l-14.34-14.34A8,8,0,0,0,162.34,114.32Zm49,37.66-12-12L228,111.25l12,12Z",
  },
  screwdriver: {
    tone: "M227.57,88.43l-53.23,53.23a8,8,0,0,1-5.65,2.34H152a8,8,0,0,0-8,8v16.83a8,8,0,0,1-1.62,4.83l-8,8a8,8,0,0,1-11.32,0L74.34,132.94a8,8,0,0,1,0-11.32l8-8A8,8,0,0,1,87.17,112H104a8,8,0,0,0,8-8V87.31a8,8,0,0,1,2.34-5.65l53.23-53.23a42.42,42.42,0,0,1,60,0h0A42.42,42.42,0,0,1,227.57,88.43Z",
    line: "M205.66,50.32a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32-11.31l56-56A8,8,0,0,1,205.66,50.32ZM248,58.41a50.13,50.13,0,0,1-14.77,35.66L180,147.3A15.86,15.86,0,0,1,168.69,152H152v16.83a16,16,0,0,1-3.25,9.66,8.08,8.08,0,0,1-.72.83l-8,8a16,16,0,0,1-22.62,0L98.7,168.6l-77,77.06a8,8,0,0,1-11.32-11.32l77.05-77.05-18.7-18.71a16,16,0,0,1,0-22.63l8-8a8,8,0,0,1,.82-.72A16.14,16.14,0,0,1,87.17,104H104V87.3A15.92,15.92,0,0,1,108.68,76l53.24-53.23A50.43,50.43,0,0,1,248,58.41Zm-16,0a34.43,34.43,0,0,0-58.77-24.35L120,87.3V104a16,16,0,0,1-16,16H87.28L80,127.27,128.72,176l7.28-7.28V152a16,16,0,0,1,16-16h16.69l53.23-53.24A34.21,34.21,0,0,0,232,58.41Z",
  },
};

export function ToolIcon({ kind, className }: { kind: ToolKind; className?: string }) {
  if (kind === "printer") {
    return (
      <svg className={className} viewBox="0 0 256 256" aria-hidden="true">
        <g fill="var(--accent)">
          <path d="M100 216v-40a8 8 0 0 1 8-8h40a8 8 0 0 1 8 8v40Z" />
          <path d="M104 72h48v32l-24 24-24-24Z" />
        </g>
        <g fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 232V48a16 16 0 0 1 16-16h144a16 16 0 0 1 16 16v184" />
          <path d="M40 216h176" />
          <path d="M40 88h64M152 88h64" />
          <path d="M104 72h48v32l-24 24-24-24Z" />
          <path d="M128 128v12" />
          <path d="M100 216v-40a8 8 0 0 1 8-8h40a8 8 0 0 1 8 8v40" />
          <path d="M100 194h56" />
        </g>
      </svg>
    );
  }
  const p = PHOSPHOR[kind];
  return (
    <svg className={className} viewBox="0 0 256 256" aria-hidden="true">
      <path d={p.tone} fill="var(--accent)" />
      <path d={p.line} fill="currentColor" />
    </svg>
  );
}
