"use client";
import { motion } from "framer-motion";
import { useState } from "react";

const StackedCardTestimonials = () => {
  const [selected, setSelected] = useState(0);

  return (
    <section className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-xl bg-cw-secondary px-3 py-4 sm:gap-8 sm:px-4 sm:py-6">
      <div className="p-2 sm:p-4">
        <h3 className="font-cookWiz text-5xl leading-[0.85] text-cw-background sm:text-7xl lg:text-[100px]">
          What our customers think
        </h3>
        <SelectBtns numTracks={testimonials.length} setSelected={setSelected} selected={selected} />
      </div>
      <Cards testimonials={testimonials} setSelected={setSelected} selected={selected} />
    </section>
  );
};

const SelectBtns = ({
  numTracks,
  setSelected,
  selected,
}: {
  numTracks: number;
  setSelected: (index: number) => void;
  selected: number;
}) => {
  return (
    <div className="mt-6 flex gap-1 sm:mt-8">
      {Array.from(Array(numTracks).keys()).map((n) => {
        return (
          <button
            type="button"
            key={n}
            aria-label={`Testimoni ${n + 1}`}
            onClick={() => setSelected(n)}
            className="relative h-2 w-full bg-white sm:h-1.5"
          >
            {selected === n ? (
              <motion.span
                className="absolute bottom-0 left-0 top-0 bg-cw-background"
                initial={{
                  width: "0%",
                }}
                animate={{
                  width: "100%",
                }}
                transition={{
                  duration: 5,
                }}
                onAnimationComplete={() => {
                  setSelected(selected === numTracks - 1 ? 0 : selected + 1);
                }}
              />
            ) : (
              <span
                className="absolute bottom-0 left-0 top-0 bg-cw-background"
                style={{
                  width: selected > n ? "100%" : "0%",
                }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
};

type Testimonial = { description: string; name: string; title: string };

const Cards = ({
  testimonials,
  selected,
  setSelected,
}: {
  testimonials: Testimonial[];
  selected: number;
  setSelected: (index: number) => void;
}) => {
  return (
    <div className="relative h-[400px] p-4 shadow-xl sm:h-[340px] lg:h-[300px]">
      {testimonials.map((t, i) => {
        return (
          <Card {...t} key={t.name} position={i} selected={selected} setSelected={setSelected} />
        );
      })}
    </div>
  );
};

const Card = ({
  description,
  name,
  title,
  position,
  selected,
  setSelected,
}: Testimonial & { position: number; selected: number; setSelected: (index: number) => void }) => {
  const scale = position <= selected ? 1 : 1 + 0.015 * (position - selected);
  const offset = position <= selected ? 0 : 95 + (position - selected) * 3;
  const background = position % 2 ? "#261F1D" : "white";
  const color = position % 2 ? "white" : "#261F1D";

  return (
    <motion.div
      initial={false}
      style={{
        zIndex: position,
        transformOrigin: "left bottom",
        background,
        color,
      }}
      animate={{
        x: `${offset}%`,
        scale,
      }}
      whileHover={{
        translateX: position === selected ? 0 : -3,
      }}
      transition={{
        duration: 0.25,
        ease: "easeOut",
      }}
      onClick={() => setSelected(position)}
      className="absolute left-0 top-0 flex min-h-full w-full cursor-pointer flex-col justify-between p-5 sm:p-8 lg:p-12"
    >
      <p className="my-3 font-poppins text-sm font-light italic leading-relaxed sm:my-6 sm:text-lg lg:text-xl">
        &quot;{description}&quot;
      </p>

      <div>
        <span className="block text-base font-semibold sm:text-lg">{name}</span>
        <span className="block text-xs opacity-85 sm:text-sm">{title}</span>
      </div>
    </motion.div>
  );
};

export default StackedCardTestimonials;

const testimonials = [
  {
    description:
      "Wah, web ini benar-benar bikin hidupku lebih gampang! Dulu suka bingung mau masak apa dengan bahan yang ada di kulkas, tapi sekarang tinggal klik-klik aja di web ini, udah dapet resep keren banget! Mantap deh!",
    name: "Dhio Dhafin",
    title: "Senior Software Engineer, Iwak Kalen Industry",
  },
  {
    description:
      "Sumpah, web ini beneran jadi penyelamat hidup gue! Gak pernah kepikiran sebelumnya bisa masak apa dari bahan seadanya, tapi ternyata web ini bisa kasih solusi yang enak-enak banget! Udah gak pernah pusing lagi milih menu makan, makasih banyak, CookWizard!",
    name: "Hanandra",
    title: "Takmir Musholla, Musholla Birahmah",
  },
  {
    description:
      "Website ini luar biasa dengan resep AI-nya yang kreatif dan mudah diikuti. Fitur pencarian berdasarkan bahan yang ada sangat praktis. Memasak menjadi lebih menyenangkan berkat inovasi ini!",
    name: "Dani Sugeni",
    title: "Mahasiswa",
  },
  {
    description:
      "Resep AI di website ini benar-benar membantu! Fitur pencarian berdasarkan bahan yang ada membuat memasak jadi lebih praktis dan menyenangkan.",
    name: "Agatha Ita",
    title: "Ibu Rumah Tangga",
  },
  {
    description:
      "Web ini keren banget, resep-resep AI-nya gampang banget diikutin. Cari resep pakai bahan yang ada di dapur? No problem! Jadi makin asik nih masak-masaknya.",
    name: "Getha Paulina",
    title: "Mahasiswa",
  },
  {
    description:
      "Web resep AI ini top! Cari resep dari bahan seadanya jadi gampang banget. Masak jadi lebih seru deh!",
    name: "Ana Soviyana",
    title: "Ibu Rumah Tangga",
  },
];
