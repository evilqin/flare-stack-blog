import type { Editor } from "@tiptap/react";
import { CheckCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ImageSourcePicker } from "@/features/media/components/media-library/components";
import type { ImageSourceTab } from "@/features/media/components/media-library/components/image-source-picker";
import { useMediaPicker } from "@/features/media/components/media-library/hooks";
import type { MediaAsset } from "@/features/media/components/media-library/types";
import { useImagePicker } from "@/features/posts/editor/extensions/image-placeholder";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { EditorPopover } from "./editor-popover";

/**
 * The image picker below an image placeholder: upload a file, import an
 * image URL into the media library, or pick from the library. Picking puts
 * the image in the placeholder's place; Escape or a click elsewhere keeps the
 * placeholder.
 */
export function ImagePickerPopover({ editor }: { editor: Editor | null }) {
  const target = useImagePicker(editor);
  const open = target !== null;
  const [tab, setTab] = useState<ImageSourceTab>("upload");
  const tabsRef = useRef<HTMLDivElement>(null);
  const library = useMediaPicker(open);

  // Opt-in batch mode. Upstream's default is click-a-tile-to-fill; the toggle
  // switches clicks to toggling membership so several images go in at once.
  const [multi, setMulti] = useState(false);
  const [picked, setPicked] = useState<Array<MediaAsset>>([]);

  // Leaving the picker (fill, Escape, click-away) discards an unfinished batch.
  useEffect(() => {
    if (!open) {
      setMulti(false);
      setPicked([]);
    }
  }, [open]);

  const fill = (asset: MediaAsset) => {
    editor
      ?.chain()
      .fillImagePlaceholder({
        src: asset.url,
        width: asset.width || undefined,
        height: asset.height || undefined,
      })
      .focus()
      .run();
  };

  const toggle = (asset: MediaAsset) => {
    setPicked((current) =>
      current.some((item) => item.key === asset.key)
        ? current.filter((item) => item.key !== asset.key)
        : [...current, asset],
    );
  };

  /**
   * Fills the placeholder with the first pick, then appends the rest after it.
   * Done in two transactions: `fillImagePlaceholder` replaces the placeholder
   * and leaves a NodeSelection on the new image, so `selection.to` is exactly
   * where the remaining images go. They are inserted in a single
   * `insertContentAt`, since separate inserts would replace one another.
   */
  const commitMany = () => {
    const [first, ...rest] = picked;
    if (!editor || !first) return;
    editor
      .chain()
      .fillImagePlaceholder({
        src: first.url,
        width: first.width || undefined,
        height: first.height || undefined,
      })
      .run();
    if (rest.length > 0) {
      const at = editor.state.selection.to;
      editor
        .chain()
        .insertContentAt(
          at,
          rest.map((asset) => ({
            type: "image",
            attrs: {
              src: asset.url,
              width: asset.width || null,
              height: asset.height || null,
            },
          })),
        )
        .focus()
        .run();
    }
  };

  return (
    <EditorPopover
      editor={editor}
      open={open}
      anchor={target}
      onClose={() => editor?.commands.closeImagePicker()}
      initialFocus={() =>
        tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]') ??
        null
      }
      role="dialog"
      aria-label={m.editor_image_picker_title()}
      className="flex w-96 max-w-[calc(100vw-1rem)] flex-col gap-2 p-2"
    >
      <ImageSourcePicker
        tabsRef={tabsRef}
        tab={tab}
        onTabChange={setTab}
        library={library}
        onFiles={([file]) => editor?.commands.uploadImageToPlaceholder(file)}
        onSelect={multi ? toggle : fill}
        selectedKeys={
          multi ? new Set(picked.map((item) => item.key)) : undefined
        }
        libraryHeader={
          <div className="flex justify-end px-1">
            <button
              type="button"
              aria-pressed={multi}
              onClick={() => {
                setMulti((value) => !value);
                setPicked([]);
              }}
              className={cn(
                "flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors",
                multi
                  ? "bg-(--fuwari-btn-regular-bg) text-(--fuwari-primary)"
                  : "fuwari-text-50 hover:bg-(--fuwari-btn-plain-bg-hover) hover:text-(--fuwari-primary)",
              )}
            >
              <CheckCheck size={13} />
              {m.editor_insert_multi_toggle()}
            </button>
          </div>
        }
        libraryFooter={
          multi ? (
            <div className="flex items-center justify-between gap-3 border-t border-(--fuwari-input-border) px-1 pt-2">
              <span className="text-xs fuwari-text-50">
                {m.editor_insert_picked({ count: picked.length })}
              </span>
              <button
                type="button"
                disabled={picked.length === 0}
                onClick={commitMany}
                className="fuwari-btn-primary h-8 rounded-lg px-3 text-sm font-medium disabled:opacity-50"
              >
                {m.editor_insert_confirm()}
              </button>
            </div>
          ) : null
        }
      />
    </EditorPopover>
  );
}
