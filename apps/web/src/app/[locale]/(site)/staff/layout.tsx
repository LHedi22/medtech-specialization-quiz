import { Suspense } from "react";
import { StaffSessionBar } from "@/components/staff/staff-session-bar";

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <StaffSessionBar />
      </Suspense>
      {children}
    </>
  );
}
