import type { Metadata } from "next";
import { TempMailView } from "@/components/tempmail/temp-mail-view";

export const metadata: Metadata = {
  title: "Temp Mail",
  description: "Email sementara dengan kotak masuk otomatis, pencarian, dan deteksi kode OTP.",
};

export default function TempMailPage() {
  return <TempMailView />;
}
