import { Button } from "@garage-comics/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@garage-comics/ui/components/field";
import { Input } from "@garage-comics/ui/components/input";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import type { ChangeEvent } from "react";
import { toast } from "sonner";

import { AuthorAvatar } from "@/components/author-avatar";
import { removeAuthorPhoto, saveAuthorPhoto } from "@/functions/authors";
import { prepareAuthorPhoto } from "@/lib/author-photo-image";

const FAILURE = "No pudimos guardar tu foto. Intenta de nuevo en un momento.";

/** The photo has its own panel, apart from the profile form, so choosing one never submits or resets the text being typed. */
export const AuthorPhotoPanel = ({
  displayName,
  photoUrl,
}: {
  displayName: string;
  photoUrl: string | null;
}) => {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const upload = async (file: File) => {
    const prepared = await prepareAuthorPhoto(file).catch(() => null);

    if (prepared?.status !== "ready") {
      toast.error(prepared?.message ?? FAILURE);

      return;
    }

    const data = new FormData();

    data.set("photo", prepared.photo, "foto.jpg");

    const result = await saveAuthorPhoto({ data }).catch(() => null);

    if (result?.status === "saved") {
      toast.success("Guardamos tu foto.");
      await router.invalidate();
    } else {
      toast.error(
        result?.status === "invalid" && result.message !== undefined
          ? result.message
          : FAILURE
      );
    }
  };

  const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (file === undefined) {
      return;
    }

    setIsPending(true);
    await upload(file);
    // Clearing it lets the same file be chosen again.
    input.value = "";
    setIsPending(false);
  };

  const handleRemove = async () => {
    setIsPending(true);

    const result = await removeAuthorPhoto().catch(() => null);

    setIsPending(false);

    if (result?.status === "removed") {
      toast.success("Quitamos tu foto.");
      await router.invalidate();
    } else {
      toast.error("No pudimos quitar tu foto. Intenta de nuevo en un momento.");
    }
  };

  return (
    <section className="panel max-w-2xl p-6 sm:p-8">
      <FieldGroup>
        <div className="flex items-center gap-5">
          <AuthorAvatar
            name={displayName}
            photoUrl={photoUrl}
            className="size-24 shrink-0 text-3xl"
          />
          <Field>
            <FieldLabel htmlFor="photo">Foto de perfil</FieldLabel>
            <Input
              id="photo"
              type="file"
              accept="image/*"
              disabled={isPending}
              onChange={(event) => {
                void handleChange(event);
              }}
            />
            <FieldDescription>
              Usamos el centro de la imagen, en un círculo. Se ve en tu página
              pública.
            </FieldDescription>
          </Field>
        </div>
        {photoUrl === null ? null : (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            disabled={isPending}
            onClick={() => {
              void handleRemove();
            }}
          >
            Quitar foto
          </Button>
        )}
      </FieldGroup>
    </section>
  );
};
