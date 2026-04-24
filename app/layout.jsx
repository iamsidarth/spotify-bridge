export const metadata = { title: "Spotify Bridge" };
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#080808" }}>{children}</body>
    </html>
  );
}