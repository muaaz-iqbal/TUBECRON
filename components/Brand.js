import Link from "next/link";

export default function Brand({ size = 34 }) {
  return (
    <Link href="/" className="brand">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.png" alt="TubeCron" width={size} height={size} style={{ width: size, height: size }} />
      <span>
        Tube<span className="grad-text">Cron</span>
      </span>
      <span className="beta">BETA</span>
    </Link>
  );
}
