import { errorCodes } from "@/lib/errorCodes";
import { FORM_MAX_LENGTH } from "@/lib/formLengths";
import { isMemberRateLimited, RATE_LIMITED_MESSAGE } from "@/lib/formRateLimit";
import { createMailer } from "@/lib/mail";
import { readProfileName } from "@/lib/memberName";
import { getContactEmail } from "@/lib/siteSettings";
import { requireUser } from "@/utils/auth";
import { escapeHtml, escapeHtmlWithBreaks } from "@repo/domain/utils/html";
import { NextRequest, NextResponse } from "next/server";

// Contract used by the mobile app (support_contact_screen.dart): POST
// { subject, message } with `Authorization: Bearer <access token>`; answers
// { success, message } and the app shows `message` on failure. Members only
// (utils/auth.ts requireUser: an account with a profile row).

interface MobileContactBody {
  subject: string;
  message: string;
}

const SEND_FAILED = {
  success: false,
  message: "Une erreur est survenue lors de l'envoi du message",
};

const SESSION_INVALID = {
  success: false,
  message: "Session invalide ou expirée",
};

const NOT_A_MEMBER = {
  success: false,
  message: "Accès réservé aux membres",
};

export async function POST(request: NextRequest) {
  try {
    // The caller's own client, so reading their profile goes through
    // row-level security like any request from the app.
    const auth = await requireUser();
    if (!auth.authorized) {
      return NextResponse.json(
        auth.status === 403 ? NOT_A_MEMBER : SESSION_INVALID,
        { status: auth.status },
      );
    }
    const { supabase, user } = auth;
    if (!user.email) {
      return NextResponse.json(SESSION_INVALID, { status: 401 });
    }

    const { subject, message } =
      (await request.json()) as Partial<MobileContactBody>;

    if (
      typeof subject !== "string" ||
      typeof message !== "string" ||
      !subject.trim() ||
      !message.trim()
    ) {
      console.warn(
        "[api/contact/mobile] Validation failed: subject or message empty",
      );
      return NextResponse.json(
        {
          success: false,
          message: "Le sujet et le message sont requis",
        },
        { status: 400 },
      );
    }

    if (message.trim().length < 10) {
      return NextResponse.json(
        {
          success: false,
          message: "Le message doit contenir au moins 10 caractères",
        },
        { status: 400 },
      );
    }

    if (
      subject.length > FORM_MAX_LENGTH.subject ||
      message.length > FORM_MAX_LENGTH.message
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `Le message est trop long (${FORM_MAX_LENGTH.message} caractères au plus)`,
        },
        { status: 400 },
      );
    }

    // Per member account, before anything is sent (lib/formRateLimit.ts).
    if (await isMemberRateLimited("contact-mobile", user.id)) {
      return NextResponse.json(
        { success: false, message: RATE_LIMITED_MESSAGE },
        { status: 429 },
      );
    }

    const mailer = createMailer();
    if (!mailer) {
      console.error("[api/contact/mobile] Email service not configured");
      return NextResponse.json(
        {
          success: false,
          message: "Service d'email non configuré",
        },
        { status: 500 },
      );
    }

    // The member's name on their profile, not the account's metadata.
    const displayName = await readProfileName(supabase, user.id);
    const firstName =
      displayName?.split(" ")[0] || user.email.split("@")[0] || "Utilisateur";

    // Send email to support
    await mailer.transporter.sendMail({
      from: mailer.from,
      to: await getContactEmail(),
      subject: `[App] ${subject} - ${user.email}`,
      html: `
        <p><strong>Depuis l'application mobile</strong></p>
        <p>Nom / Prénom: ${escapeHtml(displayName ?? "Non renseigné")}</p>
        <p>Email: ${escapeHtml(user.email)}</p>
        <p>Sujet: ${escapeHtml(subject)}</p>
        <p>Message:</p>
        <p>${escapeHtmlWithBreaks(message)}</p>
      `,
    });

    // Send confirmation email to user
    await mailer.transporter.sendMail({
      from: mailer.from,
      to: user.email,
      subject: "Votre demande de contact a bien été envoyée",
      html: `
        <p>Bonjour ${escapeHtml(firstName)} !</p>
        <p>L'équipe du Bon Tempérament vous remercie pour votre demande de contact. Nous traiterons votre demande dans les meilleurs délais.</p>
        <p>Chaleureusement et musicalement,</p>
        <p>L'équipe <strong>Le Bon Tempérament</strong></p>
      `,
    });

    return NextResponse.json({
      success: true,
      message: "Votre demande de contact a bien été envoyée",
    });
  } catch (error) {
    console.error("[api/contact/mobile] Email error:", errorCodes(error));
    return NextResponse.json(SEND_FAILED, { status: 500 });
  }
}
