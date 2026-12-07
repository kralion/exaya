/**
 * tRPC server — context is built from the incoming Fetch `Request` (TanStack Start / Nitro).
 */

import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";

import { getAppSession } from "@/server/auth";
import { prisma } from "@/server/db";
import type { AppSession } from "@/shared/auth/session";

type CreateContextOptions = {
  session: AppSession | null;
};

const createInnerTRPCContext = (opts: CreateContextOptions) => {
  return {
    session: opts.session,
    prisma,
  };
};

export const createTRPCContext = async (opts: {
  req: Request;
  resHeaders: Headers;
}) => {
  const session = await getAppSession(opts.req, opts.resHeaders);
  return createInnerTRPCContext({
    session,
  });
};

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const createTRPCRouter = t.router;

export const publicProcedure = t.procedure;

const enforceUserIsAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.session || !ctx.session.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({
    ctx: {
      session: { ...ctx.session, user: ctx.session.user },
    },
  });
});

export const protectedProcedure = t.procedure.use(enforceUserIsAuthed);

const enforceUserIsAdmin = t.middleware(({ ctx, next }) => {
  if (!ctx.session?.user || ctx.session.user.rol !== "ADMIN") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Requiere rol de administrador",
    });
  }
  return next({
    ctx: {
      session: { ...ctx.session, user: ctx.session.user },
    },
  });
});

/** Authed + role check, for the procedures only the admin screens consume. */
export const adminProcedure = protectedProcedure.use(enforceUserIsAdmin);
