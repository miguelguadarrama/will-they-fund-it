import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { FundForm } from "@/components/fund-form";
import { Header } from "@/components/header";
import { APP_NAME } from "@/lib/copy";

export const metadata: Metadata = {
  title: `Add your fund | ${APP_NAME}`,
  description: "Run a climate, food or water fund? Send us its details so small NGOs can check their ideas against it.",
};

export default function AddFund() {
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="step">
        <FundForm />
      </main>
      <Footer />
    </>
  );
}
