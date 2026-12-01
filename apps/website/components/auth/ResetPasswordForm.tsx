"use client";

import { LinkButton } from "@/components/LinkButton";
import RouteNames from "@/utils/routes";
import { loadBrowserClient } from "@/utils/supabase/lazy";
import { Button, FieldError, Input, Label, TextField } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FiLoader } from "react-icons/fi";
import { IoIosArrowRoundBack } from "react-icons/io";

import { toast } from "@heroui/react";

export default function ResetPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const supabase = await loadBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.NEXT_PUBLIC_BASE_URL}/auth/update-password`,
      });

      if (error) {
        toast.danger("Aïe aïe aïe !", {
          description: "Il y a eu un petit souci technique... On réessaie ? 🛠️",
        });

        return;
      }

      setSubmitted(true);
      toast.success("C'est parti !", {
        description:
          "Un email magique vient de s'envoler vers ta boîte mail 🪄",
      });
    } catch (error) {
      console.error("Reset password error:", error);
      toast.danger("Aïe aïe aïe !", {
        description: "Il y a eu un petit souci technique... On réessaie ? 🛠️",
      });
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-foreground text-2xl font-bold">
            Mission accomplie ! ✨
          </h1>
          <p className="text-muted text-sm text-balance">
            File vite checker ta boîte mail, un message t&apos;attend pour
            récupérer ton accès !
          </p>
          <p className="text-muted text-sm text-balance">
            Rien reçu après quelques minutes, même dans les spams ? Ton compte
            utilise peut-être une autre adresse : réessaie avec celle-ci.
          </p>
        </div>
        <Button
          onPress={() => router.push(RouteNames.AUTH.LOGIN)}
          className="w-full"
        >
          Retour à la connexion
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-foreground text-2xl font-bold">
          Oups, petit trou de mémoire ?
        </h1>
        <p className="text-foreground/50 text-sm text-balance">
          Pas de panique ! Donne-nous ton email et on t&apos;aide à retrouver
          tes accès 🔑
        </p>
      </div>
      <div className="grid gap-6">
        <div className="grid gap-2">
          <TextField name="email" type="email" isRequired isDisabled={loading}>
            <Label>Email</Label>
            <Input
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <FieldError />
          </TextField>
        </div>
        <div className="flex flex-col gap-2">
          <Button
            type="submit"
            variant="primary"
            className="w-full gap-2"
            isDisabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <>
                <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                La magie opère...
              </>
            ) : (
              "Envoyer le sésame ✨"
            )}
          </Button>
          <LinkButton
            variant="outline"
            className="w-full"
            href={RouteNames.AUTH.LOGIN}
          >
            <IoIosArrowRoundBack className="mr-2 size-5" />
            Retour à la connexion
          </LinkButton>
        </div>
      </div>
    </form>
  );
}
