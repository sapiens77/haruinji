// src/app/page.tsx
import React, { Suspense } from "react";
import { HaruInjiDashboard } from "@/components/HaruInjiDashboard";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500 font-medium">
          하루인지를 준비하는 중입니다...
        </div>
      }
    >
      <HaruInjiDashboard />
    </Suspense>
  );
}
