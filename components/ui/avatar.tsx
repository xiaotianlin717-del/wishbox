export function Avatar({
  name,
  color,
  size = "md",
}: {
  name: string;
  color?: string;
  size?: "sm" | "md" | "lg";
}) {
  const className = size === "sm" ? "avatar avatar-sm" : size === "lg" ? "avatar avatar-lg" : "avatar";
  return (
    <span className={className} style={{ background: color ?? "var(--rose)" }} aria-hidden="true">
      {name.slice(0, 1)}
    </span>
  );
}
