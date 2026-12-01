import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

const validRoles = [
  "campus_director",
  "deputy_campus_director",
  "events_operations_manager",
];

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed." }, { status: 405 });
    }

    if (!ctx.userClaims?.id) {
      return Response.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    // Only the Campus Director can manage accounts.
    const { data: callerRole, error: roleError } =
      await ctx.supabase.rpc("current_user_role");

    if (roleError || callerRole !== "campus_director") {
      return Response.json(
        { error: "Only the Campus Director can manage accounts." },
        { status: 403 },
      );
    }

    let body;

    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "Invalid request body." }, { status: 400 });
    }

    const action = typeof body.action === "string" ? body.action : "";

    // LIST ACCOUNTS
    if (action === "list") {
      const { data: users, error } =
        await ctx.supabaseAdmin.rpc("list_app_users");

      if (error) {
        console.error("Account listing failed:", error);

        return Response.json(
          { error: "Unable to retrieve accounts." },
          { status: 500 },
        );
      }

      return Response.json({ users: users || [] }, { status: 200 });
    }

    // CREATE ACCOUNT
    if (action === "create") {
      const email =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

      const password = typeof body.password === "string" ? body.password : "";

      const role = typeof body.role === "string" ? body.role : "";

      if (!email || !email.includes("@")) {
        return Response.json(
          { error: "Please provide a valid email address." },
          { status: 400 },
        );
      }

      if (password.length < 8) {
        return Response.json(
          { error: "Password must contain at least 8 characters." },
          { status: 400 },
        );
      }

      if (!validRoles.includes(role)) {
        return Response.json(
          { error: "Invalid account role." },
          { status: 400 },
        );
      }

      const { data: newUser, error: createError } =
        await ctx.supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
        });

      if (createError || !newUser.user) {
        console.error("Account creation failed:", createError);

        return Response.json(
          {
            error: createError?.message || "Unable to create account.",
          },
          { status: 400 },
        );
      }

      const { error: assignmentError } = await ctx.supabaseAdmin.rpc(
        "assign_app_role",
        {
          target_user_id: newUser.user.id,
          target_role: role,
        },
      );

      if (assignmentError) {
        console.error("Role assignment failed:", assignmentError);

        const { error: cleanupError } =
          await ctx.supabaseAdmin.auth.admin.deleteUser(newUser.user.id);

        if (cleanupError) {
          console.error("Account cleanup failed:", cleanupError);
        }

        return Response.json(
          { error: "Unable to assign the account role." },
          { status: 500 },
        );
      }

      return Response.json(
        {
          message: "Account created successfully.",
          user: {
            id: newUser.user.id,
            email: newUser.user.email,
            role,
          },
        },
        { status: 201 },
      );
    }

    return Response.json({ error: "Invalid action." }, { status: 400 });
  }),
};
