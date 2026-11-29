export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Full-screen fixed overlay so the CRM sidebar doesn't show on the
  // public customer website.
  return <div className="fixed inset-0 z-50 overflow-y-auto">{children}</div>;
}
