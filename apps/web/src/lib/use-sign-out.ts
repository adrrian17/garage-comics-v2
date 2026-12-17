import { useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";
import { logoutConnect } from "@/lib/stripe-connect";

export const useSignOut = () => {
  const [isPending, setIsPending] = useState(false);

  const signOut = async () => {
    setIsPending(true);
    const result = await authClient.signOut().catch(() => null);

    if (result === null || result.error) {
      setIsPending(false);
      toast.error("No pudimos cerrar tu sesión. Intenta de nuevo.");

      return;
    }

    await logoutConnect();
    // A full page load drops what this tab still holds for the signed-out user: loader data and the Connect.js session, which cannot restart in the same page.
    // isPending stays true until that load replaces the page.
    window.location.assign("/");
  };

  return { signOut, isPending };
};
