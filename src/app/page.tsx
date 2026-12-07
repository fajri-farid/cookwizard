// biome-ignore-all lint/performance/noImgElement: Preserve the original asset sizing and rendering.
import Link from "next/link";
import { WhyCard } from "@/components/landingComps/card/WhyCard";
import { SwipeCarousel } from "@/components/landingComps/carousel/SwipeCarousel";
import StackedCardTestimonials from "@/components/landingComps/testimonials/StackedCardTestimonials";
import { Footer } from "@/components/sharedUI/Footer";
import { Newhead } from "@/components/sharedUI/Newhead";
import landingStyle from "@/styles/compStyles/landing.module.css";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Newhead />
      <main className="flex-1">
        <section
          aria-labelledby="hero-heading"
          className="mx-auto mt-6 w-full max-w-[1300px] px-4 sm:mt-10 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col items-center justify-between gap-10 lg:flex-row lg:items-start lg:gap-12">
            <div className="w-full lg:max-w-[750px] lg:pt-[4.5rem]">
              <h1
                id="hero-heading"
                className="mb-6 font-poppins text-4xl font-semibold leading-tight text-cw-primary sm:mb-10 sm:text-5xl lg:text-[4rem]"
              >
                <span className="block">Your Personal</span>
                <span className="block">Cooking Master</span>
              </h1>
              <div className={landingStyle.textStyle2}>
                <p>
                  Kamu lapar? Ingin masak namun bingung mau memasak apa dari bahan seadanya? Kamu
                  ingin masak tapi...
                </p>
                <ol className="mt-6 space-y-2.5 pl-4 sm:mt-10 sm:pl-10 sm:mb-10">
                  <li>1.Keterbatasan Bahan</li>
                  <li>2.Kekhawatiran tentang Varian Hidangan</li>
                  <li>3.Kesulitan Memilih Menu Makanan</li>
                  <li>4.Kehabisan Ide untuk Masak Apa</li>
                </ol>
              </div>
              <div className="mt-6 lg:mt-0">
                <Link href="/generate-resep" className={landingStyle.buttonStyle}>
                  Create Recipe
                </Link>
              </div>
            </div>

            <div className="w-full max-w-[500px] shrink-0">
              <SwipeCarousel />
            </div>
          </div>
        </section>

        <div className="mx-auto my-12 w-full max-w-[1300px] px-4 sm:my-16 sm:px-6 lg:my-20 lg:px-8">
          <div className="h-1.5 w-full bg-cw-primary lg:h-2" />
        </div>

        <section
          aria-labelledby="about-heading"
          className="mx-auto w-full max-w-[1300px] px-4 sm:px-6 lg:px-8"
        >
          <h2
            id="about-heading"
            className="mb-4 text-center font-poppins text-3xl font-bold text-cw-primary sm:mb-6 sm:text-4xl lg:text-[3rem]"
          >
            Tanyakan Resep di CookWizard!
          </h2>
          <p className="mx-auto max-w-3xl text-center font-poppins text-base leading-relaxed text-cw-primary sm:text-lg lg:text-[1.3rem]">
            Kamu bingung mau masak apa? Gak masalah! CookWizard ada di sini untuk bantu. Cukup ketik
            bahan yang kamu punya, dan CookWizard bakal bantuin kamu bikin resep masakan dengan
            mudah.
          </p>

          <img
            alt="Ilustrasi bahan masakan CookWizard"
            src="/auth/img_register.png"
            className="mx-auto mt-8 aspect-[720/500] h-auto w-full max-w-[720px] rounded-xl object-cover sm:mt-10"
          />

          <div className="mt-10 space-y-8 sm:mt-12">
            <h3 className={landingStyle.textStyleCenter}>Apa yang bisa kamu lakukan di sini?</h3>
            <div className={landingStyle.textStyleList}>
              <ul className="list-disc space-y-3 pl-6">
                <li>Cari ide masakan dengan bahan yang ada di lemari dapurmu</li>
                <li>Simpan ide masakan yang udah kamu ciptain</li>
              </ul>
              <ul className="list-disc space-y-3 pl-6">
                <li>Lihat resep-resep keren yang dibikin sama AI</li>
                <li>Dapatkan inspirasi baru buat makananmu</li>
              </ul>
            </div>
            <p className={landingStyle.textStyleCenter}>
              Jadi, gak perlu pusing lagi mikirin masakan!
              <br />
              CookWizard siap bantu kamu.
            </p>
          </div>
        </section>

        <div className="mx-auto my-12 w-full max-w-[1300px] px-4 sm:my-16 sm:px-6 lg:my-20 lg:px-8">
          <div className="h-1.5 w-full bg-cw-primary lg:h-2" />
        </div>

        <section
          aria-labelledby="why-heading"
          className="mx-auto w-full max-w-[1300px] px-4 sm:px-6 lg:px-8"
        >
          <h2
            id="why-heading"
            className="text-center font-poppins text-3xl font-bold text-cw-primary sm:text-4xl lg:text-[3rem]"
          >
            Why CookWizard
          </h2>
          <WhyCard />
        </section>

        <div className="mx-auto my-12 w-full max-w-[1300px] px-4 sm:my-16 sm:px-6 lg:my-20 lg:px-8">
          <div className="h-1.5 w-full bg-cw-primary lg:h-2" />
        </div>

        <section
          aria-label="Testimoni pengguna"
          className="mx-auto w-full max-w-[1300px] px-4 sm:px-6 lg:px-8"
        >
          <StackedCardTestimonials />
        </section>

        <div className="mx-auto my-12 w-full max-w-[1300px] px-4 sm:my-16 sm:px-6 lg:my-20 lg:px-8">
          <div className="h-1.5 w-full bg-cw-primary lg:h-2" />
        </div>

        <section
          aria-labelledby="faq-heading"
          className="mx-auto mb-16 w-full max-w-[1300px] px-4 sm:mb-24 sm:px-6 lg:px-8"
        >
          <h2
            id="faq-heading"
            className="mb-8 text-center font-poppins text-3xl font-bold text-cw-primary sm:mb-12 sm:text-4xl lg:text-[3rem]"
          >
            Pertanyaan Umum
          </h2>
          <div>
            <h3 className={landingStyle.textQuestion2}>1. Kenapa Pakai AI?</h3>
            <p className={landingStyle.textAnswer2}>
              Karena AI, CookWizard bisa memberikan ide masakan yang cocok dengan bahan yang kamu
              punya. Gak perlu repot, tinggal ketik bahan, dan voila! Kamu punya resep masakan baru!
            </p>
            <h3 className={landingStyle.textQuestion2}>2. Berapa Biayanya?</h3>
            <p className={landingStyle.textAnswer2}>
              Kabar baiknya, CookWizard bisa kamu nikmati tanpa biaya sepeser pun! Yup, semua fitur
              dan kebaikan CookWizard gratis buat kamu gunakan.
            </p>
            <h3 className={landingStyle.textQuestion2}>3. Bagaimana CookWizard Membantu Saya?</h3>
            <p className={landingStyle.textAnswer2}>
              CookWizard bakal jadi sahabat terbaikmu di dapur! Kamu bisa cari ide masakan, simpen
              resep, dan lihat resep keren yang udah dibikin sama AI. Semua jadi lebih mudah dengan
              CookWizard!
            </p>
            <h3 className={landingStyle.textQuestion2}>
              4. Apa bedanya CookWizard dengan chatbot AI biasa?
            </h3>
            <p className={landingStyle.textAnswer2}>
              Tulis bahan yang kamu punya, dapatkan resep dalam bahasa Indonesia, lalu simpan ke
              Resep Saya supaya bisa dibuka lagi saat mau masak.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
