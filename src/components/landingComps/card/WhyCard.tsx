//Style
import cardStyle from "@/styles/compStyles/landing.module.css";

const WHY_CARDS = [
  {
    titleLines: ["Mencari Ide", "dengan Mudah"],
    body: "Gak perlu lagi mikir keras! Cukup ketik bahan yang ada, dan CookWizard bakal kasih kamu ide masakan yang cocok",
  },
  {
    titleLines: ["Resep Keren", "dari AI"],
    body: "Pengen coba resep-resep unik? CookWizard punya koleksi resep keren yang dibuat langsung oleh kecerdasan buatan.",
  },
  {
    titleLines: ["Simpan Ide", "Masakan"],
    body: "Kamu bisa simpan semua ide masakan yang udah kamu buat, jadi tidak perlu repot-repot ngubek-ngubek lemari dapur lagi.",
  },
  {
    titleLines: ["Resep Lezat", "dari AI"],
    body: "Dari resep praktis sampai hidangan spesial, CookWizard bakal jadi sumber inspirasi utama buat makananmu!",
  },
];

export const WhyCard = () => {
  return (
    <div className="mx-auto mt-8 grid max-w-[1300px] grid-cols-1 gap-6 sm:mt-10 sm:grid-cols-2 xl:flex xl:max-w-none xl:justify-center xl:gap-0 xl:space-x-20">
      {WHY_CARDS.map((card) => (
        <article key={card.titleLines.join(" ")} className={cardStyle.cardLayout}>
          <div className="m-auto w-full xl:w-[200px]">
            <h3 className="mb-4 text-center font-poppins text-xl text-cw-background sm:text-2xl xl:mb-8 xl:text-[24px]">
              {card.titleLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h3>
            <p className="text-center font-poppins text-base leading-relaxed text-cw-primary sm:text-lg xl:text-[18px] xl:leading-normal">
              {card.body}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
};
