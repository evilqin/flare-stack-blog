import { LayoutGrid, List } from "lucide-react";
<<<<<<< HEAD
import type { MediaKind } from "@/features/media/media.schema";
import { cn } from "@/lib/utils";
=======
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Tabs } from "@/components/ui/tabs";
>>>>>>> upstream/main
import { m } from "@/paraglide/messages";

export type MediaView = "grid" | "list";

export function MediaToolbar({
  unusedOnly,
  onUnusedOnlyChange,
  unusedCount,
  totalCount,
  view,
  onViewChange,
  mimeType,
  onMimeTypeChange,
}: {
  unusedOnly: boolean;
  onUnusedOnlyChange: (val: boolean) => void;
  unusedCount?: number;
  totalCount?: number;
  view: MediaView;
  onViewChange: (view: MediaView) => void;
  mimeType: MediaKind;
  onMimeTypeChange: (val: MediaKind) => void;
}) {
  return (
    <div className="media-workspace-toolbar">
<<<<<<< HEAD
      <div className="media-workspace-tabs">
        <button
          type="button"
          aria-pressed={!unusedOnly}
          onClick={() => onUnusedOnlyChange(false)}
        >
          {m.media_filter_all()} <span>{totalCount ?? "—"}</span>
        </button>
        <button
          type="button"
          aria-pressed={unusedOnly}
          onClick={() => onUnusedOnlyChange(true)}
        >
          {m.media_unreferenced()} <span>{unusedCount ?? "—"}</span>
        </button>
      </div>
      <div
        className="media-workspace-tabs"
        role="group"
        aria-label={m.media_kind_label()}
      >
        {(
          [
            ["all", m.media_kind_all()],
            ["image", m.media_kind_image()],
            ["audio", m.media_kind_audio()],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={mimeType === value}
            onClick={() => onMimeTypeChange(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
=======
      <Tabs
        className="media-workspace-tabs"
        aria-label={m.media_filter_label()}
        value={unusedOnly ? "unused" : "all"}
        onValueChange={(value) => onUnusedOnlyChange(value === "unused")}
        items={[
          {
            value: "all",
            label: m.media_filter_all(),
            count: totalCount ?? "—",
          },
          {
            value: "unused",
            label: m.media_unreferenced(),
            count: unusedCount ?? "—",
          },
        ]}
      />
      <SegmentedControl
>>>>>>> upstream/main
        className="media-view-switch"
        aria-label={m.media_view_label()}
        value={view}
        onValueChange={onViewChange}
        items={(
          [
            ["grid", LayoutGrid, m.media_view_grid()],
            ["list", List, m.media_view_list()],
          ] as const
        ).map(([value, Icon, label]) => ({
          value,
          label: (
            <>
              <Icon size={16} aria-hidden="true" />
              {label}
            </>
          ),
        }))}
      />
    </div>
  );
}
