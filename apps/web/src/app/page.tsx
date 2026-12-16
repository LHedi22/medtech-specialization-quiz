import Image from "next/image";

const swatches = [
  ["Teal", "bg-teal", "#057999"],
  ["Navy", "bg-navy", "#203549"],
  ["Orange", "bg-orange", "#F39313"],
  ["Green", "bg-green", "#006450"],
  ["Yellow", "bg-yellow", "#FFD200"],
  ["Mist", "bg-mist", "#F6F6F6"],
] as const;

/** Temporary brand preview. Replaced by the localized landing page in phase 1. */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-5 py-10 sm:px-8 sm:py-16">
      <Image
        src="/brand/medtech-logo.png"
        alt="MedTech, Mediterranean Institute of Technology"
        width={176}
        height={71}
        priority
      />
      <section className="flex animate-rise flex-col gap-5">
        <span className="eyebrow text-teal">Design system preview</span>
        <h1 className="max-w-3xl text-display">Find the engineering path that fits you.</h1>
        <p className="max-w-xl text-lg text-muted">
          Software, Computer Systems or Renewable Energy. Sixteen minutes, no maths, a clear report.
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-primary">Start</button>
          <button className="btn btn-cta">Apply now</button>
          <button className="btn btn-ghost">Learn more</button>
        </div>
      </section>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {swatches.map(([name, cls, hex]) => (
          <div key={name} className="rounded-sm border border-line p-2">
            <div className={`${cls} h-16 rounded-xs`} />
            <p className="mt-2 text-sm font-semibold">{name}</p>
            <p className="text-xs text-muted">{hex}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
