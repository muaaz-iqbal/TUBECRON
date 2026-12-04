"use client";

import Link from "next/link";
import Brand from "./Brand";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";

export default function TopBar({ user }) {
  const router = useRouter();

  async function logout() {
    const { logOut } = await import("@/lib/firebase");
    await logOut();
    router.push("/");
  }

  return (
    <header className="topbar glass">
      <div className="container topbar-inner">
        <Brand />
        <div className="row">
          {user ? (
            <>
              <Link href="/dashboard" className="btn btn-sm btn-ghost">
                Dashboard
              </Link>
              {user.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.photoURL} alt="" className="avatar" referrerPolicy="no-referrer" />
              ) : (
                <div
                  className="avatar"
                  style={{
                    background: "var(--grad)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 14,
                    fontWeight: 900,
                  }}
                >
                  {(user.displayName || user.email || "U")[0].toUpperCase()}
                </div>
              )}
              <button className="btn btn-sm btn-ghost" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-sm btn-ghost">
                Login
              </Link>
              <Link href="/signup" className="btn btn-sm btn-primary">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
