import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma"; //Allows betterauth to store users/sessions in prisma
import { prisma } from "@/lib/prisma";
import { nextCookies } from "better-auth/next-js";

//Email/password only for now. Email verification and Google sign-in are
//intentionally not configured - see AUTH_SETUP.md for why and how to add
//them back once real email delivery / OAuth credentials exist. Better Auth's
//`sendVerificationEmail` and `socialProviders` config are simply omitted
//below rather than left half-wired, so there is nothing dormant to keep in sync.
export const auth = betterAuth({
    //Reads BETTER_AUTH_URL for the deployed site origin - no hardcoded domain.
    database: prismaAdapter(prisma, { //Connect to database through adapter
        provider: "postgresql", //Database provider
    }),
    emailAndPassword: { //Login type, email and password
        enabled: true,
        minPasswordLength: 12, //keep in sync with the client-side checks in actions/auth.ts and profile.ts
        maxPasswordLength: 128,
    },

    plugins: [
        nextCookies(),
    ]
});
