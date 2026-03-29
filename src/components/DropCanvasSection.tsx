import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { ReactNode } from "react";
import type { DragPayload } from "../types";

interface DropCanvasSectionProps {
  id: string;
  dropData: DragPayload;
  title: string;
  hint: string;
  emptyLabel: string;
  children: ReactNode;
  itemIds: string[];
}

export const DropCanvasSection = ({
  id,
  dropData,
  title,
  hint,
  emptyLabel,
  children,
  itemIds,
}: DropCanvasSectionProps) => {
  const { setNodeRef, isOver } = useDroppable({ id, data: dropData });

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-app-label">
          {title}
        </h3>
        <span className="text-[10px] text-app-hint">{hint}</span>
      </div>
      <div
        ref={setNodeRef}
        className={[
          "min-h-[120px] rounded-xl border-2 border-dashed p-3 transition-colors",
          isOver
            ? "border-app-drop-active-border bg-app-drop-active"
            : "border-app-drop-idle-border bg-app-drop-idle",
        ].join(" ")}
      >
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          {itemIds.length === 0 ? (
            <p className="flex h-[88px] items-center justify-center text-center text-sm text-app-empty">
              {emptyLabel}
            </p>
          ) : (
            <div className="flex flex-col gap-2">{children}</div>
          )}
        </SortableContext>
      </div>
    </div>
  );
};
