import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { ensureUserIndexes, getUsersCollection } from "@/models/User";

async function upsertGoogleUser(profile) {
  const email = String(profile?.email || "")
    .trim()
    .toLowerCase();

  if (!email) return null;

  const users = await getUsersCollection();
  const now = new Date();

  await ensureUserIndexes();

  const result = await users.findOneAndUpdate(
    { email },
    {
      $set: {
        name: profile?.name || "Google User",
        email,
        image: profile?.image || null,
        oauthProvider: "google",
        updatedAt: now,
      },
      $setOnInsert: {
        role: "user",
        passwordHash: null,
        createdAt: now,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
    },
  );

  return result;
}

const authHandler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
  ],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return false;

      const dbUser = await upsertGoogleUser({
        name: profile?.name || user?.name,
        email: profile?.email || user?.email,
        image: user?.image || profile?.picture || null,
      });

      if (!dbUser?._id) return false;

      user.id = String(dbUser._id);
      user.role = dbUser.role || "user";
      user.image = dbUser.image || user.image || null;

      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id || token.sub;
        token.role = user.role || token.role || "user";
        token.picture = user.image || token.picture || null;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub || null;
        session.user.role = token.role || "user";
        session.user.image = token.picture || session.user.image || null;
      }
      return session;
    },
  },
});

export { authHandler as GET, authHandler as POST };
