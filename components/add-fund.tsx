import Link from "next/link";
import { Icon } from "./icon";

export function AddFund() {
  return (
    <section aria-labelledby="add-fund-heading" className="px-[5%] py-16 sm:py-20">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 md:flex-row md:items-center md:justify-between md:gap-12">
        <div className="max-w-2xl">
          <h2 id="add-fund-heading" className="display text-[clamp(2.1rem,3.2vw,2.8rem)]">
            Run a fund? <em className="text-accent">Add it to the list.</em>
          </h2>
          <p className="mt-3 text-soft">
            Help small NGOs find out early whether their idea fits. It’s free, and we check every
            fund against its published rules before listing it.
          </p>
        </div>
        <Link href="/add-fund" className="btn shrink-0">
          Add your fund <Icon name="right" />
        </Link>
      </div>
    </section>
  );
}
