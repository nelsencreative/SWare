import SectionHeading from "@modules/common/components/section-heading"
import FaqItem from "@modules/home/components/cards/faq-item"

const FAQS = [
  {
    question: "Apa itu SWare?",
    answer:
      "SWare adalah platform e-commerce digital dari Nelsen Creative untuk layanan server, script/source code, dan credit API dalam satu tempat.",
  },
  {
    question: "Produk apa saja yang tersedia?",
    answer:
      "Saat ini tersedia Panel Pterodactyl, Bot WhatsApp V1, Bot WhatsApp V2, dan SKey Credit (APIKey Gateway). Setiap produk memiliki pilihan paket atau nominal sendiri.",
  },
  {
    question: "Bagaimana cara membeli Panel Pterodactyl?",
    answer:
      "Pilih produk Panel Pterodactyl, tentukan Masa Aktif dan Spesifikasi, lalu tambahkan ke cart dan lanjutkan checkout. Pastikan pilihan paket sudah sesuai sebelum menyelesaikan order.",
  },
  {
    question: "Apa perbedaan Bot WhatsApp V1 dan V2?",
    answer:
      "Keduanya adalah produk digital terpisah. V1 merupakan script/source code project bot WhatsApp versi pertama dari Nelsen Creative, sedangkan V2 merupakan versi kedua dengan project yang berbeda. Pilihan SourceCode dan Free Update tersedia pada masing-masing versi.",
  },
  {
    question: "Apa perbedaan Encrypt dan No-Encrypt?",
    answer:
      "Encrypt berarti source code dikirim dalam bentuk terenkripsi sesuai batas teknis yang tersedia. No-Encrypt berarti source code dikirim tanpa enkripsi. Yang dijual adalah script/source code digital, bukan layanan hosting.",
  },
  {
    question: "Bagaimana ketentuan Free Update?",
    answer:
      "Tersedia pilihan Update 1 Kali, Update 2 Kali, dan Selalu Update. Update 1 Kali dan Update 2 Kali mengikuti jumlah pembaruan yang dipilih, sedangkan Selalu Update mengikuti kebijakan update resmi Nelsen Creative. Durasi dan cakupan kebijakan tersebut belum ditetapkan di halaman ini; silakan periksa ketentuan layanan atau hubungi support sebelum membeli.",
  },
  {
    question: "Apa itu SKey Credit?",
    answer:
      "SKey Credit (APIKey Gateway) adalah pengisian saldo/credit pada platform SKey milik Nelsen Creative, yaitu platform/APIKey Gateway untuk akses layanan AI dengan API yang kompatibel dengan OpenAI. Produk ini membeli saldo/credit, bukan API key permanen.",
  },
  {
    question: "Apakah credit SKey bisa dibeli langsung melalui SKey?",
    answer:
      "Ya. Pengguna dapat melakukan deposit credit melalui SWare atau mengisi saldo secara langsung melalui platform SKey. Ketentuan penggunaan credit mengikuti kebijakan platform SKey.",
  },
  {
    question: "Bagaimana menghubungi support?",
    answer:
      "Gunakan halaman Contact di SWare dan sertakan nomor order Anda agar tim dapat membantu. Kanal kontak resmi yang tersedia tercantum melalui halaman tersebut.",
  },
  {
    question: "Bagaimana kebijakan garansi dan refund?",
    answer:
      "Panel Pterodactyl menyediakan garansi selama masa aktif layanan dan refund tersedia jika terdapat kelalaian penyedia atau masalah tak terduga sesuai ketentuan layanan. Detail ketentuan dan prosedur klaim perlu dikonfirmasi melalui halaman Contact atau ketentuan layanan resmi Nelsen Creative.",
  },
]

const FaqSection = () => {
  return (
    <section
      id="faq"
      className="border-b border-sware-border py-10 small:py-14"
      aria-labelledby="faq-heading"
    >
      <div className="content-container">
        <SectionHeading
          eyebrow="06 / FAQ"
          title="Pertanyaan"
          emphasis="umum."
        />
        <div className="border-t border-sware-border">
          {FAQS.map((item) => (
            <FaqItem key={item.question} question={item.question} answer={item.answer} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default FaqSection
