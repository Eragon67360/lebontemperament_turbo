import {
  insertPendingMemory,
  pendingMemoryRow,
} from "@/lib/anniversaryMemories";
import { errorCodes } from "@/lib/errorCodes";
import { getPublicFeatureFlags } from "@/lib/featureFlags";
import { FORM_MAX_LENGTH, isTooLong } from "@/lib/formLengths";
import { isFormRateLimited, RATE_LIMITED_MESSAGE } from "@/lib/formRateLimit";
import { createMailer } from "@/lib/mail";
import { getContactEmail } from "@/lib/siteSettings";
import { checkAdminAuth } from "@/utils/auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { isValidEmail } from "@repo/domain/utils/email";
import { detectFormAbuse } from "@repo/domain/utils/formAbuse";
import { escapeHtml, escapeHtmlWithBreaks } from "@repo/domain/utils/html";
import { NextResponse } from "next/server";

// Confirmation to the address the visitor typed: fixed text, nothing they
// typed is repeated.
const userConfirmationEmail = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Merci pour votre témoignage !</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .email-wrapper {
            background-color: #ffffff;
            border-radius: 8px;
            padding: 40px;
            margin: 20px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        .logo {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo img {
            width: 120px;
            height: auto;
        }
        h1 {
            color: #18858b;
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 20px;
            text-align: center;
        }
        p {
            color: #666666;
            font-size: 16px;
            margin-bottom: 24px;
            text-align: center;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eeeeee;
            color: #999999;
            font-size: 14px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="email-wrapper">
            <div class="logo">
                <img src="https://admin.lebontemperament.com/picto.svg" alt="Le Bon Tempérament" />
            </div>
            
            <h1>Merci pour votre témoignage ! 🎉</h1>
            
            <p>Bonjour,</p>
            
            <p>Nous avons bien reçu votre témoignage pour les 40 ans du Bon Tempérament !</p>
            
            <p>Votre message sera examiné par notre équipe avant d'être publié sur la page anniversaire. Nous vous tiendrons informé(e) une fois qu'il sera approuvé.</p>
            
            <p>Merci de partager vos souvenirs avec nous ! Ces témoignages sont précieux et contribuent à raconter notre belle histoire. ✨</p>
            
            <div class="footer">
                <p>
                    Email envoyé à votre adresse email<br>
                    © 2025 Le Bon Tempérament. Tous droits réservés.
                </p>
            </div>
        </div>
    </div>
</body>
</html>
`;

// Email template for admin notification
const adminNotificationEmailTemplate = (
  name: string,
  email: string,
  message: string,
  year: number | null,
) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Nouveau témoignage reçu</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .email-wrapper {
            background-color: #ffffff;
            border-radius: 8px;
            padding: 40px;
            margin: 20px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        .logo {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo img {
            width: 120px;
            height: auto;
        }
        h1 {
            color: #18858b;
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 20px;
            text-align: center;
        }
        .info-box {
            background-color: #f9f9f9;
            border-left: 4px solid #18858b;
            padding: 20px;
            margin: 20px 0;
            border-radius: 4px;
        }
        .info-box p {
            margin: 8px 0;
            color: #333333;
            text-align: left;
        }
        .info-box strong {
            color: #18858b;
        }
        .message-box {
            background-color: #ffffff;
            border: 1px solid #eeeeee;
            padding: 20px;
            margin: 20px 0;
            border-radius: 4px;
            font-style: italic;
            color: #666666;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eeeeee;
            color: #999999;
            font-size: 14px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="email-wrapper">
            <div class="logo">
                <img src="https://admin.lebontemperament.com/picto.svg" alt="Le Bon Tempérament" />
            </div>
            
            <h1>Nouveau témoignage reçu ! 📝</h1>
            
            <div class="info-box">
                <p><strong>Nom :</strong> ${escapeHtml(name)}</p>
                <p><strong>Email :</strong> ${escapeHtml(email)}</p>
                ${year ? `<p><strong>Année :</strong> ${escapeHtml(year)}</p>` : ""}
                <p><strong>Date de soumission :</strong> ${new Date().toLocaleString("fr-FR")}</p>
            </div>
            
            <h2 style="color: #18858b; font-size: 18px; margin-top: 30px;">Témoignage :</h2>
            <div class="message-box">
                <p>${escapeHtmlWithBreaks(message)}</p>
            </div>
            
            <p style="color: #666666; font-size: 14px; margin-top: 30px; text-align: center;">
                Ce témoignage est en attente de modération. Veuillez le consulter dans le panneau d'administration pour l'approuver ou le refuser.
            </p>
            
            <div class="footer">
                <p>
                    Email envoyé automatiquement<br>
                    © 2025 Le Bon Tempérament. Tous droits réservés.
                </p>
            </div>
        </div>
    </div>
</body>
</html>
`;

/**
 * POST /api/anniversary/submit-memory — the form on `/40-ans`. Open while the
 * anniversary flag is on, as the page is (admins may use it while it is
 * off, as they may preview the page). The memory is stored pending, with
 * the service-role client once every check has passed: visitors don't
 * write the table themselves.
 */
export async function POST(request: Request) {
  try {
    const { anniversary: isEnabled } = await getPublicFeatureFlags();
    if (!isEnabled) {
      const { isAdmin } = await checkAdminAuth();
      if (!isAdmin) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
    }

    const body = await request.json();
    const { name, email, message, year } = body;

    // Honeypot filled or submitted faster than a person types: answer like a
    // real submission (bots learn nothing), store nothing, send nothing.
    const verdict = detectFormAbuse(body);
    if (verdict !== "human") {
      console.warn(`[api/anniversary/submit-memory] Ignored (${verdict})`);
      return NextResponse.json({
        success: true,
        message: "Memory submitted successfully",
        id: crypto.randomUUID(),
      });
    }

    // Lengths first (FORM_MAX_LENGTH): nothing longer is tested, counted,
    // stored or sent.
    if (
      isTooLong(name, FORM_MAX_LENGTH.name) ||
      isTooLong(email, FORM_MAX_LENGTH.email) ||
      isTooLong(message, FORM_MAX_LENGTH.memoryMessage)
    ) {
      return NextResponse.json(
        { error: "Name, email or message too long" },
        { status: 400 },
      );
    }

    // Required fields, as text (email is mandatory): the e-mail is known to
    // be a string before the pattern below tests it.
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof message !== "string" ||
      !name.trim() ||
      !email ||
      !message.trim()
    ) {
      return NextResponse.json(
        { error: "Name, email, and message are required" },
        { status: 400 },
      );
    }

    // Basic email validation (linear-time check, length capped)
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 },
      );
    }

    // Per-IP and per-recipient limits, before anything is stored or sent.
    if (await isFormRateLimited("memory", request.headers, String(email))) {
      return NextResponse.json(
        { error: RATE_LIMITED_MESSAGE },
        { status: 429 },
      );
    }

    // The memory starts pending (admin approval), with the columns
    // pendingMemoryRow sets and nothing else; its id is chosen here.
    const memory = pendingMemoryRow({ name, email, message, year });
    const { error } = await insertPendingMemory(createAdminClient(), memory);

    if (error) {
      console.error("Error submitting memory:", errorCodes(error));
      return NextResponse.json(
        { error: "Failed to submit memory" },
        { status: 500 },
      );
    }

    // Send emails using nodemailer
    const mailer = createMailer();
    const adminEmail = process.env.ADMIN_EMAIL || (await getContactEmail());

    if (!mailer) {
      console.error("Email service not configured");
      // Still return success if email fails, as the memory was saved
      return NextResponse.json({
        success: true,
        message: "Memory submitted successfully (email notification failed)",
        id: memory.id,
      });
    }

    try {
      // Send confirmation email to user
      await mailer.transporter.sendMail({
        from: mailer.from,
        to: memory.email,
        subject: "Merci pour votre témoignage - 40 ans du Bon Tempérament",
        html: userConfirmationEmail,
      });

      // Send notification email to admin
      await mailer.transporter.sendMail({
        from: mailer.from,
        to: adminEmail,
        subject: `Nouveau témoignage reçu de ${memory.name} - 40 ans`,
        html: adminNotificationEmailTemplate(
          memory.name,
          memory.email,
          memory.message,
          memory.year,
        ),
      });
    } catch (emailError) {
      console.error("Error sending emails:", errorCodes(emailError));
      // Still return success if email fails, as the memory was saved
    }

    return NextResponse.json({
      success: true,
      message: "Memory submitted successfully",
      id: memory.id,
    });
  } catch (error) {
    console.error(
      "Error in POST /api/anniversary/submit-memory:",
      errorCodes(error),
    );
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
