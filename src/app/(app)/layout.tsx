import { ReactNode } from 'react';

export default function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col h-screen bg-white">
      <div className="flex-1 overflow-auto mb-20 md:mb-0 md:ml-0">
        {children}
      </div>
    </div>
  );
}
