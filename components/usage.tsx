import ProcessStepper from "./process-stepper-line-art";

const settings = {
  heading: "From seed to listing,",
  headingMuted: "how capital moves through India's climate tech.",
  stepLength: 60,
};

export default function Demo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props };
  return (
    <div className="w-full bg-background">
      <ProcessStepper
        heading={s.heading}
        headingMuted={s.headingMuted}
        stepLength={s.stepLength}
      />
    </div>
  );
}
