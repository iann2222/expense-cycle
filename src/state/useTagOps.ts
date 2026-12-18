import type { SubscriptionItem } from "../types/models";
import type { TagSettings } from "./useTagColors";

export function useTagOps(args: TagSettings & {
  items: SubscriptionItem[];
  onRenamed: (from: string, to: string) => void;
  updateMany: (items: SubscriptionItem[], tags: TagSettings) => Promise<void>;
}) {
  async function changeTag(from: string, to?: string) {
    const transform = (tags: string[]) => Array.from(new Set(
      tags.flatMap((tag) => tag !== from ? [tag] : to ? [to] : [])
    ));
    const changes = args.items.filter((it) => it.tags.includes(from))
      .map((it) => ({ ...it, tags: transform(it.tags) }));
    const tagColors = { ...args.tagColors };
    if (to && tagColors[from] && !tagColors[to]) tagColors[to] = tagColors[from];
    delete tagColors[from];
    await args.updateMany(changes, { tagColors, tagOrder: transform(args.tagOrder) });
    if (to) args.onRenamed(from, to);
  }

  return {
    renameTag: (from: string, to: string) => changeTag(from, to.trim()),
    removeTag: (tag: string) => changeTag(tag),
  };
}
