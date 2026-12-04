import "./globals.css";

export const metadata = {
  title: "TubeCron — Schedule YouTube Videos on Autopilot",
  description:
    "TubeCron lets you connect your YouTube channel, track live analytics and schedule videos to publish at the perfect time. Simple pricing for every country.",
  icons: { icon: "/icon.png" },
  openGraph: {
    title: "TubeCron — Schedule YouTube Videos on Autopilot",
    description: "Connect. Schedule. Grow. The beautiful way to publish on YouTube.",
    images: ["/icon.png"],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07070c",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
