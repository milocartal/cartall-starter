import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
  createUploadInput,
  fileIdInput,
  listFilesInput
} from "@/modules/storage/schemas";
import {
  completeUpload,
  createDownloadUrl,
  createUpload,
  deleteFile,
  listFiles,
  setOrganizationLogo,
  setUserAvatar
} from "@/modules/storage/server/storage.service";
import { organizationIdInput } from "@/modules/organizations/schemas";

export const storageRouter = createTRPCRouter({
  list: protectedProcedure
    .input(listFilesInput)
    .query(({ ctx, input }) => listFiles(ctx.session.user.id, input)),
  createUpload: protectedProcedure
    .input(createUploadInput)
    .mutation(({ ctx, input }) => createUpload(ctx.session.user.id, input)),
  completeUpload: protectedProcedure
    .input(fileIdInput)
    .mutation(({ ctx, input }) =>
      completeUpload(ctx.session.user.id, input.fileId)
    ),
  downloadUrl: protectedProcedure
    .input(fileIdInput)
    .query(({ ctx, input }) =>
      createDownloadUrl(ctx.session.user.id, input.fileId)
    ),
  delete: protectedProcedure
    .input(fileIdInput)
    .mutation(({ ctx, input }) =>
      deleteFile(ctx.session.user.id, input.fileId)
    ),
  setAvatar: protectedProcedure
    .input(fileIdInput)
    .mutation(({ ctx, input }) =>
      setUserAvatar(ctx.session.user.id, input.fileId)
    ),
  setOrganizationLogo: protectedProcedure
    .input(organizationIdInput.extend(fileIdInput.shape))
    .mutation(({ ctx, input }) =>
      setOrganizationLogo(
        ctx.session.user.id,
        input.organizationId,
        input.fileId
      )
    )
});
