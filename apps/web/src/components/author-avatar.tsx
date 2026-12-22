import { cn } from "@garage-comics/ui/lib/utils";

import { initials } from "@/lib/author";

const PHOTO_PIXELS = 192;

/**
 * An Author's photo in a circle, or their initials on the `seal` shape when they have none.
 * It is decorative: the name always sits next to it, so a screen reader skips it.
 */
export const AuthorAvatar = ({
  name,
  photoUrl,
  className,
}: {
  name: string;
  photoUrl: string | null;
  className?: string;
}) => {
  if (photoUrl === null) {
    return (
      <span
        aria-hidden
        className={cn(
          "seal bg-print text-print-foreground font-display grid place-items-center font-semibold tracking-tight",
          className
        )}
      >
        {initials(name)}
      </span>
    );
  }

  return (
    <img
      src={photoUrl}
      alt=""
      aria-hidden
      width={PHOTO_PIXELS}
      height={PHOTO_PIXELS}
      className={cn("bg-muted rounded-full object-cover", className)}
    />
  );
};
