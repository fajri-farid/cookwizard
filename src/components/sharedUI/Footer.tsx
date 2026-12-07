// biome-ignore-all lint/performance/noImgElement: Preserve the original asset sizing and rendering.
export const Footer = () => {
  return (
    <footer className="bg-cw-background">
      <div className="mx-auto flex w-full max-w-[1300px] flex-col justify-center px-4 pt-6 pb-7 sm:px-6 sm:pt-7 sm:pb-8 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-8 text-center lg:flex-row lg:items-center lg:gap-12 lg:text-left">
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-5">
            <img
              src="/cw_logo.png"
              alt=""
              className="h-[48px] w-[34px] shrink-0 sm:h-[56px] sm:w-[40px]"
            />
            <div>
              <div className="font-cookWiz text-5xl leading-[0.8] text-cw-primary lg:text-7xl">
                Cook<span className="text-cw-secondary">Wizard.</span>
              </div>
              <div className="mt-1 font-cookWiz text-2xl leading-[0.85] text-cw-secondary sm:text-3xl lg:text-5xl">
                Your Personal Cooking Master
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-8 sm:flex-nowrap sm:gap-14 lg:justify-start lg:gap-16 xl:gap-24">
            <div className="flex flex-col items-center lg:items-start">
              <div className="font-cookWiz text-4xl leading-none text-white sm:text-5xl">
                Explore Us
              </div>
              <div className="flex flex-col items-center -space-y-4 font-cookWiz text-3xl text-cw-secondary sm:-space-y-6 sm:text-[40px] lg:items-start">
                <p>About</p>
                <p>Privacy Policy</p>
                <p>Term &amp; Conditions</p>
              </div>
            </div>
            <div className="flex flex-col items-center lg:items-start">
              <div className="font-cookWiz text-4xl leading-none text-white sm:text-5xl">
                Connect Us
              </div>
              <div className="flex flex-col items-center -space-y-4 font-cookWiz text-3xl text-cw-secondary sm:-space-y-6 sm:text-[40px] lg:items-start">
                <p>support@bitwiz.com</p>
                <p>265-2204-1406</p>
                <div>Bitwiz.Inc, Bandung</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 text-center font-cookWiz text-2xl leading-none text-cw-secondary sm:mt-6 sm:text-[30px]">
          Copyright 2024 . All rights reserved . CookWizard
        </div>
      </div>
    </footer>
  );
};
