import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import bcrypt from "https://esm.sh/bcryptjs@2.4.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const body = await req.json();
    const action = body?.action;

    if (action === "login") {
      const { username, password } = body;
      if (!username || !password) {
        return jsonResponse({ success: false, error: "Username and password are required" }, 400);
      }

      const { data: credentials, error } = await supabase
        .from("dashboard_credentials")
        .select("username, password_hash")
        .eq("id", 1)
        .maybeSingle();

      if (error) {
        return jsonResponse({ success: false, error: error.message }, 500);
      }
      if (!credentials) {
        return jsonResponse({ success: false, error: "Login is not configured yet" }, 400);
      }

      const usernameMatches = credentials.username === username;
      const passwordMatches = bcrypt.compareSync(password, credentials.password_hash);

      if (!usernameMatches || !passwordMatches) {
        return jsonResponse({ success: false, error: "Invalid username or password" }, 401);
      }

      return jsonResponse({ success: true });
    }

    if (action === "update") {
      const { username, password } = body;
      if (!username || !password) {
        return jsonResponse({ success: false, error: "Username and password are required" }, 400);
      }

      const passwordHash = bcrypt.hashSync(password, 10);

      const { error } = await supabase
        .from("dashboard_credentials")
        .upsert({ id: 1, username, password_hash: passwordHash, updated_at: new Date().toISOString() });

      if (error) {
        return jsonResponse({ success: false, error: error.message }, 500);
      }

      return jsonResponse({ success: true });
    }

    return jsonResponse({ success: false, error: "Unknown action" }, 400);
  } catch (err) {
    console.error("Unhandled error in dashboard-auth:", err);
    return jsonResponse({ success: false, error: (err as Error).message }, 500);
  }
});
