"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { watchAuth, watchUserDoc } from "@/lib/firebase";
import BottomNav from "./BottomNav";
import TopBar from "./TopBar";

/** Wraps every protected app page: auth + user doc + chrome */
export default function AuthGate({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const un = watchAuth((u) => {
      if (!u) {
        router.replace("/login");
      } else {
        setUser(u);
      }
      setReady(true);
    });
    return un;
  }, [router]);

  useEffect(() => {
    if (!user) return;
    return watchUserDoc(user.uid, (d) => setUserData(d));
  }, [user]);

  if (!ready || !user) {
    return (
      <div className="center-min">
        <div className="loader" />
      </div>
    );
  }

  return (
    <>
      <TopBar user={user} />
      <main className="page">
        <div className="container">{typeof children === "function" ? children({ user, userData }) : children}</div>
      </main>
      <BottomNav isAdmin={userData?.role === "admin"} />
    </>
  );
}
