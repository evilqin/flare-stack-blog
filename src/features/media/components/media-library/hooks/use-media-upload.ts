import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "@/lib/toast";
import {
  ACCEPTED_MEDIA_TYPES,
  MAX_AUDIO_FILE_SIZE,
  MAX_FILE_SIZE,
} from "@/features/media/media.schema";
import { mediaInvalidReason } from "@/features/media/utils/media-invalid-reason";
import { orpc, orpcClient } from "@/lib/orpc";
import { m } from "@/paraglide/messages";

type UploadedMedia = Awaited<ReturnType<typeof orpcClient.media.upload>>;

/** Where one file of an upload is: waiting, being sent, done or given up on. */
export type UploadFileState = "queued" | "uploading" | "done" | "failed";

export interface UploadFilesOptions {
  /**
   * Told how each file is doing, for a caller that shows every file on its
   * own; the Media a file became comes with `done`. Only files that will be
   * sent are announced, and each one ends in `done` or `failed`.
   */
  onFileState?: (
    file: File,
    state: UploadFileState,
    media?: UploadedMedia,
  ) => void;
  /** Leaves out the toast after each file, for a caller that shows them itself. */
  quietSuccess?: boolean;
}

// Browsers leave `type` empty for some audio extensions (m4a, flac), so the
// extension fills it in before the file reaches the upload procedure.
const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  mp3: "audio/mpeg",
  m4a: "audio/x-m4a",
  mp4: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  wav: "audio/wav",
  flac: "audio/flac",
};

function withInferredType(file: File) {
  if (file.type) return file;
  const extension = file.name.split(".").pop()?.toLowerCase();
  const type = extension ? MIME_BY_EXTENSION[extension] : undefined;
  if (!type) return file;
  return new File([file], file.name, {
    type,
    lastModified: file.lastModified,
  });
}

export function useMediaUpload() {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => orpcClient.media.upload({ image: file }),
  });

  /** Uploads the media files, resolving with the Media each one became. */
  const uploadFiles = async (
    files: Array<File>,
    { onFileState, quietSuccess = false }: UploadFilesOptions = {},
  ) => {
    const uploaded: Array<UploadedMedia> = [];
    const media = files
      .map(withInferredType)
      .filter((file) => ACCEPTED_MEDIA_TYPES.includes(file.type));
    if (media.length === 0) {
      toast.error(m.media_validation_file_invalid_type());
      return uploaded;
    }

    const sendable = media.filter((file) => {
      const limit = file.type.startsWith("audio/")
        ? MAX_AUDIO_FILE_SIZE
        : MAX_FILE_SIZE;
      if (file.size <= limit) return true;
      toast.error(m.media_validation_file_too_large());
      return false;
    });
    for (const file of sendable) onFileState?.(file, "queued");

    setProgress({ current: 0, total: sendable.length });
    try {
      for (let i = 0; i < sendable.length; i++) {
        const file = sendable[i];
        setProgress({ current: i + 1, total: sendable.length });
        onFileState?.(file, "uploading");
        try {
          const uploadedMedia = await uploadMutation.mutateAsync(file);
          uploaded.push(uploadedMedia);
          if (!quietSuccess) toast.success(m.media_upload_success());
          onFileState?.(file, "done", uploadedMedia);
        } catch (error) {
          toast.error(m.media_upload_fail({ name: file.name }), {
            description: mediaInvalidReason(error),
          });
          onFileState?.(file, "failed");
        }
      }
      await queryClient.invalidateQueries({ queryKey: orpc.media.key() });
    } finally {
      setProgress(null);
    }
    return uploaded;
  };

  return {
    uploadFiles,
    progress,
    isUploading: progress != null,
  };
}
