import type * as React from "react";
import { Box } from "@mui/material";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { DraggableSyntheticListeners } from "@dnd-kit/core";

export function SortableTagRow({
  id,
  children,
}: {
  id: string;
  children: (args: {
    setActivatorNodeRef: (node: HTMLElement | null) => void;
    listeners?: DraggableSyntheticListeners;
    attributes: ReturnType<typeof useSortable>["attributes"];
    isDragging: boolean;
  }) => React.ReactNode;
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <Box
      ref={setNodeRef}
      style={style}
      sx={{
        ...(isDragging
          ? {
              bgcolor: "background.paper",
              borderRadius: 1,
              boxShadow: 3,
            }
          : {}),
      }}
    >
      {children({
        setActivatorNodeRef,
        listeners,
        attributes,
        isDragging,
      })}
    </Box>
  );
}
