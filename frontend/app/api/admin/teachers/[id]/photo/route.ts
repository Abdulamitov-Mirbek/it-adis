import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { MAX_PHOTO_BYTES, uploadTeacherPhoto } from "@/lib/server/content";
import { badRequest, handle } from "@/lib/server/http";

/**
 * Teacher photo upload: multipart/form-data with the image under `file`.
 * Multipart rather than a base64 JSON field, which would inflate the image by a
 * third and blow through the JSON body cap.
 *
 * The 4 MB photo limit sits under Vercel's 4.5 MB request-body ceiling, with
 * room for the multipart envelope around the file.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handle("POST /api/admin/teachers/:id/photo", async () => {
    await requireAdmin(req);

    const contentType = req.headers.get("content-type");
    if (!contentType?.includes("multipart/form-data")) {
      throw badRequest("Expected a multipart/form-data upload");
    }

    // Rejected on the declared size so an oversized upload is never buffered.
    const declaredLength = Number(req.headers.get("content-length") ?? 0);
    // The multipart envelope adds a few hundred bytes around the file itself.
    if (declaredLength > MAX_PHOTO_BYTES + 64 * 1024) {
      throw badRequest("Image must be 4 MB or smaller");
    }

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw badRequest("Could not read the upload. Try again.");
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      throw badRequest("No file was uploaded under the field 'file'.");
    }

    return uploadTeacherPhoto(id, file);
  });
}
