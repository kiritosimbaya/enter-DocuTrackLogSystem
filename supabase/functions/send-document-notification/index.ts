import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { documentId } = await req.json();
    if (!documentId) {
      return new Response(JSON.stringify({ error: "documentId is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: document, error: docError } = await supabase
      .from("documents")
      .select(
        "id, document_name, secretary_remarks, has_compliance_date, compliance_date"
      )
      .eq("id", documentId)
      .maybeSingle();

    if (docError || !document) {
      return new Response(JSON.stringify({ error: docError?.message ?? "Document not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: endorsements, error: endorsedError } = await supabase
      .from("document_endorsed_employees")
      .select("employees:employee_id(name, email)")
      .eq("document_id", documentId);

    if (endorsedError) {
      return new Response(JSON.stringify({ error: endorsedError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const recipients = (endorsements ?? [])
      .map((row) => row.employees as unknown as { name: string; email: string } | null)
      .filter((emp): emp is { name: string; email: string } => Boolean(emp?.email));

    if (recipients.length === 0) {
      return new Response(JSON.stringify({ error: "No endorsed employees with an email found" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: settings } = await supabase
      .from("app_settings")
      .select("notification_source_email")
      .eq("id", 1)
      .maybeSingle();

    const fromEmail = settings?.notification_source_email;
    if (!fromEmail) {
      return new Response(
        JSON.stringify({ error: "Notification source email is not configured in Settings" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!resendApiKey) {
      return new Response(JSON.stringify({ error: "Email service is not configured (missing RESEND_API_KEY secret)" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const complianceLine = document.has_compliance_date && document.compliance_date
      ? `<p><strong>Compliance Date:</strong> ${document.compliance_date}</p>`
      : "";

    const buildEmailHtml = (employeeName: string) => `
      <div>
        <p>Hello ${employeeName},</p>
        <p>A document has been endorsed to you. Details below:</p>
        <p><strong>Document Name:</strong> ${document.document_name}</p>
        <p><strong>Department Secretary Remarks:</strong> ${document.secretary_remarks ?? "-"}</p>
        ${complianceLine}
        <p>Please take the necessary action.</p>
      </div>
    `;

    const failedRecipients: string[] = [];

    for (const recipient of recipients) {
      const emailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [recipient.email],
          subject: `Document Endorsed: ${document.document_name}`,
          html: buildEmailHtml(recipient.name),
        }),
      });

      if (!emailResponse.ok) {
        const errText = await emailResponse.text();
        console.error("Resend API error:", emailResponse.status, errText);
        failedRecipients.push(recipient.email);
      }
    }

    if (failedRecipients.length === recipients.length) {
      return new Response(
        JSON.stringify({ error: `Failed to send email to all recipients: ${failedRecipients.join(", ")}` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { error: updateError } = await supabase
      .from("documents")
      .update({ notification_sent: true, notification_sent_at: new Date().toISOString() })
      .eq("id", documentId);

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        failedRecipients: failedRecipients.length > 0 ? failedRecipients : undefined,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Unhandled error in send-document-notification:", err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
