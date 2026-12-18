import { summarizeTags } from "../utils/tags";
import type { TagColors } from "../types/tags";
import * as React from "react";
import type { SubscriptionItem } from "../types/models";
import { TagsView } from "../components/TagsView";

export function TagsPage({
  items,
  tagColors,
  tagOrder,
  onReorderTags,
  onSetTagColor,
  onRenameTag,
  onRemoveTag,
}: {
  items: SubscriptionItem[];
  tagColors: TagColors;

  tagOrder: string[];
  onReorderTags: (next: string[]) => void;

  onSetTagColor: (tag: string, color: string) => Promise<void>;
  onRenameTag: (oldTag: string, newTag: string) => Promise<void>;
  onRemoveTag: (tag: string) => Promise<void>;
}) {
  const summary = React.useMemo(() => summarizeTags(items, tagOrder), [items, tagOrder]);

  return (
    <TagsView
      countMap={summary.counts}
      tagColors={tagColors}
      tagOrder={summary.order}
      onReorderTags={onReorderTags}
      onSetTagColor={onSetTagColor}
      onRenameTag={onRenameTag}
      onRemoveTag={onRemoveTag}
    />
  );
}
