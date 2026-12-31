export type DemoTestimonial = {
  name: string
  text: string
  rating: 4 | 5
  date: string
}

// Simulated display data provided by the owner for layout preview only.
// Not verified real customer reviews. Replace/remove when real reviews exist.
export const DEMO_TESTIMONIALS: DemoTestimonial[] = [
  {
    name: "Angga Pratama",
    text: "Mantap, amanah sekali disini. Adminnya fast respon.",
    rating: 5,
    date: "2026-10-02",
  },
  {
    name: "Keysha",
    text: "adminnya ramah dan layanan aktif 24/7",
    rating: 5,
    date: "2026-10-11",
  },
  {
    name: "Dimas N.",
    text: "Sukses ya bang, terimakasih layanannya, berkah selalu",
    rating: 5,
    date: "2026-10-19",
  },
  {
    name: "Farah A.",
    text: "ga nyesel sewa panel disini, adminnya fastres dan on 24 jam",
    rating: 5,
    date: "2026-10-28",
  },
  {
    name: "Gilang Afandi",
    text: "Udah 1 bulan langganan disini, ga ada kendala apapun, admin cepat tanggap, sehat selalu untuk admin",
    rating: 5,
    date: "2026-11-04",
  },
  {
    name: "Enggar Kurniawan",
    text: "Admin kadang sibuk, tapi sekali dibalas ada kompensasi, terimakasih admin",
    rating: 5,
    date: "2026-11-13",
  },
  {
    name: "Wisnu Dev",
    text: "Semangat bang, berkah selalu",
    rating: 5,
    date: "2026-11-21",
  },
  {
    name: "Zynn Tech",
    text: "Keluhan selalu di layani dengan profesional, rekomendasi banget",
    rating: 5,
    date: "2026-11-29",
  },
  {
    name: "Hadrian F.",
    text: "Layanannya cepat, proses ga sampai 5 menit langsung jadi",
    rating: 5,
    date: "2026-12-05",
  },
  {
    name: "Bila Chan",
    text: "Dikasih tau temen katanya recommended, ternyata beneran asli, suka banget",
    rating: 5,
    date: "2026-12-12",
  },
  {
    name: "M. Bagas",
    text: "Kadang stok habis, waktu mau perpanjang, alhasil harus nunggu restock sekitar beberapa jam hingga admin merespon, tingkatkan lagi ya bang agar selalu restock",
    rating: 4,
    date: "2026-12-18",
  },
  {
    name: "Sasmita Sari",
    text: "Admin kasih informasi lengkap, dituntun untuk setup sampai paham, tapi kadang slowres",
    rating: 4,
    date: "2026-12-23",
  },
]

export const getDemoTestimonialSummary = () => {
  const count = DEMO_TESTIMONIALS.length
  const total = DEMO_TESTIMONIALS.reduce((sum, item) => sum + item.rating, 0)
  const average = count ? total / count : 0

  return {
    count,
    total,
    average,
    averageLabel: average.toFixed(2).replace(".", ","),
  }
}
