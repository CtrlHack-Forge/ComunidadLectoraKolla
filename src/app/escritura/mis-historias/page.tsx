import Footer from "@/components/footer/footer";
import MisHistorias from '../../../modules/escritura/misHistorias';

export default function Page() {
  return (
    <div className="flex flex-col min-h-[calc(100dvh-var(--header-height))]">
      <main className="flex-1">
        <MisHistorias />
      </main>
      <Footer />
    </div>
  );
}
