import { cn } from "cn";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";

export default function Sectors() {
  return (
    <section className="rounded-lg text-secondary max-w-7xl mx-auto border border-black/20 p-8 my-20">
      <div className="rounded-lg bg-foreground p-8 mx-auto border border-black/20">
        <section className="flex items-end justify-between">
          <div className="grid w-1/3">
            <div
              className={cn(
                "col-start-1 row-start-1 max-w-[24ch] text-6xl font-[300] tracking-tighter text-balance",
              )}
            >
              India's Sectors
            </div>
          </div>
          <div className="grid w-1/2">
            <p
              className={cn(
                "col-start-1 row-start-1 text-base font-[300] text-muted-foreground",
              )}
            >
              The sectors that take most of the capital, and, behind one card,
              the emerging segments still assembling their first cohort of
              companies.
            </p>
          </div>
        </section>
        <section className="flex mt-10">
          <div className="w-1/2">
            <div>01/04</div>
            <p>
              E-mobility sectors that take most of the capital, and, behind one
              card.
            </p>
            <div className="flex gap-1">
              <div className="h-4 w-16 rounded bg-primary" />
              <div className="h-4 w-16 rounded border" />
              <div className="h-4 w-16 rounded border" />
              <div className="h-4 w-16 rounded border" />
            </div>

            <div className="flex gap-2">
              <div className="bg-transparent border border-black/20 rounded-lg p-4">
                <ArrowLeft />
              </div>
              <div className="bg-secondary rounded-lg p-4 text-foreground">
                <ArrowRight />
              </div>
            </div>
          </div>
          <div className="w-1/2">
            <div className="relative rounded-lg">
              <Image src="" alt="" />

              <p>E-mobility</p>
              <p>Sector with most investment.</p>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
