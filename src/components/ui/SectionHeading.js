import { cn } from "@/lib/utils";

/**
 * Reusable section heading component with semantic heading (defaults to <h2>),
 * optional eyebrow label, optional description, and responsive logical alignment (start / center).
 *
 * @param {Object} props
 * @param {React.ReactNode} [props.title] - Section heading title
 * @param {React.ReactNode} [props.eyebrow] - Small uppercase category/kicker badge or text
 * @param {React.ReactNode} [props.description] - Supporting descriptive text
 * @param {"start"|"center"} [props.align="start"] - Alignment (respects RTL/LTR)
 * @param {"h1"|"h2"} [props.as="h2"] - Semantic heading tag to render
 * @param {string} [props.className] - Additional wrapper CSS classes
 * @param {React.ReactNode} [props.children] - Alternative or additional heading content
 */
export function SectionHeading({
  title,
  eyebrow,
  description,
  align = "start",
  as: Component = "h2",
  className = "",
  children,
  ...props
}) {
  const isCenter = align === "center";
  const headingText = title || children;
  const HeadingTag = Component === "h1" ? "h1" : "h2";

  return (
    <div
      className={cn(
        "flex flex-col",
        isCenter ? "items-center text-center" : "items-start text-start",
        className
      )}
      {...props}
    >
      {eyebrow && (
        <span className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-primary ltr:font-mono rtl:font-fa rtl:tracking-normal sm:text-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          <span>{eyebrow}</span>
        </span>
      )}
      {headingText && (
        <HeadingTag className="font-editorial text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
          {headingText}
        </HeadingTag>
      )}
      {description && (
        <p className="mt-3 max-w-2xl text-base text-muted sm:text-lg">
          {description}
        </p>
      )}
    </div>
  );
}

export default SectionHeading;
