import { Search } from "lucide-react";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

type NoMatchesEmptyProps = {
  title: string;
  description: string;
  className?: string;
};

/**
 * Compact empty state rendered when toolbar search or filters return zero rows.
 */
export function NoMatchesEmpty({
  title,
  description,
  className,
}: NoMatchesEmptyProps) {
  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-12">
          <Search className="size-6" aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
